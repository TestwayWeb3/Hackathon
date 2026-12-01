// Data and page logic for Laundry Kilat. Halaman dan asisten membaca satu objek App.page,
// jadi tombol di halaman dan aksi agen memakai aturan yang sama.
//
// Tanpa jaringan: file ini hanya mengurus data, keranjang, dan form. Runtime agen ada di
// site.js.

/**
 * Aplikasi halaman Laundry Kilat.
 */
export class App {
  /** Paket cuci yang dijual. Harga per kilogram, dalam rupiah. */
  static MENU = [
    {
      id: "cuci_kering",
      name: "Cuci Kering",
      pricePerKg: 7000,
      days: 2,
      note: "Dicuci, dikeringkan, dilipat. Tanpa setrika.",
    },
    {
      id: "cuci_setrika",
      name: "Cuci Setrika",
      pricePerKg: 10000,
      days: 3,
      note: "Dicuci, dikeringkan, disetrika, dilipat.",
    },
    {
      id: "setrika_saja",
      name: "Setrika Saja",
      pricePerKg: 6000,
      days: 1,
      note: "Untuk cucian yang sudah bersih di rumah.",
    },
    {
      id: "selimut_besar",
      name: "Selimut dan Bed Cover",
      pricePerKg: 15000,
      days: 3,
      note: "Dicuci terpisah, maksimal 8 kg per potong.",
    },
  ];

  /** Fakta halaman yang juga dibaca asisten. */
  static FACTS = {
    name: "Laundry Kilat",
    address: "Jl. Industri Kecil 12, Cikarang Barat, Bekasi",
    phone: "021-5550144",
    hours: "Senin sampai Sabtu, 07.00 sampai 21.00. Minggu 08.00 sampai 14.00.",
    minWeightKg: 2,
    maxWeightKg: 30,
    dropoffNote: "Antar sendiri ke outlet, ditimbang di depanmu.",
    pickupNote: "Kurir menjemput dan mengantar, area Cikarang dan Bekasi. Ongkir antar jemput Rp5.000 per kunjungan.",
    paymentNote: "Bayar tunai atau transfer di outlet. Tanpa pembayaran di muka.",
    coverageNote: "Di luar Cikarang dan Bekasi belum dilayani, termasuk kirim antar kota.",
    partnerNote: "Kirim paket ke luar kota? Mitra logistik kami Antar Desa melayani pengiriman antar kota.",
  };

  /** Batas berat satu baris keranjang, dalam kilogram. */
  static MIN_KG = 1;

  static MAX_KG = 30;

  /** Jam buka per hari, dipakai checkOrder untuk memberi tahu bila outlet tutup. */
  static OPEN_HOURS = { 0: [8, 14], 1: [7, 21], 2: [7, 21], 3: [7, 21], 4: [7, 21], 5: [7, 21], 6: [7, 21] };

  /** Keranjang halaman, sisa satu tab. */
  static page = null;

  /** Jam tetap untuk tes, atau null untuk jam sungguhan. */
  static fixedNow = null;

  constructor() {
    this.lines = [];
    this.version = 0;
    this.lastOrder = null;
    this.orderSeq = 0;
  }

  /** Jam sekarang, atau jam tetap saat tes. */
  static now() {
    return App.fixedNow ? new Date(App.fixedNow) : new Date();
  }

  /** Rupiah tanpa desimal. */
  static money(amount) {
    return `Rp${Number(amount).toLocaleString("id-ID")}`;
  }

  /** Cari satu paket dari id-nya. */
  static findItem(id) {
    return App.MENU.find((item) => item.id === id) || null;
  }

  /** Bentuk penolakan yang dipakai setiap operasi halaman. */
  static refusal(reason, field) {
    return { ok: false, reason: reason, field: field };
  }

  /** Mulai halaman di browser. Tes memanggil import saja, jadi tidak butuh DOM. */
  static start() {
    if (typeof document === "undefined" || !document.getElementById) {
      return null;
    }
    const page = new App();
    App.page = page;
    page.renderMenu();
    page.renderCart();
    const form = document.getElementById("checkout-form");
    if (form) {
      form.addEventListener("submit", (event) => page.onSubmit(event));
    }
    const fulfillment = document.getElementById("fulfillment");
    if (fulfillment) {
      fulfillment.addEventListener("change", () => page.updateFulfillment());
      page.updateFulfillment();
    }
    return page;
  }

