import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";

function useStorage(overrides = {}) {
  const saved = new Map();
  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    ...overrides,
  };
}

// 別々に読み込み直して、ページを開き直したときと同じにする
let opened = 0;
const openPage = () => import(`../lib/clearedCheckouts.ts?open=${opened++}`);

afterEach(() => {
  delete globalThis.localStorage;
});

test("同じ決済では、ページを開き直しても 1 回だけ空にする", async () => {
  useStorage();
  const clearCart = mock.fn();
  (await openPage()).clearCartOnce("cs_a", clearCart);
  (await openPage()).clearCartOnce("cs_a", clearCart);
  assert.equal(clearCart.mock.callCount(), 1);

  (await openPage()).clearCartOnce("cs_b", clearCart);
  assert.equal(clearCart.mock.callCount(), 2);
});

test("保存領域が使えなくても、開いている間は 1 回だけ空にする", async () => {
  const fail = () => {
    throw new Error("storage is not available");
  };
  useStorage({ getItem: fail, setItem: fail });
  const clearCart = mock.fn();
  const { clearCartOnce } = await openPage();
  clearCartOnce("cs_a", clearCart);
  clearCartOnce("cs_a", clearCart);
  assert.equal(clearCart.mock.callCount(), 1);
});

test("保存した内容が壊れていても空にできる", async () => {
  useStorage({ getItem: () => "{" });
  const clearCart = mock.fn();
  (await openPage()).clearCartOnce("cs_a", clearCart);
  assert.equal(clearCart.mock.callCount(), 1);
});
