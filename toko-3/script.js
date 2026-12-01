// Data dan logika halaman Kios Digital. Halaman dan asisten membaca satu objek App.page,
// jadi tombol di halaman dan aksi agen memakai aturan yang sama.
//
// Tanpa jaringan: file ini hanya mengurus data, keranjang, dan form. Runtime agen ada di
// site.js.

/**
 * Aplikasi halaman Kios Digital.
 */
export class App {
  /** Produk digital yang dijual. Harga per lisensi, dalam rupiah. */
  static MENU = [
    {
      id: "template_notion",
      name: "Template Notion Rencana Usaha",
      price: 45000,
      file: "rencana-usaha-notion.zip",
      seats: 1,
      note: "Satu ruang Notion berisi anggaran, target bulanan dan daftar tugas. Salin ke akunmu sendiri.",
    },
    {
      id: "preset_lightroom",
      name: "Preset Lightroom Hangat Cikarang",
      price: 65000,
      file: "hangat-cikarang.xmp",
      seats: 2,
      note: "Sepuluh preset warna untuk foto makanan. Untuk Lightroom desktop dan mobile.",
    },
    {
      id: "font_aksara",
      name: "Font Aksara Nusantara",
      price: 120000,
      file: "aksara-nusantara.zip",
      seats: 3,
      note: "Keluarga font untuk judul dan teks pendek, format OTF dan WOFF2.",
    },
  ];

  /** Fakta halaman yang juga dibaca asisten. */
  static FACTS = {
    name: "Kios Digital",
    address: "Jl. Cempaka 5, Cikarang Barat, Bekasi (studio, bukan toko fisik)",
    phone: "021-5550159",
    hours: "Dukungan lewat email, Senin sampai Jumat 09.00 sampai 17.00.",
    supportEmail: "dukungan@kiosdigital.example",
    paymentNote: "Pembayaran dan pengiriman berkas belum aktif di demo ini.",
    licenseNote: "Setiap produk punya jumlah lisensi sendiri. Lisensi tidak bisa dipindah ke akun lain setelah dipakai.",
    refundNote: "Produk digital tidak bisa dikembalikan setelah berkas dikirim.",
    partnerNote: "Butuh versi cetak atau dikirim fisik? Mitra logistik kami Antar Desa melayani pengiriman paket antar kota.",
  };

  /** Jumlah lisensi paling sedikit dan paling banyak per baris keranjang. */
  static MIN_SEATS = 1;

  static MAX_SEATS = 9;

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

