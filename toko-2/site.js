// Memasang asisten di dalam halaman yang ada. Muat dengan:
//   <script type="module" src="site.js"></script>
// Halaman membutuhkan markup pemasangan dari templates/assistant-section.html.
import { App } from "./script.js";

/**
 * Menjalankan runtime browser di bagian asisten halaman.
 *
 * Runtime diarahkan ke folder ini, jadi manifest, network dan aksi dimuat dari tempat yang
 * sama dengan halaman. Sebelum setiap aksi tak-bisa-dibatalkan, dialog konfirmasi milik
 * halaman ini tampil, ditulis untuk pengunjung.
 */
export class AssistantMount {
  /**
   * Pesan chat pertama setelah pengunjung punya kunci: apa yang bisa dilakukan asisten.
   */
  static GREETING = "Halo, saya asisten Laundry Kilat. Saya bisa sebutkan paket cuci, tarif per kilogram, estimasi selesai, aturan berat dan jam antar jemput, mengisi keranjang, dan membuat pesanan demo. Mau tanya apa?";

  /**
   * Kata-kata dialog konfirmasi untuk setiap aksi tak-bisa-dibatalkan. Nama tombol
   * mengikuti apa yang dilakukannya.
   */
  static DIALOGS = {
    place_order: {
      title: "Buat pesanan cuci ini?",
      sentence: "Kami akan membuat pesanan demo untuk paket di bawah. Tidak ada pembayaran dan tidak ada penjemputan nyata.",
      confirm: "Buat pesanan demo",
      decline: "Jangan pesan",
    },
  };

  /**
   * Jalankan runtime dan laporkan hasilnya di baris status.
   *
   * :return: Engine runtime, atau null bila boot gagal.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Muat runtime di sini, supaya runtime yang hilang atau rusak ikut dilaporkan.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      // Tanpa kunci, chat belum bisa menjawab. Ini tes yang sama dengan badge "API mx"
      // bawaan runtime.
      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Asisten butuh kunci penyedia AI milikmu. Masukkan di Pengaturan model AI di bawah."
        : "Asisten tersambung ke halaman ini.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // Halaman harus tetap jalan tanpa asisten.
      status.textContent = "Asisten gagal dimuat. Halaman tetap bisa dipakai langsung.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Ganti pesan chat pertama bawaan runtime dengan GREETING. "Chat baru" menyimpan pesan
   * pertama, jadi sapaan ini bertahan sepanjang kunjungan.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Minta pengunjung mengonfirmasi aksi sebelum berjalan. Aksi halaman ini yang ada di
   * DIALOGS mendapat dialog halaman ini. Lainnya, misalnya aksi situs mitra, mendapat
   * dialog bawaan runtime.
   *
   * :param items: Aksi yang menunggu konfirmasi, masing-masing dengan action, origin,
   *   effect dan arguments.
   * :return: True bila pengunjung mengonfirmasi.
   * :raises Error: Alasan situs, saat pemeriksaan sendiri menolak aksi, atau saat formulir
   *   chat membundel aksi DIALOGS halaman ini dengan aksi lain.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // Dialog halaman ini menampilkan satu aksi dengan detailnya dan menjalankan pemeriksaan
    // situs. Formulir chat yang membundelnya dengan aksi lain akan melewati keduanya, jadi
    // tidak ada yang berjalan.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Tidak ada yang berjalan. "${AssistantMount.DIALOGS[item.action].confirm}" butuh konfirmasi sendiri, jadi minta asisten melakukannya terpisah.`);
        }
      }
    }
    // Aksi mitra bisa punya nama sama dengan aksi halaman ini. Itu mendapat dialog runtime,
    // yang menyebut origin mitra, dan pemeriksaan halaman ini tidak berjalan.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // Dialog akan menawarkan tombol yang tidak bisa berfungsi. Runtime tidak menjalankan
        // apa pun dan memberi agen alasan ini sebagai pesan "Error from tool".
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Tanya pengunjung, dengan kartu izin bawaan runtime, apakah boleh menghubungi situs
   * mitra. Fokuskan kartu selama menunggu, lalu kembalikan fokus ke chat.
   *
   * :param info: Yang ditampilkan kartu, misalnya label mitra dan host serta permintaannya.
   * :return: Jawaban kartu, tanpa diubah: "allow", "always" atau "decline". Runtime
   *   mengizinkan panggilan bila ini mengembalikan nilai kosong.
   */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Beri nama kartu izin terbaru sesuai judulnya, untuk pembaca layar. Pindahkan fokus ke
   * judul itu bila fokus ada di chat atau di badan halaman, bukan di formulir halaman.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // Pengunjung yang mengetik di formulir halaman tetap fokus, dan ketukannya tetap.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Susun isi dialog untuk satu aksi: kata-katanya dari DIALOGS, detail yang terbaca dan
   * panggilan persisnya. Ini data biasa, jadi tes bisa memeriksanya.
   *
   * :param item: Aksi yang menunggu konfirmasi, dengan action, origin, effect dan
   *   arguments.
   * :return: Judul, kalimat, label tombol, detail, teks panggilan persis dan penolakan
   *   situs bila ada.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // Dialog lalu membuka panggilan persisnya, dan pengunjung memutuskan.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Beri detail yang terbaca untuk satu aksi tak-bisa-dibatalkan, seperti item, total dan
   * nama, dari operasi baca halaman sendiri, supaya tidak ada aturan yang disalin ke sini.
   * Bila pemeriksaan operasi menolak panggilan, kembalikan {refusal: reason}, dan review()
   * tidak membuka dialog.
   *
   * :param action: Nama aksi.
   * :param args: Argumen aksi.
   * :return: Detail per label, {refusal: reason}, atau {} bila tidak ada.
   */
  static reviewDetails(action, args) {
    if (action === "place_order") {
      const check = App.page.checkOrder(args);
      if (!check.ok) {
        return {refusal: check.reason};
      }
      return {
        "Item": check.items.map((line) => `${line.quantity} × ${line.name}`).join(", "),
        "Total": check.total,
        "Nama": check.name,
        "Tujuan": check.destination,
        "Waktu": check.when,
      };
    }
    return {};
  }

  /**
   * Buka dialog konfirmasi: pertanyaan, kalimat biasa, detail yang terbaca, panggilan
   * persis di bawah "Detail teknis", dan dua tombol.
   *
   * :param content: Isi dialog, dari dialogContent().
   * :param resolve: Menerima true bila pengunjung mengonfirmasi, false bila tidak.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Detail teknis";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Hapus dialog yang tertutup dan laporkan pilihan pengunjung.
   *
   * :param dialog: Dialog yang baru tertutup.
   * :param resolve: Menerima true bila pengunjung menekan tombol konfirmasi.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Kembalikan fokus ke kolom chat bila dialog atau kartu izin meninggalkannya di badan
   * halaman.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot hanya di browser. Tes Node mengimpor file ini untuk memeriksa kata-kata dialog.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
