import Stripe from "stripe";

/** paid: 支払い済み / pending: 注文は済み、入金待ち / unconfirmed: 支払いを確認できない */
export type CheckoutState = "paid" | "pending" | "unconfirmed";

/** 決済完了ページ用に、Stripe に問い合わせて支払いの状態を確認する */
export async function getCheckoutState(
  sessionId: string | undefined,
): Promise<CheckoutState> {
  if (!sessionId) return "unconfirmed";
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {});
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid") return "paid";
    return session.status === "complete" ? "pending" : "unconfirmed";
  } catch (error) {
    console.error("Checkout session retrieval error:", error);
    return "unconfirmed";
  }
}
