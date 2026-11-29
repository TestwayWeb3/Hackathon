// Aksi yang dibagikan situs ini ke situs agen lain, lewat jembatan aksinya.
// Build menamai file ini di bridge/agent-manifest.json. Saat asisten situs lain memanggil
// situs ini, jembatan memuatnya di frame tersembunyi pada origin situs ini, yang tidak
// punya halaman. Hanya nama di "actions.agentTools" manifest yang sampai ke agen mitra.
import { App } from "../script.js";
// Membaca halaman butuh kebijakan Trusted Types milik runtime di situs yang menyalakannya.
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Membagikan bacaan situs ini ke situs mitra yang memanggil jaringannya.
 *
 * Setiap bacaan berjalan di sini, di frame tersembunyi pada origin situs ini, dengan kode
 * situs ini. Tidak ada di sini yang bisa melihat halaman atau apa yang dilakukan satu
 * pengunjung di halamannya, seperti keranjang.
 */
class BridgeActions {
  /**
   * Situs yang boleh memanggil bacaan ini, sebagai origin persis dengan portnya.
   */
  static CALLERS = [
    "http://localhost:8081",
  ];

  /**
   * Setiap situs di web, untuk bacaan yang hanya mengembalikan apa yang sudah tampil di
   * halaman publik, seperti harga atau menu.
   */
  static EVERY_SITE = ["*"];

  /**
   * Halaman situs, untuk fakta yang hanya ada di HTML-nya.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  /**
   * Daftarkan bacaan bersama.
   *
   * :param actions: Fasad registry runtime dengan metode register(definition).
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /**
   * Jelaskan bacaan bersama atas data situs dan fakta halaman.
   *
   * :return: Definisi aksi.
   */
  static readStateAction() {
    return {
      // Aksi halaman punya nama dan masukan sama, jadi instruksi jaringan cocok untuk
      // keduanya.
      name: "get_store_state",
      description: "Baca menu sambal (id, harga, bahan, tingkat pedas, alergen) dan fakta halaman dengan tautannya, seperti alamat, telepon, jam buka dan mitra. Tidak mengubah apa pun. Panggil sebelum menjawab soal menu, harga atau jam buka.",
      effect: "read",
      availability: "bridge",
      // Menu, harga dan jam buka sudah tampil di halaman publik situs ini.
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Baca data situs dan fakta yang hanya ada di HTML halaman.
   *
   * :return: Promise berisi data dan fakta halaman.
   */
  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      menu: App.menuState(),
      pageFacts: App.factsIn(page),
    };
  }

  /**
   * Ambil satu halaman situs dan uraikannya, supaya faktanya bisa dibaca seperti di halaman.
   *
   * :param url: Alamat halaman.
   * :return: Promise berisi dokumen terurai, dengan tautan yang diselesaikan terhadap halaman.
   * :raises Error: Bila tidak ada DOMParser, atau halaman tidak bisa dibaca.
   */
  static async readPage(url) {
    // Periksa dulu: Node punya fetch tanpa DOMParser, jadi tes tidak pernah mengirim
    // permintaan sungguhan.
    if (typeof DOMParser === "undefined") {
      throw new Error("Membaca halaman situs butuh browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Halaman situs menjawab ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    // Halaman terurai menyelesaikan tautan terhadap alamat frame ini. Elemen base membuatnya
    // terhadap alamat halaman itu sendiri, seperti di halaman.
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

// Jembatan memanggil ekspor registerActions milik modul.
export const registerActions = BridgeActions.registerActions;