  /** Id semua paket, dipakai sebagai enum argumen add_to_cart. */
  catalogIds() {
    return App.MENU.map((item) => item.id);
  }

  /** Gambar daftar paket ke halaman. */
  renderMenu() {
    const host = document.getElementById("menu-items");
    if (!host) {
      return;
    }
    host.textContent = "";
    for (const item of App.MENU) {
      const card = document.createElement("article");
      card.className = "menu-item";
      card.dataset.id = item.id;

      const heading = document.createElement("div");
      heading.className = "item-heading";
      const name = document.createElement("h3");
      name.textContent = item.name;
      const price = document.createElement("strong");
      price.textContent = `${App.money(item.pricePerKg)}/kg`;
      heading.append(name, price);

      const note = document.createElement("p");
      note.textContent = item.note;
      const days = document.createElement("p");
      days.textContent = `Selesai sekitar ${item.days} hari kerja.`;

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Tambah 1 kg";
      button.addEventListener("click", () => this.addItem(item.id, 1));
      actions.append(button);

      card.append(heading, note, days, actions);
      host.append(card);
    }
  }

  /** Total rupiah keranjang. */
  cartTotal() {
    let total = 0;
    for (const line of this.lines) {
      total += line.pricePerKg * line.kg;
    }
    return total;
  }

  /** Berat seluruh keranjang, dalam kilogram. */
  cartWeight() {
    let weight = 0;
    for (const line of this.lines) {
      weight += line.kg;
    }
    return weight;
  }

  /** Data publik situs: sama untuk semua pengunjung, tanpa isi keranjang. */
  static publicState() {
    return {
      store: {
        name: App.FACTS.name,
        address: App.FACTS.address,
        phone: App.FACTS.phone,
        hours: App.FACTS.hours,
      },
      menu: App.MENU.map((item) => ({
        id: item.id,
        name: item.name,
        pricePerKg: item.pricePerKg,
        price: App.money(item.pricePerKg),
        days: item.days,
        note: item.note,
      })),
      minimum: {
        weightKg: App.FACTS.minWeightKg,
        maxWeightKg: App.FACTS.maxWeightKg,
        note: `Satu kali antar minimal ${App.FACTS.minWeightKg} kg, maksimal ${App.FACTS.maxWeightKg} kg.`,
      },
      fulfillment: {
        dropoff: App.FACTS.dropoffNote,
        pickup: App.FACTS.pickupNote,
        payment: App.FACTS.paymentNote,
      },
      coverage: App.FACTS.coverageNote,
      partners: [
        {
          name: "Antar Desa",
          href: "https://testwayweb-mitra.github.io/",
          note: "Mitra pengiriman paket antar kota.",
        },
      ],
    };
  }

  /** Salinan keadaan halaman sebagai data biasa, untuk aksi baca agen. */
  getState() {
    const now = App.now();
    return {
      ...App.publicState(),
      cart: {
        version: this.version,
        weightKg: this.cartWeight(),
        lines: this.lines.map((line) => ({
          id: line.id,
          name: line.name,
          kg: line.kg,
          pricePerKg: line.pricePerKg,
          subtotal: App.money(line.pricePerKg * line.kg),
        })),
        total: App.money(this.cartTotal()),
      },
      lastOrder: this.lastOrder,
      now: {
        date: now.toISOString().slice(0, 10),
        time: now.toTimeString().slice(0, 5),
        dayOfWeek: now.getDay(),
        openToday: App.OPEN_HOURS[now.getDay()],
      },
    };
  }

