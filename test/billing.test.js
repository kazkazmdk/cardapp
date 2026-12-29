import { test } from "node:test";
import { strict as assert } from "node:assert";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { createApp } from "../server/app.js";

const shop = {
  name: "Café",
  email: "billing@example.org",
  owner: "Léa",
  password: randomUUID(),
};
const card = {
  title: "Café",
  reward: "Thé",
  kind: "stamp",
  goal: 5,
  color: "#224466",
  active: true,
  logo: "",
  symbol: "coffee",
};
const campaign = { title: "Promo", message: "Un thé", days: 7 };
const origin = "https://cardapp.example.org";
const webhookSecret = randomUUID();

// Local fixtures for outgoing SDK calls only. Signature checks use Stripe's real SDK.
function stub() {
  const state = { records: [], requests: [], reads: 0, status: "open" };
  const checkoutUrl = "https://checkout.example.org/1";
  const session = () => ({
    id: "checkout-session",
    url: checkoutUrl,
    status: state.status,
  });
  const stripe = {
    customers: { create: async () => ({ id: "customer" }) },
    subscriptions: {
      list({ customer }) {
        assert.equal(customer, "customer");
        state.reads++;
        if (state.outage) throw new Error("test outage");
        return state.records;
      },
    },
    checkout: {
      sessions: {
        create: async (options) => {
          state.requests.push(options);
          return session();
        },
        retrieve: async () => session(),
        expire: async () => {
          state.status = "expired";
        },
      },
    },
    billingPortal: {
      sessions: {
        create: async (options) => {
          state.portal = options;
          return { url: "https://portal.example.org" };
        },
      },
    },
  };
  return { provider: { stripe, webhookSecret, origin }, state };
}
async function setup(t, provider) {
  const app = createApp(":memory:", false, provider);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    app.locals.db.close();
  });
  const url = "http://127.0.0.1:" + server.address().port + "/api/";
  const browser = () => {
    let cookie = "";
    return async (
      path,
      body,
      expected = 200,
      method = body ? "POST" : "GET",
    ) => {
      const res = await fetch(url + path, {
        method,
        headers: {
          "content-type": "application/json",
          "x-cardapp": "1",
          cookie,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      assert.equal(res.status, expected, path);
      const next = res.headers.get("set-cookie");
      if (next) cookie = next.split(";")[0];
      return res.json();
    };
  };
  async function send(id, opts = {}) {
    const payload = JSON.stringify({
      id,
      object: "event",
      type: opts.type || "customer.subscription.updated",
      data: {
        object: {
          customer: opts.customer || "customer",
          id: "checkout-session",
        },
      },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: opts.invalid ? randomUUID() : webhookSecret,
    });
    const res = await fetch(url + "webhooks/stripe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": signature,
      },
      body: payload,
    });
    assert.equal(res.status, opts.status || 200);
  }
  return { browser, send };
}
test("Sans prestataire, aucun paiement ni restriction de fonctionnalités", async (t) => {
  const { browser, send } = await setup(t, null);
  const client = browser();
  await client("register", shop);
  assert.deepEqual((await client("dashboard")).billing, {
    enabled: false,
    pro: true,
    customer: false,
  });
  await client("checkout", {}, 409);
  await client("portal", {}, 409);
  await client("cards", card);
  const second = await client("cards", card);
  await client("campaigns", { ...campaign, card: second.id, inactive: 12 });
  await send("deactivated", { status: 503 });
});
test("Démo sans paiement, Découverte limitée à une carte et aux campagnes générales", async (t) => {
  const { provider, state } = stub();
  const { browser } = await setup(t, provider);
  const demo = browser(),
    client = browser();
  await client("checkout", {}, 401);
  await demo("demo", {});
  await demo("cards", card);
  await demo("checkout", {}, 403);
  await demo("portal", {}, 403);
  assert.deepEqual((await demo("dashboard")).billing, {
    enabled: false,
    pro: true,
    customer: false,
  });
  await client("register", shop);
  assert.deepEqual((await client("dashboard")).billing, {
    enabled: true,
    pro: false,
    customer: false,
  });
  const first = await client("cards", card);
  await client("cards", card, 402);
  await client("campaigns", { ...campaign, card: first.id });
  await client("campaigns", { ...campaign, card: first.id, inactive: 1 }, 402);
  await client("portal", {}, 409);
  const urls = await Promise.all([
    client("checkout", {}),
    client("checkout", { customer: "another" }),
  ]);
  assert.equal(state.requests.length, 1);
  assert.equal(urls[0].url, urls[1].url);
  const [request] = state.requests;
  assert.equal(request.success_url, origin + "/app#settings");
  assert.equal(request.cancel_url, request.success_url);
  assert.equal(request.customer, "customer");
  assert.equal(request.mode, "subscription");
  assert(request.automatic_tax.enabled);
  const item = request.line_items[0];
  assert.equal(item.quantity, 1);
  assert.equal(item.price_data.currency, "eur");
  assert.equal(item.price_data.unit_amount, 1900);
  assert.equal(item.price_data.tax_behavior, "exclusive");
  assert.equal(item.price_data.recurring.interval, "month");
  assert.deepEqual((await client("dashboard")).billing, {
    enabled: true,
    pro: false,
    customer: true,
  });
  await client("portal", { customer: "another" });
  assert.equal(state.portal.customer, "customer");
  assert.equal(state.portal.return_url, origin + "/app#settings");
  await client("shop", { password: shop.password }, 200, "DELETE");
  assert.equal(state.status, "expired");
});
test("Webhook signé, réconciliation, reprise après coupure et protection contre doublons", async (t) => {
  const { provider, state } = stub();
  const { browser, send } = await setup(t, provider);
  const client = browser();
  await client("register", shop);
  const first = await client("cards", card);
  await client("checkout", {});
  const [checkout] = state.requests;
  const subscription = {
    metadata: checkout.subscription_data.metadata,
    status: "active",
    items: {
      data: [
        {
          quantity: 1,
          price: {
            currency: "eur",
            unit_amount: 1900,
            recurring: { interval: "month", interval_count: 1 },
            tax_behavior: "exclusive",
          },
        },
      ],
    },
  };
  state.records.push(subscription);
  state.status = "complete";
  await send("evt-1", { invalid: true, status: 400 });
  await send("other-customer", { customer: "someone-else" });
  assert.equal((await client("dashboard")).billing.pro, false);
  state.outage = true;
  await send("evt-1", { status: 502 });
  state.outage = false;
  const reads = state.reads;
  await Promise.all([send("evt-1"), send("evt-1")]);
  assert.equal(state.reads, reads + 1);
  assert.equal((await client("dashboard")).billing.pro, true);
  const second = await client("cards", card);
  await client("campaigns", { ...campaign, card: first.id, inactive: 15 });
  await client("checkout", {}, 409);
  await client("shop", { password: shop.password }, 409, "DELETE");
  await client("join/" + second.id);
  subscription.status = "canceled";
  await send("evt-2", { type: "customer.subscription.deleted" });
  await send("late-event", { type: "customer.subscription.created" });
  assert.equal((await client("dashboard")).billing.pro, false);
  await client("join/" + second.id, null, 410);
  await client("join/" + first.id);
  await client("shop", { password: shop.password }, 200, "DELETE");
});
