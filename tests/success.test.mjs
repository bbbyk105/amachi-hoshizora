import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Stripe from "stripe";

process.env.STRIPE_SECRET_KEY = "sk_test_dummy";

const SESSIONS = {
  cs_paid: { status: "complete", payment_status: "paid" },
  cs_pending: { status: "complete", payment_status: "unpaid" },
  cs_open: { status: "open", payment_status: "unpaid" },
};

// 接続せずに、セッション ID ごとに決めた状態を返す
const sessions = Object.getPrototypeOf(new Stripe("sk_test_dummy").checkout.sessions);

beforeEach(() => {
  mock.method(console, "error", () => {});
  mock.method(sessions, "retrieve", async (id) => {
    if (!SESSIONS[id]) throw new Error("No such checkout session");
    return { id, ...SESSIONS[id] };
  });
});

afterEach(() => mock.restoreAll());

function find(node, name) {
  if (Array.isArray(node)) return node.map((n) => find(n, name)).find(Boolean);
  if (!isValidElement(node)) return undefined;
  return node.type?.name === name ? node : find(node.props.children, name);
}

async function openSuccess(session_id) {
  const { default: SuccessPage } = await import("@/app/success/page");
  const page = await SuccessPage({ searchParams: Promise.resolve({ session_id }) });
  return { html: renderToStaticMarkup(page), clearCart: find(page, "ClearCart") };
}

test("支払い済みなら、完了と伝えてカートを空にする", async () => {
  const { html, clearCart } = await openSuccess("cs_paid");
  assert.match(html, /Your payment was successful/);
  assert.equal(clearCart?.props.sessionId, "cs_paid");
});

test("入金待ちなら、支払い完了とは伝えず、カートも空にしない", async () => {
  const { html, clearCart } = await openSuccess("cs_pending");
  assert.doesNotMatch(html, /payment was successful/);
  assert.match(html, /payment is being processed/i);
  assert.equal(clearCart, undefined);
});

for (const [name, id] of [
  ["支払いが終わっていない", "cs_open"],
  ["Stripe から取得できない", "cs_missing"],
  ["セッション ID が無い", undefined],
  ["セッション ID が 2 つある", ["cs_paid", "cs_paid"]],
]) {
  test(`${name}ときは、もう一度払わないことと問い合わせ先を案内する`, async () => {
    const { html, clearCart } = await openSuccess(id);
    assert.doesNotMatch(html, /payment was successful/);
    assert.match(html, /do not pay again/i);
    assert.match(html, /href="\/legal"/);
    assert.equal(clearCart, undefined);
  });
}
