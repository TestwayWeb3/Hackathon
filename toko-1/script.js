// Halaman Sambal Ibu Tini: menu, keranjang, formulir pesanan dan pesanan demo.
// Tombol dan formulir halaman ini, serta asisten (site-actions.js dan site.js), memanggil
// metode yang sama pada App.page, jadi keduanya mengikuti satu set aturan.

/**
 * Menjalankan halaman Sambal Ibu Tini dan menyimpan status di memori halaman.
 *
 * Satu instance, App.page, ada per halaman. Setiap operasi memeriksa seluruh masukannya
 * lebih dulu, menolak dengan {ok: false, reason, field} dan tidak mengubah apa pun.
 */
export class App {
  /**
   * Menu. Harga dalam rupiah utuh. Ini data yang dibaca asisten.
   */
  static MENU = [
    {
      id: "bawang",
      name: "Sambal Bawang",
      price: 32000,
      ingredients: "Cabai rawit merah, bawang putih, minyak goreng, garam",
      heat: "Pedas sedang",
      allergens: "Tidak ada terasi",
    },
    {
      id: "terasi",
      name: "Sambal Terasi",
      price: 35000,
      ingredients: "Cabai merah, terasi bakar, gula merah, garam",
      heat: "Pedas sedang",
      allergens: "Mengandung terasi (udang)",
    },
    {
      id: "ijo",
      name: "Sambal Ijo",
      price: 34000,
      ingredients: "Cabai hijau, bawang merah, tomat hijau, minyak goreng",
      heat: "Pedas ringan",
      allergens: "Tidak ada terasi",
    },
    {
      id: "setan",
      name: "Sambal Setan",
      price: 38000,
      ingredients: "Cabai rawit merah, cabai padi, bawang putih, garam",
      heat: "Sangat pedas",
      allergens: "Tidak ada terasi",
    },
  ];

  /**
   * Fakta yang hanya ada di HTML halaman, per topik, dengan id elemen pemegangnya.
   */
  static FACTS = {
    demo: "demo-note",
    sizeAndFees: "menu-note",
    heatAndKitchen: "kitchen-note",
    delivery: "delivery-option",
    orderTimes: "order-time-note",
    addressAndPhone: "visit-note",
    openingHours: "opening-hours",
    partners: "around-note",
  };

  /**
   * Jam pesanan hari ini, format kolom waktu halaman: HH:MM 24 jam.
   */
  static TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

  /**
   * Objek halaman yang dipakai halaman, site-actions.js dan site.js. Diisi di bawah.
   */
  static page = null;

  /**
   * Jam tetap untuk tes, sebagai string tanggal-waktu, atau null untuk jam sebenarnya.
   */
  static fixedNow = null;

  /**
   * Cari elemen halaman dan mulai dengan keranjang kosong.
   */
  constructor() {
    // Keranjang: id menu -> jumlah, sesuai urutan penambahan pertama.
    this.cart = new Map();
    // Naik pada setiap perubahan keranjang, supaya pesanan tidak memakai keranjang yang
    // belum dilihat pengunjung.
    this.version = 0;
    this.latestOrder = null;
    this.form = document.querySelector("#checkout-form");
    this.nameField = document.querySelector("#customer-name");
    this.fulfillment = document.querySelector("#fulfillment");
    this.address = document.querySelector("#address");
    this.timeField = document.querySelector("#order-time");
    this.cartList = document.querySelector("#cart-items");
    this.confirmation = document.querySelector("#confirmation");
  }

