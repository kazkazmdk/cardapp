import Stripe from "stripe";
import express from "express";
import { id, atomic } from "./database.js";

const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, PUBLIC_URL } = process.env;
const origin = URL.canParse(PUBLIC_URL) ? new URL(PUBLIC_URL) : null;
export const billingEnabled = Boolean(
  STRIPE_SECRET_KEY?.trim() &&
  STRIPE_WEBHOOK_SECRET?.trim() &&
  origin &&
  (origin.protocol === "https:" ||
    (origin.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(origin.hostname))),
);
const defaultProvider = billingEnabled
  ? {
      stripe: new Stripe(STRIPE_SECRET_KEY, {
        timeout: 10000,
        maxNetworkRetries: 1,
      }),
      webhookSecret: STRIPE_WEBHOOK_SECRET,
      origin: origin.origin,
    }
  : null;

const subscriptionEvents = new Set([
  "checkout.session.completed",
  "checkout.session.expired",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);
const price = 1900;
const isPro = (s) =>
  s.status === "active" &&
  s.items.data.some(
    ({ price: p, quantity }) =>
      quantity === 1 &&
      p.currency === "eur" &&
      p.unit_amount === price &&
      p.recurring?.interval === "month" &&
      p.recurring.interval_count === 1 &&
      p.tax_behavior === "exclusive",
  );

export function billing({ db, get, run, fail }, provider = defaultProvider) {
  const stripe = provider?.stripe;
  const returnUrl = provider && new URL("/app#settings", provider.origin).href;
  db.exec(`
   CREATE TABLE IF NOT EXISTS billing_accounts(
     shop TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
     customer TEXT UNIQUE NOT NULL, checkout TEXT, pro INTEGER NOT NULL DEFAULT 0,
     subscribed INTEGER NOT NULL DEFAULT 0
   );
   CREATE TABLE IF NOT EXISTS billing_events(
     event TEXT PRIMARY KEY,
     shop TEXT NOT NULL REFERENCES billing_accounts(shop) ON DELETE CASCADE
   );
   CREATE INDEX IF NOT EXISTS billing_events_shop ON billing_events(shop);
 `);
  const account = (shop) =>
    get("SELECT * FROM billing_accounts WHERE shop=?", shop);
  function status({ id, demo }) {
    if (!stripe || demo) return { enabled: false, pro: true, customer: false };
    const row = account(id);
    return { enabled: true, pro: Boolean(row?.pro), customer: Boolean(row) };
  }
  const canJoin = (card) =>
    status({ id: card.shop, demo: card.demo }).pro ||
    get("SELECT id FROM cards WHERE shop=? ORDER BY rowid LIMIT 1", card.shop)
      ?.id === card.id;

  // Serialize payment flows for this merchant on the single SQLite server.
  // HTTP workers never hold a transaction open while waiting on Stripe.
  const pending = new Map();
  async function exclusive(shop, fn) {
    const work = (pending.get(shop) || Promise.resolve())
      .catch(() => {})
      .then(fn);
    pending.set(shop, work);
    try {
      return await work;
    } catch (e) {
      if (e.show) throw e;
      fail(
        502,
        "Le service de facturation est indisponible. Réessayez plus tard.",
      );
    } finally {
      if (pending.get(shop) === work) pending.delete(shop);
    }
  }

  async function reconcile({ customer, shop }, event) {
    // Reload the authoritative Stripe state. Webhook delivery order is not guaranteed.
    let pro = false,
      subscribed = false;
    for await (const sub of stripe.subscriptions.list({
      customer,
      status: "all",
      limit: 100,
    })) {
      // Each shop has its own Stripe customer. Missing or edited metadata
      // must not allow deletion or a duplicate paid subscription.
      if (!["canceled", "incomplete_expired"].includes(sub.status))
        subscribed = true;
      if (
        sub.metadata?.cardapp_shop === shop &&
        sub.metadata?.cardapp_plan === "pro" &&
        isPro(sub)
      )
        pro = true;
    }
    atomic(db, () => {
      run(
        "UPDATE billing_accounts SET pro=?,subscribed=? WHERE shop=?",
        +pro,
        +subscribed,
        shop,
      );
      if (event) {
        run("INSERT INTO billing_events VALUES(?,?)", event.id, shop);
        if (event.type.startsWith("checkout.session.")) {
          run(
            "UPDATE billing_accounts SET checkout=NULL WHERE shop=? AND checkout=?",
            shop,
            event.data.object.id,
          );
        }
      }
    });
    return subscribed;
  }

  function webhook(app) {
    app.post(
      "/api/webhooks/stripe",
      express.raw({ type: "application/json", limit: "512kb" }),
      async (req, res) => {
        if (!stripe) fail(503, "La facturation est désactivée.");
        let event;
        try {
          event = Stripe.webhooks.constructEvent(
            req.body,
            req.get("stripe-signature"),
            provider.webhookSecret,
          );
        } catch {
          fail(400, "Signature Stripe incorrecte.");
        }
        if (subscriptionEvents.has(event.type)) {
          const customer = event.data.object.customer;
          const row = get(
            "SELECT * FROM billing_accounts WHERE customer=?",
            typeof customer === "string" ? customer : customer?.id || null,
          );
          if (row)
            await exclusive(row.shop, async () => {
              if (
                !account(row.shop) ||
                get("SELECT 1 FROM billing_events WHERE event=?", event.id)
              )
                return;
              await reconcile(row, event);
            });
        }
        res.json({ received: true });
      },
    );
  }

  async function checkout({ id: shop, email }) {
    let row = account(shop);
    if (!row) {
      const customer = await stripe.customers.create(
        { email, metadata: { cardapp_shop: shop } },
        { idempotencyKey: "cardapp-customer-" + shop },
      );
      run(
        "INSERT INTO billing_accounts(shop,customer) VALUES(?,?)",
        shop,
        customer.id,
      );
      row = account(shop);
    }
    if (await reconcile(row))
      fail(
        409,
        "Un abonnement existe déjà. Utilisez le portail de facturation.",
      );
    if (row.checkout) {
      const existing = await stripe.checkout.sessions.retrieve(row.checkout);
      if (existing.status === "open") return existing;
    }
    const metadata = { cardapp_plan: "pro", cardapp_shop: shop };
    const session = await stripe.checkout.sessions.create(
      {
        mode: "subscription",
        customer: row.customer,
        payment_method_types: ["card"],
        automatic_tax: { enabled: true },
        billing_address_collection: "required",
        customer_update: { address: "auto", name: "auto" },
        tax_id_collection: { enabled: true },
        locale: "fr",
        client_reference_id: shop,
        metadata,
        subscription_data: { metadata },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: price,
              tax_behavior: "exclusive",
              recurring: { interval: "month" },
              product_data: { name: "CardApp Pro" },
            },
          },
        ],
        success_url: returnUrl,
        cancel_url: returnUrl,
      },
      { idempotencyKey: "cardapp-checkout-" + id() },
    );
    run(
      "UPDATE billing_accounts SET checkout=? WHERE shop=?",
      session.id,
      shop,
    );
    return session;
  }
  async function portal(shop) {
    const row = account(shop.id);
    if (!row) fail(409, "Aucun compte de facturation disponible.");
    return stripe.billingPortal.sessions.create({
      customer: row.customer,
      return_url: returnUrl,
      locale: "fr",
    });
  }
  function routes(app, limit) {
    for (const action of [checkout, portal]) {
      app.post("/api/" + action.name, limit, async (req, res) => {
        if (req.shop.demo)
          fail(403, "Le paiement est désactivé dans la démonstration.");
        if (!stripe)
          fail(
            409,
            "Toutes les fonctionnalités sont accessibles gratuitement.",
          );
        const result = await exclusive(req.shop.id, () => {
          if (
            !get(
              "SELECT 1 FROM sessions WHERE token=? AND expires>?",
              req.token,
              Date.now(),
            )
          )
            fail(401, "Session expirée.");
          return action(req.shop);
        });
        if (!result.url) fail(502, "Lien de facturation indisponible.");
        res.json({ url: result.url });
      });
    }
  }
  async function removeShop(shop, remove) {
    return exclusive(shop, async () => {
      const row = account(shop);
      if (row) {
        if (!stripe && (row.subscribed || row.checkout))
          fail(
            409,
            "Rétablissez la facturation pour vérifier vos paiements avant suppression.",
          );
        if (stripe) {
          if (row.checkout) {
            const session = await stripe.checkout.sessions.retrieve(
              row.checkout,
            );
            if (session.status === "open")
              await stripe.checkout.sessions.expire(row.checkout);
          }
          if (await reconcile(row))
            fail(
              409,
              "Résiliez votre abonnement dans le portail de facturation et attendez sa fin avant de supprimer ce compte.",
            );
        }
      }
      remove();
    });
  }
  return { status, canJoin, webhook, routes, removeShop };
}
