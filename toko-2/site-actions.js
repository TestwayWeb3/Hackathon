// Mendaftarkan operasi Laundry Kilat sebagai aksi agen. agent-manifest.json memuat modul
// ini lewat "actions.module"; hanya nama di "actions.agentTools" yang menjadi tool model,
// dipanggil sebagai website_<nama>.
//
// Setiap aksi membungkus metode App.page dari script.js, jadi asisten dan tombol halaman
// memakai aturan yang sama.
import { App } from "./script.js";

/**
 * Operasi halaman laundry sebagai aksi yang bisa dipanggil agen.
 *
 * Runtime memeriksa argumen terhadap inputSchema sebelum execute, dan meminta pengunjung
 * mengonfirmasi aksi "irreversible" lebih dulu. Operasi menolak masukan salah dengan
 * {ok: false, reason, field} dan tidak mengubah apa pun.
 */
class SiteActions {
  /**
   * Daftarkan semua aksi situs ke runtime.
   *
   * :param actions: Fasad registry runtime dengan metode register(definition).
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.placeOrderAction());
  }

  /** Aksi baca: paket, tarif per kg, keranjang, aturan, dan pesanan terakhir. */
  static readStateAction() {
    return {
      name: "get_store_state",
      description: "Read the laundry packages (id, price per kg, days to finish, note), the cart with its version and weight, the minimum and maximum weight per trip, drop-off and pickup rules, payment, service area, the last demo order in this tab, the clock, and the partners with their links. Call it before answering about any of these, and again in every turn that needs them: the visitor also uses this page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /** Salinan keadaan halaman sebagai data biasa. */
  static readState() {
    return App.page.getState();
  }

  /** Aksi tulis: tambah paket ke keranjang, id dibatasi enum katalog. */
  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: "Call it only when the visitor asks, with an id from website_get_store_state. Add a weight in whole kilograms of one package to the visible cart, leaving the rest. Returns the cart with its new version and weight, or ok false with a reason. It places no order and takes no payment.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "kg"],
        properties: {
          id: {
            type: "string",
            enum: App.page ? App.page.catalogIds() : App.MENU.map((item) => item.id),
            description: "A package id from website_get_store_state.",
          },
          kg: {
            type: "integer",
            minimum: 1,
            maximum: 30,
            description: "Weight to add, in whole kilograms.",
          },
        },
      },
      execute: SiteActions.addToCart,
    };
  }

  /** Tambah lewat operasi keranjang halaman. */
  static addToCart(args) {
    return App.page.addItem(args.id, args.kg);
  }

  /** Aksi tak-bisa-dibatalkan: pesanan demo untuk seluruh keranjang. */
  static placeOrderAction() {
    return {
      name: "place_order",
      description: "Place a demo order for the whole cart now. Ask first for the visitor's name and whether they drop it off or want the courier to pick it up, plus the pickup address for a pickup. In the turn you call it, call website_get_store_state first and wait for the result: it needs the current cart version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion and a cart under the minimum weight. Returns the order with its number. There is no payment.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["customerName", "fulfillment", "expectedVersion"],
        properties: {
          customerName: {
            type: "string",
            maxLength: 80,
            description: "The name the visitor gave.",
          },
          fulfillment: {
            type: "string",
            enum: ["dropoff", "pickup"],
            description: "Drop off at the outlet, or the courier picks it up.",
          },
          address: {
            type: "string",
            maxLength: 300,
            description: "The pickup address the visitor gave. Pickup only.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The current cart version in this turn: from website_get_store_state, or from a cart change after that read.",
          },
        },
      },
      execute: SiteActions.placeOrder,
    };
  }

  /** Buat pesanan lewat operasi yang sama dengan form halaman. */
  static placeOrder(args) {
    return App.page.placeOrder(args);
  }
}

// Runtime memanggil export registerActions dari modul ini.
export const registerActions = SiteActions.registerActions;
