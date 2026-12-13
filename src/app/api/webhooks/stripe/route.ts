// POST /api/webhooks/stripe — Stripe calls this after a payment (A6). It is not protected by login;
// the request is trusted only when its signature matches STRIPE_WEBHOOK_SECRET.
import { NextResponse } from "next/server";
import { verifyStripeSignature } from "@/lib/commerce";
import { applyPaymentEvent } from "@/lib/orders";
import { sendOrderConfirmation } from "@/lib/email";
import { refundPayment } from "@/lib/stripe";

type StripeEvent = {
  id: string;
  type: string;
  data: {
    object: {
      client_reference_id?: string;
      payment_status?: string;
      payment_intent?: string | null;
      metadata?: { orderNumber?: string };
    };
  };
};

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });

  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const event = JSON.parse(payload) as StripeEvent;
  const object = event.data.object;
  const orderNumber = object.client_reference_id ?? object.metadata?.orderNumber;
  if (!orderNumber) return NextResponse.json({ received: true });

  if (event.type === "checkout.session.completed" && object.payment_status === "paid") {
    const outcome = await applyPaymentEvent({ eventId: event.id, type: event.type, orderNumber, outcome: "paid" });
    if (outcome === "paid") {
      // B6: the email is sent after the order is marked paid. A mail failure must not fail the webhook.
      sendOrderConfirmation(orderNumber).catch((err) => console.error("Order email failed", err));
    }
    if (outcome === "refund" && object.payment_intent) {
      // A7: the order was cancelled because the stock ran out, so return the money.
      await refundPayment(object.payment_intent).catch((err) => console.error("Refund failed", err));
    }
    return NextResponse.json({ received: true, outcome });
  }

  if (event.type === "checkout.session.expired") {
    const outcome = await applyPaymentEvent({ eventId: event.id, type: event.type, orderNumber, outcome: "expired" });
    return NextResponse.json({ received: true, outcome });
  }

  return NextResponse.json({ received: true });
}
