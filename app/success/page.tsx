import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ClearCart } from "@/components/ClearCart";
import { getCheckoutState } from "@/lib/checkout";

const MESSAGES = {
  paid: {
    title: "Thank you for your purchase",
    body: "Your payment was successful. A confirmation email has been sent to you from Stripe.",
  },
  pending: {
    title: "We received your order",
    body: "Your payment is being processed. You do not need to pay again.",
  },
  unconfirmed: {
    title: "We could not confirm your payment",
    body: "Your payment may already have gone through, so please do not pay again. Contact us and we will check it for you.",
  },
};

interface SuccessPageProps {
  searchParams: Promise<{ session_id?: string | string[] }>;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const { session_id } = await searchParams;
  const sessionId = typeof session_id === "string" ? session_id : undefined;
  const state = await getCheckoutState(sessionId);
  const { title, body } = MESSAGES[state];

  return (
    <div className="container-narrow flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      {state === "paid" && sessionId && <ClearCart sessionId={sessionId} />}
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
      <p className="mt-3 text-muted-foreground">{body}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
        {state === "unconfirmed" && (
          <Button asChild>
            <Link href="/legal">Contact details</Link>
          </Button>
        )}
        <Button asChild variant={state === "unconfirmed" ? "outline" : "default"}>
          <Link href="/">Back to products</Link>
        </Button>
      </div>
    </div>
  );
}
