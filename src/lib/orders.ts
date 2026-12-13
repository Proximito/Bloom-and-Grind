// Order logic (A5, A7, A8, A9). Stock is taken when payment is confirmed (A7) and given back when a paid order is cancelled.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  canTransition,
  checkQuantity,
  computeTotals,
  newOrderNumber,
  shouldRestoreStock,
  type OrderStatusValue,
} from "@/lib/commerce";

export class OrderError extends Error {}

// A5: turns the cart into an unpaid order. Stock is not taken yet; that happens when the payment is confirmed.
export async function createOrderFromCart(userId: number, addressId: number, deliveryMethodId: number) {
  return prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw new OrderError("Choose a delivery address");

    const delivery = await tx.deliveryMethod.findUnique({ where: { id: deliveryMethodId } });
    if (!delivery) throw new OrderError("Choose a delivery method");

    const cart = await tx.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!cart || cart.items.length === 0) throw new OrderError("Your cart is empty");

    for (const item of cart.items) {
      const fits = checkQuantity(item.quantity, item.product.stock);
      if (!fits.ok) throw new OrderError(`${item.product.name}: ${fits.error}`);
    }

    const totals = computeTotals(
      cart.items.map((i) => ({ priceBani: i.product.priceBani, quantity: i.quantity })),
      delivery.priceBani,
    );

    const order = await tx.order.create({
      data: {
        orderNumber: newOrderNumber(),
        userId,
        deliveryMethodId,
        shipName: address.fullName,
        shipAddress: `${address.street}, ${address.postalCode} ${address.city}`,
        ...totals,
        items: {
          create: cart.items.map((i) => ({
            productId: i.productId,
            productName: i.product.name,
            unitPriceBani: i.product.priceBani,
            quantity: i.quantity,
          })),
        },
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  });
}

// Adds stock back for every line of a paid order that is now cancelled.
async function releaseStock(tx: Prisma.TransactionClient, orderId: number) {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const item of items) {
    await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
  }
}

// A8/A9: admin status change. Only the transitions in canTransition are allowed.
export async function setOrderStatus(orderId: number, next: OrderStatusValue): Promise<{ ok: boolean; error?: string }> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) return { ok: false, error: "Order not found" };
    if (!canTransition(order.status, next)) {
      return { ok: false, error: `Cannot change an order from ${order.status} to ${next}` };
    }
    const changed = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: next } });
    if (changed.count === 0) return { ok: false, error: "The order changed. Reload and try again." };
    if (next === "CANCELLED" && shouldRestoreStock(order.status)) await releaseStock(tx, orderId);
    return { ok: true };
  });
}

// A6 + A7: applies a Stripe event. A repeated event id is ignored, so a retried webhook does nothing twice.
export type PaymentOutcome = "paid" | "refund" | "cancelled" | "ignored" | "duplicate" | "unknown-order";

export async function applyPaymentEvent(input: {
  eventId: string;
  type: string;
  orderNumber: string;
  outcome: "paid" | "expired";
}): Promise<PaymentOutcome> {
  const order = await prisma.order.findUnique({ where: { orderNumber: input.orderNumber }, select: { id: true } });
  if (!order) return "unknown-order";

  return prisma.$transaction(async (tx) => {
    const seen = await tx.paymentEvent.findUnique({ where: { id: input.eventId } });
    if (seen) return "duplicate";
    await tx.paymentEvent.create({ data: { id: input.eventId, orderId: order.id, type: input.type } });

    if (input.outcome === "expired") {
      // An unpaid order never held stock, so cancelling it needs no stock change.
      const cancelled = await tx.order.updateMany({ where: { id: order.id, status: "NEW" }, data: { status: "CANCELLED" } });
      return cancelled.count ? "cancelled" : "ignored";
    }

    const current = await tx.order.findUnique({ where: { id: order.id }, include: { items: true } });
    if (!current || current.status !== "NEW") return "ignored";

    // A7: take the stock now. If another customer bought the last unit first, give back what was taken
    // and cancel this order, so the caller can refund the payment.
    const taken: { productId: number; quantity: number }[] = [];
    for (const item of current.items) {
      const reserved = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (reserved.count === 0) {
        for (const t of taken) {
          await tx.product.update({ where: { id: t.productId }, data: { stock: { increment: t.quantity } } });
        }
        await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
        return "refund";
      }
      taken.push({ productId: item.productId, quantity: item.quantity });
    }

    await tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date() } });
    return "paid";
  });
}
