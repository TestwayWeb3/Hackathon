// Registers Sambal Ibu Tini's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called as website_<name>.
//
// Every action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page buttons follow one set of rules. This module imports script.js
// through the same URL index.html uses, so both share the state.
import { App } from "./script.js";

/**
 * Describes the sambal page's operations as actions an agent can call.
 *
 * The runtime checks arguments against inputSchema before execute runs, and asks the
 * visitor to confirm an "irreversible" action first. Operations refuse bad input by
 * returning {ok: false, reason, field} and change nothing.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.placeOrderAction());
  }

  /**
   * Describe the read action that returns the page's data and current state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_store_state",
      description: "Read the sambal menu (id, price, ingredients, heat level, allergens), the cart with its version, the last demo order in this tab, today's date and time, and the page facts with their links: bottle size, fees, kitchen, delivery, order times, address, phone, opening hours and partners. Call it before answering about any of these, and again in every turn that needs them: the visitor also uses this page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the write action that adds sambal to the cart.
   *
   * :return: The action definition.
   */
  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: "Call it only when the visitor asks, with an id from website_get_store_state. Add a quantity of one sambal to the visible cart, leaving the rest. Returns the cart with its new version, or ok false with a reason. It places no order.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: {
            type: "string",
            enum: App.page ? App.page.catalogIds() : App.MENU.map((item) => item.id),
            description: "A menu id from website_get_store_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 99,
            description: "How many bottles to add.",
          },
        },
      },
      execute: SiteActions.addToCart,
    };
  }

  /**
   * Add sambal through the page's own cart operation.
   *
   * :param args: Arguments already checked against inputSchema, with id and quantity.
   * :return: The updated cart, or a refusal.
   */
  static addToCart(args) {
    return App.page.addItem(args.id, args.quantity);
  }

  /**
   * Describe the irreversible action the visitor must confirm.
   *
   * :return: The action definition.
   */
  static placeOrderAction() {
    return {
      name: "place_order",
      description: "Place a demo order for the whole cart now. Ask first for the visitor's name and whether they pick up or want delivery, plus the address for delivery; ask for a time only if they want one. The site does not check opening hours: compare the time, or now for as soon as possible, against today's date and the opening hours from website_get_store_state, and tell the visitor if the shop is closed. In the turn you call it, call website_get_store_state first and wait for the result: it needs the current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion. Returns the order with its order number. There is no payment.",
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
            enum: ["pickup", "delivery"],
            description: "Pick up at the shop or deliver, as the visitor chose.",
          },
          address: {
            type: "string",
            maxLength: 300,
            description: "The delivery address the visitor gave. Delivery only.",
          },
          orderTime: {
            type: "string",
            maxLength: 20,
            description: "A time today as HH:MM 24-hour, such as 18:30. Leave empty for as soon as possible.",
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

  /**
   * Place the order through the same operation the page form uses.
   *
   * :param args: Arguments already checked and confirmed by the visitor.
   * :return: The order receipt, or {ok: false, reason} when the site refuses.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static placeOrder(args) {
    return App.page.placeOrder(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
