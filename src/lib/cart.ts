// Cart logic (A3). Each logged-in customer has one cart; the stock is checked on every change.
import { prisma } from "@/lib/db";
import { checkQuantity, computeTotals } from "@/lib/commerce";

export const MAX_LINE_QUANTITY = 20;

export async function getCart(userId: number) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } } },
      },
    },
  });
  const items = (cart?.items ?? []).map((i) => ({
    productId: i.productId,
    quantity: i.quantity,
    name: i.product.name,
    slug: i.product.slug,
    priceBani: i.product.priceBani,
    stock: i.product.stock,
    image: i.product.images[0]?.url ?? null,
  }));
  return { items, ...computeTotals(items, 0) };
}

export type SetQuantityResult = { ok: true } | { ok: false; status: 404 | 409; error: string };

// Sets the quantity of one product in the cart. Quantity 0 removes it.
export async function setCartQuantity(userId: number, productId: number, quantity: number): Promise<SetQuantityResult> {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { stock: true } });
  if (!product) return { ok: false, status: 404, error: "Product not found" };
  const fits = checkQuantity(quantity, product.stock);
  if (!fits.ok) return { ok: false, status: 409, error: fits.error };

  const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } });
  if (quantity === 0) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  } else {
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity },
      create: { cartId: cart.id, productId, quantity },
    });
  }
  return { ok: true };
}
