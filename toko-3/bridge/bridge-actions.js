// Aksi yang dibagikan Kios Digital ke situs agen lain lewat jembatan aksinya. Build
// menamai file ini di bridge/agent-manifest.json. Jembatan memuatnya di frame tersembunyi
// pada origin situs ini; hanya nama di "actions.agentTools" manifest yang sampai ke agen
// mitra.
import { App } from "../script.js";

/**
 * Membagikan bacaan situs ini ke situs mitra yang memanggil jaringannya.
 *
 * Yang dibagikan hanya data publik: produk, harga, aturan lisensi, dan tautan. Tidak ada
 * isi keranjang atau pesanan satu pengunjung di sini.
 */
class BridgeActions {
  /**
   * Situs yang boleh membaca data ini. Daftar eksplisit, tanpa "*": satu-satunya situs
   * yang ditautkan halaman ini adalah mitra pengiriman.
   */
  static CALLER_ORIGINS = ["https://testwayweb-mitra.github.io"];

  /**
   * Daftarkan bacaan bersama.
   *
   * :param actions: Fasad registry runtime dengan metode register(definition).
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /** Bacaan bersama atas data publik situs. */
  static readStateAction() {
    return {
      name: "get_store_state",
      description: "Baca produk digital Kios Digital (id, harga per lisensi, nama berkas, jumlah lisensi), aturan lisensi dan pengembalian, jam dukungan, kontak dan tautan mitra. Tidak mengubah apa pun.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLER_ORIGINS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /** Data publik situs, tanpa keadaan satu pengunjung. */
  static readState() {
    return App.publicState();
  }
}

// Jembatan memanggil ekspor registerActions milik modul.
export const registerActions = BridgeActions.registerActions;
