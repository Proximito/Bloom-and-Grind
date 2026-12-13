// Stripe test mode (A6), called over the REST API with fetch, so no extra package is needed.
// Use only test keys (sk_test_…). The card numbers come from Stripe's test-card list.
const STRIPE_API = "https://api.stripe.com/v1";

// True only for a real test key. The placeholder from .env.example does not count.
export function stripeConfigured(): boolean {
  return /^sk_test_[A-Za-z0-9]{8,}$/.test(process.env.STRIPE_SECRET_KEY ?? "");
}

type CheckoutOrder = {
  id: number;
  orderNumber: string;
  deliveryName: string;
  deliveryBani: number;
  items: { productName: string; unitPriceBani: number; quantity: number }[];
};

// Creates a hosted Checkout page for an order. The customer pays on Stripe's page, not on ours.
export async function createCheckoutSession(order: CheckoutOrder, appUrl: string): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("client_reference_id", order.orderNumber);
  form.set("metadata[orderNumber]", order.orderNumber);
  form.set("success_url", `${appUrl}/checkout/success?order=${order.orderNumber}`);
  form.set("cancel_url", `${appUrl}/cart`);

  const lines = [
    ...order.items.map((i) => ({ name: i.productName, amount: i.unitPriceBani, quantity: i.quantity })),
    { name: `Delivery: ${order.deliveryName}`, amount: order.deliveryBani, quantity: 1 },
  ];
  lines.forEach((line, index) => {
    form.set(`line_items[${index}][quantity]`, String(line.quantity));
    form.set(`line_items[${index}][price_data][currency]`, "ron");
    form.set(`line_items[${index}][price_data][unit_amount]`, String(line.amount));
    form.set(`line_items[${index}][price_data][product_data][name]`, line.name);
  });

  const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });
  if (!res.ok) throw new Error(`Stripe responded with ${res.status}`);
  const session = (await res.json()) as { id: string; url: string };
  return { id: session.id, url: session.url };
}

// A7: when the last unit was sold to someone else first, the payment for the cancelled order is refunded.
export async function refundPayment(paymentIntentId: string): Promise<void> {
  const res = await fetch(`${STRIPE_API}/refunds`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ payment_intent: paymentIntentId, reason: "requested_by_customer" }).toString(),
  });
  if (!res.ok) throw new Error(`Refund failed with ${res.status}`);
}
