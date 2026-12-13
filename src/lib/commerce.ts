// Pure order, stock and payment helpers. No database or network code here, so the tests can use them directly.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type OrderStatusValue = "NEW" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

// A9: the only order status changes an admin can make.
const TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  NEW: ["CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransition(from: OrderStatusValue, to: OrderStatusValue): boolean {
  return TRANSITIONS[from].includes(to);
}

// A7: stock is taken when payment is confirmed, so only a paid order holds stock that must be given back.
export function shouldRestoreStock(from: OrderStatusValue): boolean {
  return from === "PAID";
}

// A6 + A7: what a payment event does to an order. Only an unpaid order can be paid or expire.
// A paid order whose stock has run out is refunded instead of being shipped.
export function paymentResult(input: {
  status: OrderStatusValue;
  event: "paid" | "expired";
  stockOk: boolean;
}): "paid" | "refund" | "cancelled" | "ignored" {
  if (input.status !== "NEW") return "ignored";
  if (input.event === "expired") return "cancelled";
  return input.stockOk ? "paid" : "refund";
}

// A3: a quantity must be at least 1 for an order and must not be above the stock left.
export function checkQuantity(quantity: number, stock: number): { ok: true } | { ok: false; error: string } {
  if (quantity > stock) return { ok: false, error: stock > 0 ? `Only ${stock} left` : "Out of stock" };
  return { ok: true };
}

// A7: returns the name of the first product that does not have enough stock, or null when every line fits.
export function findStockShortage(
  lines: { productName: string; productId: number; quantity: number }[],
  stockByProduct: Map<number, number>,
): string | null {
  for (const line of lines) {
    if ((stockByProduct.get(line.productId) ?? 0) < line.quantity) return line.productName;
  }
  return null;
}

// Money is in bani. The total is the items plus the delivery fee.
export function computeTotals(items: { priceBani: number; quantity: number }[], deliveryBani: number) {
  const subtotalBani = items.reduce((sum, i) => sum + i.priceBani * i.quantity, 0);
  return { subtotalBani, deliveryBani, totalBani: subtotalBani + deliveryBani };
}

// Readable order number such as BG-M2K9F1A3C7D2E1.
export function newOrderNumber(): string {
  return `BG-${Date.now().toString(36).toUpperCase()}${randomBytes(3).toString("hex").toUpperCase()}`;
}

// B2: "customers also bought". Counts how often each other product appears in the same orders.
export function rankProductIds(productIds: number[], exclude: number, limit: number): number[] {
  const counts = new Map<number, number>();
  for (const id of productIds) {
    if (id === exclude) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, limit)
    .map(([id]) => id);
}

// A6: checks the Stripe-Signature header on webhooks (HMAC-SHA256 over "timestamp.body").
// Rejects requests older than the tolerance, which blocks replayed events.
export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
): boolean {
  if (!header) return false;
  let timestamp: string | undefined;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [key, value] = part.trim().split("=");
    if (key === "t") timestamp = value;
    if (key === "v1" && value) signatures.push(value);
  }
  if (!timestamp || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const expectedBuffer = Buffer.from(expected);
  return signatures.some((sig) => {
    const sigBuffer = Buffer.from(sig);
    return sigBuffer.length === expectedBuffer.length && timingSafeEqual(sigBuffer, expectedBuffer);
  });
}