  /**
   * Waktu sekarang, atau jam tetap tes bila diisi.
   *
   * :return: Tanggal dan waktu sekarang.
   */
  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /**
   * Format rupiah utuh seperti yang ditampilkan halaman, misalnya "Rp32.000".
   *
   * :param amount: Jumlah dalam rupiah.
   * :return: Jumlah dalam format rupiah.
   */
  static money(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Cari item menu berdasarkan id.
   *
   * :param id: Id menu.
   * :return: Item menu, atau null bila tidak ada.
   */
  static findItem(id) {
    for (const item of App.MENU) {
      if (item.id === id) {
        return item;
      }
    }
    return null;
  }

  /**
   * Buat penolakan: tidak ada yang berubah, alasannya menjelaskan yang harus diperbaiki.
   *
   * :param reason: Pesan untuk pengunjung.
   * :param field: Masukan yang dimaksud.
   * :return: Penolakan.
   */
  static refusal(reason, field) {
    return {
      ok: false,
      reason: reason,
      field: field,
    };
  }

  /**
   * Rapatkan spasi pada teks halaman, seperti yang dibaca pengunjung.
   *
   * :param text: Teksnya.
   * :return: Teks satu baris, sudah dipangkas.
   */
  static plain(text) {
    return String(text).replace(/\s+/g, " ").trim();
  }

  /**
   * Buat elemen dengan teks dan kelas opsional. textContent menyimpan masukan sebagai data.
   *
   * :param tag: Nama tag.
   * :param text: Teks, atau undefined bila tidak ada.
   * :param className: Kelas, atau undefined bila tidak ada.
   * :return: Elemen baru.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Buat tombol dengan label aksesibel.
   *
   * :param text: Teks yang terlihat.
   * :param label: aria-label.
   * :param handler: Penangan klik.
   * :return: Tombol baru.
   */
  static button(text, label, handler) {
    const node = App.element("button", text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  /**
   * Hubungkan formulir dan render menu serta keranjang kosong.
   */
  start() {
    this.form.addEventListener("input", this.clearMessage.bind(this));
    this.fulfillment.addEventListener("change", this.updateFulfillment.bind(this));
    this.form.addEventListener("submit", this.onSubmit.bind(this));
    this.renderMenu();
    this.renderCart();
    this.updateFulfillment();
  }

  /**
   * Daftar id menu, untuk skema aksi asisten.
   *
   * :return: Id sesuai urutan menu.
   */
  catalogIds() {
    const ids = [];
    for (const item of App.MENU) {
      ids.push(item.id);
    }
    return ids;
  }

  /**
   * Render satu artikel per item menu, masing-masing dengan tombol tambah ke keranjang.
   */
  renderMenu() {
    const list = document.querySelector("#menu-items");
    for (const item of App.MENU) {
      const article = App.element("article", undefined, "menu-item");
      const heading = App.element("div", undefined, "item-heading");
      heading.append(App.element("h3", item.name), App.element("strong", App.money(item.price)));
      const actions = App.element("div", undefined, "item-actions");
      actions.append(App.element("span", item.heat, "heat"),
        App.button("Tambah", `Tambah ${item.name} ke keranjang`, this.stepFromButton.bind(this, item.id, 1)));
      article.append(heading, App.element("p", item.ingredients),
        App.element("p", `Alergen: ${item.allergens}.`, "demo-note"), actions);
      list.append(article);
    }
  }

  /**
   * Jumlahkan keranjang.
   *
   * :return: Total dalam rupiah.
   */
  cartTotal() {
    let total = 0;
    for (const [id, quantity] of this.cart) {
      total += App.findItem(id).price * quantity;
    }
    return total;
  }

  /**
   * Baca data dan status halaman untuk asisten: tanggal dan jam hari ini, menu, fakta
   * halaman, keranjang dengan versinya, dan pesanan demo terakhir di tab ini.
   *
   * :return: Status sebagai JSON biasa, berisi salinan bukan objek hidup.
   */
  getState() {
    return {
      today: App.today(),
      menu: App.menuState(),
      pageFacts: this.pageFacts(),
      cart: this.cartState(),
      latestOrder: this.latestOrder === null ? null : JSON.parse(JSON.stringify(this.latestOrder)),
    };
  }

  /**
   * Jelaskan hari ini, dihitung dari jam setiap kali, karena halaman bisa terbuka lewat
   * tengah malam.
   *
   * :return: Tanggal sebagai YYYY-MM-DD, hari dengan nama harinya, dan jam sebagai HH:MM.
   */
  static today() {
    const now = App.now();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return {
      date: `${now.getFullYear()}-${month}-${day}`,
      day: new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(now),
      time: `${hours}:${minutes}`,
    };
  }

  /**
   * Jelaskan menu dengan harga seperti yang ditampilkan halaman.
   *
   * :return: Satu entri per item menu.
   */
  static menuState() {
    const menu = [];
    for (const item of App.MENU) {
      menu.push({
        id: item.id,
        name: item.name,
        price: App.money(item.price),
        ingredients: item.ingredients,
        heat: item.heat,
        allergens: item.allergens,
      });
    }
    return menu;
  }

  /**
   * Baca fakta yang hanya ada di HTML halaman, dengan alamat setiap tautan.
   *
   * :return: Fakta per topik, masing-masing dengan teks dan tautannya.
   */
  pageFacts() {
    return App.factsIn(document);
  }

  /**
   * Baca fakta halaman dari sebuah dokumen: halaman itu sendiri, atau salinan yang diambil
   * jembatan aksi (bridge/bridge-actions.js).
   *
   * :param doc: Dokumen halaman.
   * :return: Fakta per topik, masing-masing dengan teks dan tautannya.
   */
  static factsIn(doc) {
    const facts = {};
    for (const [topic, id] of Object.entries(App.FACTS)) {
      facts[topic] = App.fact(doc.querySelector(`#${id}`));
    }
    return facts;
  }

  /**
   * Baca teks satu elemen halaman dan alamat setiap tautan di dalamnya.
   *
   * :param element: Elemennya.
   * :return: Teks dan tautannya.
   */
  static fact(element) {
    const links = [];
    // textContent melewatkan alamat tautan, jadi baca juga setiap href.
    for (const link of element.querySelectorAll("a")) {
      links.push({
        text: App.plain(link.textContent),
        href: link.href,
      });
    }
    return {
      text: App.plain(element.textContent),
      links: links,
    };
  }

  /**
   * Jelaskan keranjang: versinya, setiap baris dan totalnya, seperti yang ditampilkan.
   *
   * :return: Keranjang sebagai JSON biasa.
   */
  cartState() {
    return {
      version: this.version,
      items: this.cartLines(),
      total: App.money(this.cartTotal()),
    };
  }

  /**
   * Daftar baris keranjang sesuai urutan penambahan pertama.
   *
   * :return: Satu entri per baris, dengan id, nama, jumlah dan total baris.
   */
  cartLines() {
    const lines = [];
    for (const [id, quantity] of this.cart) {
      const item = App.findItem(id);
      lines.push({
        id: id,
        name: item.name,
        quantity: quantity,
        lineTotal: App.money(item.price * quantity),
      });
    }
    return lines;
  }

  /**
   * Periksa baris keranjang tanpa mengubah apa pun.
   *
   * :param lines: Daftar {id, quantity}.
   * :return: Penolakan, atau null bila setiap baris sah.
   */
  static checkLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return App.refusal("Sebutkan minimal satu sambal.", "items");
    }
    const seen = new Set();
    for (const line of lines) {
      if (App.findItem(line.id) === null) {
        return App.refusal(`Menu tidak punya sambal dengan id "${line.id}".`, "id");
      }
      if (seen.has(line.id)) {
        return App.refusal("Sebutkan setiap sambal satu kali saja.", "id");
      }
      seen.add(line.id);
      if (!Number.isInteger(line.quantity) || line.quantity < 0) {
        return App.refusal("Isi jumlah dengan bilangan bulat, 0 atau lebih.", "quantity");
      }
    }
    return null;
  }

  /**
   * Tetapkan jumlah persis setiap sambal yang disebut. 0 menghapusnya, dan sambal yang
   * tidak disebut tetap. Semua baris diperiksa sebelum ada perubahan.
   *
   * :param lines: Daftar {id, quantity}.
   * :return: {ok: true, cart} dengan versi baru, atau penolakan.
   */
  setQuantities(lines) {
    const refused = App.checkLines(lines);
    if (refused !== null) {
      return refused;
    }
    const messages = [];
    for (const line of lines) {
      if (line.quantity) {
        this.cart.set(line.id, line.quantity);
      } else {
        this.cart.delete(line.id);
      }
      messages.push(`${App.findItem(line.id).name}: ${line.quantity} di keranjang.`);
    }
    this.version += 1;
    this.renderCart();
    document.querySelector("#cart-status").textContent =
      `${messages.join(" ")} Total ${App.money(this.cartTotal())}.`;
    return {
      ok: true,
      cart: this.cartState(),
    };
  }

  /**
   * Tambah sejumlah satu sambal ke keranjang, sisanya tetap.
   *
   * :param id: Id menu.
   * :param quantity: Berapa yang ditambah, 1 atau lebih.
   * :return: {ok: true, cart} dengan versi baru, atau penolakan.
   */
  addItem(id, quantity) {
    if (App.findItem(id) === null) {
      return App.refusal(`Menu tidak punya sambal dengan id "${id}".`, "id");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return App.refusal("Tambah minimal satu botol, sebagai bilangan bulat.", "quantity");
    }
    return this.setQuantities([
      {
        id: id,
        quantity: (this.cart.get(id) || 0) + quantity,
      },
    ]);
  }

  /**
   * Ubah jumlah satu sambal dengan satu langkah, tidak pernah di bawah 0. Tombol halaman
   * memakai ini.
   *
   * :param id: Id menu.
   * :param change: Langkahnya, misalnya 1 atau -1.
   * :return: {ok: true, cart}, atau penolakan.
   */
  changeQuantity(id, change) {
    return this.setQuantities([
      {
        id: id,
        quantity: Math.max(0, (this.cart.get(id) || 0) + change),
      },
    ]);
  }

  /**
   * Tangani tombol menu atau keranjang yang mengubah jumlah, menjaga fokus keyboard di
   * keranjang.
   *
   * :param id: Id menu.
   * @param change: Langkahnya, misalnya 1 atau -1.
   */
  stepFromButton(id, change) {
    const label = this.focusedCartLabel();
    this.changeQuantity(id, change);
    this.restoreCartFocus(label);
  }

  /**
   * Tangani tombol Hapus pada baris keranjang, menjaga fokus keyboard di keranjang.
   *
   * :param id: Id menu.
   */
  removeFromButton(id) {
    const label = this.focusedCartLabel();
    this.setQuantities([
      {
        id: id,
        quantity: 0,
      },
    ]);
    this.restoreCartFocus(label);
  }

  /**
   * Baca label tombol keranjang yang sedang fokus, sebelum keranjang dibangun ulang.
   *
   * :return: aria-label tombol, atau null bila fokus tidak di keranjang.
   */
  focusedCartLabel() {
    const active = document.activeElement;
    if (active && this.cartList.contains(active)) {
      return active.getAttribute("aria-label");
    }
    return null;
  }

  /**
   * Kembalikan fokus ke tombol hasil bangun ulang dengan label sama, atau ke kolom nama
   * bila barisnya sudah hilang.
   *
   * :param label: Label dari focusedCartLabel(), atau null untuk tidak melakukan apa pun.
   */
  restoreCartFocus(label) {
    if (!label) {
      return;
    }
    let next = null;
    for (const node of this.cartList.querySelectorAll("button")) {
      if (next === null && node.getAttribute("aria-label") === label) {
        next = node;
      }
    }
    (next || this.nameField).focus();
  }

  /**
   * Bangun ulang daftar keranjang, totalnya dan tombol pesan. Tidak memindah fokus.
   */
  renderCart() {
    this.cartList.replaceChildren();
    for (const [id, quantity] of this.cart) {
      const item = App.findItem(id);
      const row = App.element("li");
      const line = App.element("div", undefined, "cart-line");
      line.append(App.element("strong", item.name), App.element("span", App.money(item.price * quantity)));
      const controls = App.element("div", undefined, "quantity-controls");
      const remove = App.button("Hapus", `Hapus ${item.name}`, this.removeFromButton.bind(this, id));
      remove.className = "remove";
      controls.append(App.button("−", `Kurangi ${item.name}`, this.stepFromButton.bind(this, id, -1)),
        App.element("span", String(quantity)),
        App.button("+", `Tambah ${item.name}`, this.stepFromButton.bind(this, id, 1)), remove);
      row.append(line, controls);
      this.cartList.append(row);
    }
    document.querySelector("#empty-cart").hidden = this.cart.size > 0;
    document.querySelector("#cart-total").textContent = App.money(this.cartTotal());
    document.querySelector("#place-order").disabled = this.cart.size === 0;
  }

  /**
   * Tampilkan kolom alamat hanya untuk kirim, dan wajibkan saat itu.
   */
  updateFulfillment() {
    const delivery = this.fulfillment.value === "delivery";
    document.querySelector("#delivery-fields").hidden = !delivery;
    this.address.disabled = !delivery;
    this.address.required = delivery;
  }

  /**
   * Periksa pesanan demo terhadap keranjang sekarang tanpa membuatnya. Dialog konfirmasi
   * juga memanggil ini, jadi yang ditampilkan persis yang akan dipesan.
   *
   * :param details: customerName, fulfillment ("pickup" atau "delivery"), address,
   *   orderTime (HH:MM atau kosong untuk secepatnya) dan expectedVersion.
   * :return: Penolakan, atau {ok: true} dengan nama, tujuan, waktu, item dan total.
   */
  checkOrder(details) {
    if (!this.cart.size) {
      return App.refusal("Keranjang masih kosong. Tambahkan satu botol dulu.", "cart");
    }
    if (details.expectedVersion !== this.version) {
      return App.refusal("Keranjang berubah sejak dibaca. Baca ulang dan cocokkan dengan pengunjung sebelum memesan.", "expectedVersion");
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Isi nama kamu.", "customerName");
    }
    if (details.fulfillment !== "pickup" && details.fulfillment !== "delivery") {
      return App.refusal("Pilih ambil di toko atau kirim.", "fulfillment");
    }
    const delivery = details.fulfillment === "delivery";
    // Kolom alamat dinonaktifkan untuk ambil sendiri, jadi alamat hanya dipakai saat kirim.
    const address = delivery ? String(details.address || "").trim() : "";
    if (delivery && !address) {
      return App.refusal("Isi alamat kirim.", "address");
    }
    const time = String(details.orderTime || "").trim();
    // Kolom waktu halaman selalu HH:MM; teks asisten bisa bukan.
    if (time && !App.TIME.test(time)) {
      return App.refusal("Tulis jam sebagai HH:MM format 24 jam, misalnya 18:30.", "orderTime");
    }
    return {
      ok: true,
      name: name,
      fulfillment: details.fulfillment,
      address: address,
      destination: delivery ? `Kirim ke ${address}` : "Ambil di Sambal Ibu Tini",
      when: time || "secepatnya",
      items: this.cartLines(),
      total: App.money(this.cartTotal()),
    };
  }

  /**
   * Buat pesanan dari pemeriksaan yang lulus, dengan nomor pesanan baru. Halaman dan
   * jendela pesanan jembatan sama-sama memakai ini.
   *
   * :param check: Hasil checkOrder() yang lulus.
   * :return: Pesanan: nomornya, nama, ambil atau kirim, alamat, waktu, item dan total.
   */
  static orderFrom(check) {
    return {
      orderId: `DEMO-${App.now().getTime()}`,
      name: check.name,
      fulfillment: check.fulfillment,
      address: check.address,
      destination: check.destination,
      when: check.when,
      items: check.items,
      total: check.total,
    };
  }

  /**
   * Buat pesanan demo untuk seluruh keranjang, tampilkan konfirmasinya dan kosongkan
   * keranjang. Tidak ada yang dibayar, dikirim atau dimasak. Formulir dan fokus halaman
   * tidak disentuh.
   *
   * :param details: Detail yang sama dengan checkOrder().
   * :return: {ok: true, order, cart}, atau penolakan dari checkOrder().
   */
  placeOrder(details) {
    const check = this.checkOrder(details);
    if (!check.ok) {
      return check;
    }
    const order = App.orderFrom(check);
    document.querySelector("#order-summary").textContent =
      `${order.name}, pesanan ${order.orderId} diterima. ${order.destination}, ${order.when}.`;
    const rows = [];
    for (const line of order.items) {
      rows.push(App.element("li", `${line.quantity} × ${line.name} — ${line.lineTotal}`));
    }
    document.querySelector("#order-items").replaceChildren(...rows);
    document.querySelector("#order-total").textContent = `Total: ${order.total}`;
    this.latestOrder = order;
    this.cart.clear();
    this.version += 1;
    this.renderCart();
    // Penolakan lama di formulir halaman tidak boleh berdampingan dengan konfirmasi baru.
    this.nameField.setCustomValidity("");
    this.address.setCustomValidity("");
    this.timeField.setCustomValidity("");
    this.confirmation.hidden = false;
    return {
      ok: true,
      order: JSON.parse(JSON.stringify(order)),
      cart: this.cartState(),
    };
  }

  /**
   * Cari kolom formulir yang dimaksud sebuah penolakan.
   *
   * :param field: Nama kolom pada penolakan.
   * :return: Kolom formulir, atau null bila penolakan bukan soal kolom.
   */
  formField(field) {
    if (field === "customerName") {
      return this.nameField;
    }
    if (field === "address") {
      return this.address;
    }
    if (field === "orderTime") {
      return this.timeField;
    }
    return null;
  }

  /**
   * Tangani formulir pesanan: buat pesanan dengan keranjang yang dilihat pengunjung, atau
   * tampilkan pesan situs pada kolom yang dimaksud. Lalu reset formulir dan fokuskan
   * konfirmasi.
   *
   * :param event: Peristiwa submit.
   */
  onSubmit(event) {
    event.preventDefault();
    if (!this.cart.size) {
      return;
    }
    const result = this.placeOrder({
      customerName: this.nameField.value,
      fulfillment: this.fulfillment.value,
      address: this.address.value,
      orderTime: this.timeField.value,
      expectedVersion: this.version,
    });
    if (!result.ok) {
      const field = this.formField(result.field);
      if (field !== null) {
        field.setCustomValidity(result.reason);
        this.form.reportValidity();
      } else {
        // Formulir tidak bisa menyebabkan ini, tapi tetap jelaskan kenapa tidak terjadi.
        document.querySelector("#cart-status").textContent = result.reason;
      }
      return;
    }
    this.form.reset();
    this.updateFulfillment();
    this.confirmation.focus();
  }

  /**
   * Hapus pesan kolom begitu pengunjung mengubahnya.
   *
   * :param event: Peristiwa input.
   */
  clearMessage(event) {
    event.target.setCustomValidity("");
  }
}

// Mulai hanya di halaman situs. Jembatan aksi (bridge/bridge-actions.js) mengimpor file
// ini untuk menu dan pembantunya, di frame yang tidak punya elemen halaman.
if (typeof document !== "undefined" && document.querySelector("#menu-items")) {
  App.page = new App();
  App.page.start();
}
