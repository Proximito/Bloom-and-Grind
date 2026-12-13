import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  canTransition,
  checkQuantity,
  computeTotals,
  findStockShortage,
  newOrderNumber,
  paymentResult,
  rankProductIds,
  shouldRestoreStock,
  verifyStripeSignature,
} from "@/lib/commerce";
import { addressSchema, cartItemSchema, catalogQuerySchema } from "@/lib/validation";

describe("order status changes (A9)", () => {
  it("lets an admin ship a paid order and deliver it", () => {
    expect(canTransition("PAID", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });

  it("blocks skipping steps and changing a finished order", () => {
    expect(canTransition("NEW", "SHIPPED")).toBe(false);
    expect(canTransition("DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransition("CANCELLED", "PAID")).toBe(false);
  });
});

describe("order totals (A5)", () => {
  it("adds the delivery fee to the items", () => {
    const totals = computeTotals(
      [
        { priceBani: 6800, quantity: 2 },
        { priceBani: 4000, quantity: 1 },
      ],
      1200,
    );
    expect(totals).toEqual({ subtotalBani: 17600, deliveryBani: 1200, totalBani: 18800 });
  });

  it("gives every order its own readable number", () => {
    const a = newOrderNumber();
    expect(a).toMatch(/^BG-[A-Z0-9]+$/);
    expect(newOrderNumber()).not.toBe(a);
  });
});

describe("customers also bought (B2)", () => {
  it("ranks by how often products were bought together, without the product itself", () => {
    expect(rankProductIds([3, 5, 5, 7, 5, 3, 9, 9], 9, 2)).toEqual([5, 3]);
  });
});

describe("Stripe webhook signature (A6)", () => {
  const secret = "whsec_test_secret";
  const body = '{"id":"evt_1"}';
  const now = 1_800_000_000;
  const sign = (timestamp: number, payload: string, key = secret) =>
    `t=${timestamp},v1=${createHmac("sha256", key).update(`${timestamp}.${payload}`).digest("hex")}`;

  it("accepts a correctly signed, recent event", () => {
    expect(verifyStripeSignature(body, sign(now, body), secret, now)).toBe(true);
  });

  it("rejects a wrong secret, a changed body, a missing header and an old timestamp", () => {
    expect(verifyStripeSignature(body, sign(now, body, "other"), secret, now)).toBe(false);
    expect(verifyStripeSignature('{"id":"evt_2"}', sign(now, body), secret, now)).toBe(false);
    expect(verifyStripeSignature(body, null, secret, now)).toBe(false);
    expect(verifyStripeSignature(body, sign(now - 3600, body), secret, now)).toBe(false);
  });
});

describe("payment confirmation (A6, A7)", () => {
  it("marks an unpaid order paid when the stock is there", () => {
    expect(paymentResult({ status: "NEW", event: "paid", stockOk: true })).toBe("paid");
  });

  it("refunds instead of shipping when the last unit went to another customer", () => {
    expect(paymentResult({ status: "NEW", event: "paid", stockOk: false })).toBe("refund");
  });

  it("ignores a repeated or late confirmation for an order that is no longer unpaid", () => {
    expect(paymentResult({ status: "PAID", event: "paid", stockOk: true })).toBe("ignored");
    expect(paymentResult({ status: "PAID", event: "expired", stockOk: true })).toBe("ignored");
  });

  it("cancels an unpaid order when its checkout session expires", () => {
    expect(paymentResult({ status: "NEW", event: "expired", stockOk: true })).toBe("cancelled");
  });
});

describe("stock rules (A3, A7)", () => {
  it("rejects a quantity above the stock left, with the number left", () => {
    expect(checkQuantity(3, 2)).toEqual({ ok: false, error: "Only 2 left" });
    expect(checkQuantity(1, 0)).toEqual({ ok: false, error: "Out of stock" });
    expect(checkQuantity(2, 2)).toEqual({ ok: true });
  });

  it("finds the first product that cannot be paid for because the stock ran out", () => {
    const stock = new Map([
      [1, 5],
      [2, 1],
    ]);
    expect(findStockShortage([{ productId: 1, productName: "Kenya", quantity: 2 }, { productId: 2, productName: "Brazil", quantity: 2 }], stock)).toBe("Brazil");
    expect(findStockShortage([{ productId: 1, productName: "Kenya", quantity: 2 }], stock)).toBeNull();
  });

  it("gives stock back only when a paid order is cancelled", () => {
    expect(shouldRestoreStock("PAID")).toBe(true);
    expect(shouldRestoreStock("NEW")).toBe(false);
    expect(shouldRestoreStock("SHIPPED")).toBe(false);
  });
});

describe("validation of the new inputs (A3, A4, B1)", () => {
  it("keeps the cart quantity between 0 and 20", () => {
    expect(cartItemSchema.safeParse({ productId: 1, quantity: 20 }).success).toBe(true);
    expect(cartItemSchema.safeParse({ productId: 1, quantity: 21 }).success).toBe(false);
  });

  it("rejects an address with a bad phone number", () => {
    const valid = { fullName: "Ana Pop", street: "Str. Lalelelor 4", city: "Cluj", postalCode: "400001", phone: "+40 712 345 678" };
    expect(addressSchema.safeParse(valid).success).toBe(true);
    expect(addressSchema.safeParse({ ...valid, phone: "call me" }).success).toBe(false);
  });

  it("ignores unknown brew methods and sort values instead of failing", () => {
    const query = catalogQuerySchema.parse({ brew: "tea", sort: "random", minPrice: "20", inStock: "1" });
    expect(query.brew).toBeUndefined();
    expect(query.sort).toBe("newest");
    expect(query.minPrice).toBe(20);
    expect(query.inStock).toBe("1");
  });
});