  /** Tambah satu paket ke keranjang. Menolak id atau berat di luar aturan. */
  addItem(id, kg) {
    const item = App.findItem(id);
    if (item === null) {
      return App.refusal(`Paket "${id}" tidak ada di daftar.`, "id");
    }
    const weight = Number(kg);
    if (!Number.isInteger(weight) || weight < App.MIN_KG || weight > App.MAX_KG) {
      return App.refusal(`Berat harus bilangan bulat ${App.MIN_KG} sampai ${App.MAX_KG} kg.`, "kg");
    }
    const existing = this.lines.find((line) => line.id === id);
    if (existing) {
      const next = existing.kg + weight;
      if (next > App.MAX_KG) {
        return App.refusal(
          `Satu paket maksimal ${App.MAX_KG} kg. Kurangi berat atau buat baris baru.`,
          "kg",
        );
      }
      existing.kg = next;
    } else {
      this.lines.push({
        id: item.id,
        name: item.name,
        pricePerKg: item.pricePerKg,
        kg: weight,
      });
    }
    this.version += 1;
    this.renderCart();
    return {
      ok: true,
      cart: this.getState().cart,
      note: "Keranjang berubah. Belum ada pesanan.",
    };
  }

  /** Ubah berat satu baris keranjang, 0 menghapus barisnya. */
  setWeight(id, kg) {
    const line = this.lines.find((entry) => entry.id === id);
    if (!line) {
      return App.refusal(`Tidak ada baris "${id}" di keranjang.`, "id");
    }
    const weight = Number(kg);
    if (!Number.isInteger(weight) || weight < 0 || weight > App.MAX_KG) {
      return App.refusal(`Berat harus bilangan bulat 0 sampai ${App.MAX_KG} kg.`, "kg");
    }
    if (weight === 0) {
      this.lines = this.lines.filter((entry) => entry.id !== id);
    } else {
      line.kg = weight;
    }
    this.version += 1;
    this.renderCart();
    return { ok: true, cart: this.getState().cart };
  }

  /** Gambar keranjang dan tombol pesan. */
  renderCart() {
    const list = document.getElementById("cart-items");
    const total = document.getElementById("cart-total");
    const empty = document.getElementById("empty-cart");
    const button = document.getElementById("place-order");
    const status = document.getElementById("cart-status");
    if (!list) {
      return;
    }
    list.textContent = "";
    for (const line of this.lines) {
      const row = document.createElement("li");
      row.className = "cart-line";
      const label = document.createElement("span");
      label.textContent = `${line.name} ${line.kg} kg`;
      const price = document.createElement("span");
      price.textContent = App.money(line.pricePerKg * line.kg);

      const controls = document.createElement("div");
      controls.className = "quantity-controls";
      const less = document.createElement("button");
      less.type = "button";
      less.textContent = "-1 kg";
      less.addEventListener("click", () => this.setWeight(line.id, line.kg - 1));
      const more = document.createElement("button");
      more.type = "button";
      more.textContent = "+1 kg";
      more.addEventListener("click", () => this.setWeight(line.id, line.kg + 1));
      const drop = document.createElement("button");
      drop.type = "button";
      drop.textContent = "Hapus";
      drop.addEventListener("click", () => this.setWeight(line.id, 0));
      controls.append(less, more, drop);

      const wrap = document.createElement("div");
      wrap.append(label, controls);
      row.append(wrap, price);
      list.append(row);
    }
    if (total) {
      total.textContent = App.money(this.cartTotal());
    }
    if (empty) {
      empty.hidden = this.lines.length > 0;
    }
    if (button) {
      button.disabled = this.lines.length === 0;
    }
    if (status) {
      status.textContent = this.lines.length
        ? `Keranjang ${this.cartWeight()} kg.`
        : "Keranjang kosong.";
    }
  }

  /** Tampilkan atau sembunyikan kolom alamat sesuai pilihan antar jemput. */
  updateFulfillment() {
    const select = document.getElementById("fulfillment");
    const fields = document.getElementById("delivery-fields");
    const address = document.getElementById("address");
    if (!select || !fields || !address) {
      return;
    }
    const pickup = select.value === "pickup";
    fields.hidden = !pickup;
    address.disabled = !pickup;
    address.required = pickup;
  }

