"use client";

import { useEffect } from "react";
import { clearCartOnce } from "@/lib/clearedCheckouts";
import { useCart } from "@/store/cart";

/** 保存したカートの復元が済んでから、同じ決済では一度だけカートを空にする（表示は何もしない） */
export function ClearCart({ sessionId }: { sessionId: string }) {
  const { clearCart, hydrated } = useCart();

  useEffect(() => {
    if (hydrated) clearCartOnce(sessionId, clearCart);
  }, [sessionId, clearCart, hydrated]);

  return null;
}