  /** Cari satu produk dari id-nya. */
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
    if (form && form.addEventListener) {
      form.addEventListener("submit", (event) => page.onSubmit(event));
    }
    return page;
  }

  /** Id semua produk, dipakai sebagai enum argumen add_to_cart. */
  catalogIds() {
    return App.MENU.map((item) => item.id);
  }

  /** Gambar daftar produk ke halaman. */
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
      price.textContent = App.money(item.price);
      heading.append(name, price);

      const note = document.createElement("p");
      note.textContent = item.note;
      const meta = document.createElement("p");
      meta.textContent = `Berkas ${item.file} - ${item.seats} lisensi.`;

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Tambah 1 lisensi";
      button.addEventListener("click", () => this.addItem(item.id, 1));
      actions.append(button);

      card.append(heading, note, meta, actions);
      host.append(card);
    }
  }

  /** Total rupiah keranjang. */
  cartTotal() {
    let total = 0;
    for (const line of this.lines) {
      total += line.price * line.quantity;
    }
    return total;
  }

  /** Jumlah lisensi di seluruh keranjang. */
  cartSeats() {
    let seats = 0;
    for (const line of this.lines) {
      seats += line.quantity;
    }
    return seats;
  }

  /** Data publik situs: sama untuk semua pengunjung, tanpa isi keranjang. */
  static publicState() {
    return {
      store: {
        name: App.FACTS.name,
        address: App.FACTS.address,
        phone: App.FACTS.phone,
        hours: App.FACTS.hours,
        supportEmail: App.FACTS.supportEmail,
      },
      products: App.MENU.map((item) => ({
        id: item.id,
        name: item.name,
        price: App.money(item.price),
        priceNumber: item.price,
        file: item.file,
        seats: item.seats,
        note: item.note,
      })),
      terms: {
        payment: App.FACTS.paymentNote,
        license: App.FACTS.licenseNote,
        refund: App.FACTS.refundNote,
        seatsPerLine: `Satu produk ${App.MIN_SEATS} sampai ${App.MAX_SEATS} lisensi per baris.`,
      },
      partners: [
        {
          name: "Antar Desa",
          href: "https://testwayweb-mitra.github.io/",
          note: "Mitra pengiriman paket antar kota, untuk versi cetak.",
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
        seats: this.cartSeats(),
        lines: this.lines.map((line) => ({
          id: line.id,
          name: line.name,
          quantity: line.quantity,
          price: App.money(line.price),
          subtotal: App.money(line.price * line.quantity),
        })),
        total: App.money(this.cartTotal()),
      },
      lastOrder: this.lastOrder,
      now: {
        date: now.toISOString().slice(0, 10),
        time: now.toTimeString().slice(0, 5),
      },
    };
  }

  /** Tambah satu produk ke keranjang. Menolak id atau jumlah lisensi di luar aturan. */
  addItem(id, quantity) {
    const item = App.findItem(id);
    if (item === null) {
      return App.refusal(`Produk "${id}" tidak ada di katalog.`, "id");
    }
    const seats = Number(quantity);
    if (!Number.isInteger(seats) || seats < App.MIN_SEATS || seats > App.MAX_SEATS) {
      return App.refusal(`Lisensi harus bilangan bulat ${App.MIN_SEATS} sampai ${App.MAX_SEATS}.`, "quantity");
    }
    const existing = this.lines.find((line) => line.id === id);
    if (existing) {
      const next = existing.quantity + seats;
      if (next > App.MAX_SEATS) {
        return App.refusal(`Satu produk maksimal ${App.MAX_SEATS} lisensi per baris.`, "quantity");
      }
      existing.quantity = next;
    } else {
      this.lines.push({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: seats,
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

  /** Ubah jumlah lisensi satu baris keranjang, 0 menghapus barisnya. */
  setQuantity(id, quantity) {
    const line = this.lines.find((entry) => entry.id === id);
    if (!line) {
      return App.refusal(`Tidak ada baris "${id}" di keranjang.`, "id");
    }
    const seats = Number(quantity);
    if (!Number.isInteger(seats) || seats < 0 || seats > App.MAX_SEATS) {
      return App.refusal(`Lisensi harus bilangan bulat 0 sampai ${App.MAX_SEATS}.`, "quantity");
    }
    if (seats === 0) {
      this.lines = this.lines.filter((entry) => entry.id !== id);
    } else {
      line.quantity = seats;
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
      label.textContent = `${line.name} x${line.quantity} lisensi`;
      const price = document.createElement("span");
      price.textContent = App.money(line.price * line.quantity);

      const controls = document.createElement("div");
      controls.className = "quantity-controls";
      const less = document.createElement("button");
      less.type = "button";
      less.textContent = "-1";
      less.addEventListener("click", () => this.setQuantity(line.id, line.quantity - 1));
      const more = document.createElement("button");
      more.type = "button";
      more.textContent = "+1";
      more.addEventListener("click", () => this.setQuantity(line.id, line.quantity + 1));
      const drop = document.createElement("button");
      drop.type = "button";
      drop.textContent = "Hapus";
      drop.addEventListener("click", () => this.setQuantity(line.id, 0));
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
        ? `Keranjang ${this.cartSeats()} lisensi.`
        : "Keranjang kosong.";
    }
  }

  /** Periksa satu pesanan tanpa mengubah apa pun. Dipakai dialog dan aksi agen. */
  checkOrder(details) {
    if (!this.lines.length) {
      return App.refusal("Keranjang masih kosong.", "cart");
    }
    if (details.expectedVersion !== undefined && details.expectedVersion !== this.version) {
      return App.refusal(
        `Keranjang sudah berubah (versi ${this.version}), jadi isinya berbeda dari yang kamu lihat. Baca ulang keadaan halaman.`,
        "expectedVersion",
      );
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Nama pembeli belum diisi.", "customerName");
    }
    const email = String(details.email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return App.refusal("Alamat email belum diisi atau bentuknya salah. Berkas lisensi dikirim ke email itu.", "email");
    }
    return {
      ok: true,
      items: this.lines.map((line) => ({
        id: line.id,
        name: line.name,
        quantity: line.quantity,
        subtotal: App.money(line.price * line.quantity),
      })),
      total: App.money(this.cartTotal()),
      seats: this.cartSeats(),
      name: name,
      destination: `Berkas dikirim ke ${email}`,
      when: "Berkas dikirim setelah pesanan dibuat (demo: tidak ada berkas sungguhan)",
      version: this.version,
    };
  }

  /** Bentuk pesanan dari pemeriksaan yang sudah lolos. */
  static orderFrom(check) {
    const now = App.now();
    const day = now.toISOString().slice(0, 10).replace(/-/g, "").slice(2);
    App.page.orderSeq += 1;
    return {
      number: `KD-${day}-${String(App.page.orderSeq).padStart(3, "0")}`,
      items: check.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        subtotal: item.subtotal,
      })),
      total: check.total,
      seats: check.seats,
      customerName: check.name,
      destination: check.destination,
      createdAt: now.toISOString(),
      note: "Pesanan demo. Tidak ada pembayaran dan tidak ada berkas yang dikirim.",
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
        row.textContent = `${line.name} x${line.quantity} lisensi - ${line.subtotal}`;
        items.append(row);
      }
    }
    if (total) {
      total.textContent = `Total ${order.total}, ${order.seats} lisensi.`;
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
      email: this.formField("email"),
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