  /** Periksa satu pesanan tanpa mengubah apa pun. Dipakai dialog dan aksi agen. */
  checkOrder(details) {
    if (!this.lines.length) {
      return App.refusal("Keranjang masih kosong.", "cart");
    }
    const weight = this.cartWeight();
    if (weight < App.FACTS.minWeightKg) {
      return App.refusal(
        `Satu kali antar minimal ${App.FACTS.minWeightKg} kg. Tambah ${App.FACTS.minWeightKg - weight} kg lagi.`,
        "cart",
      );
    }
    if (details.expectedVersion !== undefined && details.expectedVersion !== this.version) {
      return App.refusal(
        `Keranjang sudah berubah (versi ${this.version}), jadi isinya berbeda dari yang kamu lihat. Baca ulang keadaan halaman.`,
        "expectedVersion",
      );
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Nama pengunjung belum diisi.", "customerName");
    }
    const fulfillment = details.fulfillment;
    if (fulfillment !== "dropoff" && fulfillment !== "pickup") {
      return App.refusal(`Pilihan antar harus dropoff atau pickup, bukan "${fulfillment}".`, "fulfillment");
    }
    const address = String(details.address || "").trim();
    if (fulfillment === "pickup" && !address) {
      return App.refusal("Alamat penjemputan belum diisi.", "address");
    }
    return {
      ok: true,
      items: this.lines.map((line) => ({
        id: line.id,
        name: line.name,
        quantity: line.kg,
        kg: line.kg,
        subtotal: App.money(line.pricePerKg * line.kg),
      })),
      total: App.money(this.cartTotal()),
      weightKg: weight,
      name: name,
      destination: fulfillment === "pickup" ? `Dijemput: ${address}` : "Antar sendiri ke outlet",
      when: fulfillment === "pickup" ? "Kurir menjemput hari ini" : "Bisa diantar ke outlet sekarang",
      version: this.version,
    };
  }

  /** Bentuk pesanan dari pemeriksaan yang sudah lolos. */
  static orderFrom(check) {
    const now = App.now();
    const day = now.toISOString().slice(0, 10).replace(/-/g, "").slice(2);
    App.page.orderSeq += 1;
    return {
      number: `LK-${day}-${String(App.page.orderSeq).padStart(3, "0")}`,
      items: check.items,
      total: check.total,
      weightKg: check.weightKg,
      customerName: check.name,
      destination: check.destination,
      pickup: check.destination.startsWith("Dijemput"),
      createdAt: now.toISOString(),
      note: "Pesanan demo. Tidak ada pembayaran dan tidak ada penjemputan nyata.",
    };
  }

  /** Buat pesanan demo dari keranjang. Tidak mengubah keranjang. */
  placeOrder(details) {
    const check = this.checkOrder(details);
    if (!check.ok) {
      return check;
    }
    const order = App.orderFrom(check);
    this.lastOrder = order;
    this.showConfirmation(order);
    return { ok: true, order: order, note: "Keranjang tidak diubah." };
  }

  /** Tampilkan konfirmasi pesanan di halaman. */
  showConfirmation(order) {
    const section = document.getElementById("confirmation");
    const summary = document.getElementById("order-summary");
    const items = document.getElementById("order-items");
    const total = document.getElementById("order-total");
    if (section) {
      section.hidden = false;
    }
    if (summary) {
      summary.textContent = `${order.number} untuk ${order.customerName}. ${order.destination}.`;
    }
    if (items) {
      items.textContent = "";
      for (const line of order.items) {
        const row = document.createElement("li");
        row.textContent = `${line.name} ${line.quantity} kg - ${line.subtotal}`;
        items.append(row);
      }
    }
    if (total) {
      total.textContent = `Total ${order.total}, ${order.weightKg} kg.`;
    }
  }

  /** Ambil nilai satu kolom form. */
  formField(field) {
    const form = document.getElementById("checkout-form");
    const elements = form && form.elements ? form.elements : {};
    const element = elements[field] || document.getElementById(field);
    return element ? element.value : "";
  }

  /** Tangani kirim form halaman. */
  onSubmit(event) {
    if (event && event.preventDefault) {
      event.preventDefault();
    }
    const result = this.placeOrder({
      customerName: this.formField("customerName"),
      fulfillment: this.formField("fulfillment"),
      address: this.formField("address"),
      expectedVersion: this.version,
    });
    if (result.ok) {
      return result;
    }
    const status = document.getElementById("cart-status");
    if (status) {
      status.textContent = result.reason;
    }
    return result;
  }
}

// Halaman memuat file ini lewat <script type="module">; tes meng-import-nya saja.
if (typeof document !== "undefined" && document.getElementById && document.readyState !== "loading") {
  App.start();
} else if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", () => App.start());
}
