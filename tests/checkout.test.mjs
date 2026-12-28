import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import Stripe from "stripe";

process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
process.env.NEXT_PUBLIC_BASE_URL = "https://shop.example.com";

// どの Stripe クライアントからも、接続せずにこの代わりを呼ぶ
const sessions = Object.getPrototypeOf(new Stripe("sk_test_dummy").checkout.sessions);

beforeEach(() => mock.method(console, "error", () => {}));

test("決済完了ページで支払いを確認できるよう、セッション ID を付けて戻す", async () => {
  const create = mock.method(sessions, "create", async () => ({ url: "x" }));
  const { POST } = await import("@/app/api/checkout/route");
  await POST(
    new Request("http://localhost/api/checkout", {
      method: "POST",
      body: JSON.stringify({ items: [{ id: 1, quantity: 1 }] }),
    }),
  );
  assert.equal(
    create.mock.calls[0].arguments[0].success_url,
    "https://shop.example.com/success?session_id={CHECKOUT_SESSION_ID}",
  );
});

test("支払い済み・入金待ち・確認できないを分ける", async () => {
  const { getCheckoutState } = await import("@/lib/checkout");
  const retrieve = mock.method(sessions, "retrieve", async (id) => {
    if (id === "missing") throw new Error("No such checkout session");
    const [status, payment_status] = id.split("/");
    return { id, status, payment_status };
  });

  assert.equal(await getCheckoutState("complete/paid"), "paid");
  assert.equal(await getCheckoutState("complete/unpaid"), "pending");
  assert.equal(await getCheckoutState("open/unpaid"), "unconfirmed");
  assert.equal(await getCheckoutState("missing"), "unconfirmed");

  const calls = retrieve.mock.callCount();
  assert.equal(await getCheckoutState(undefined), "unconfirmed");
  assert.equal(retrieve.mock.callCount(), calls);
});
