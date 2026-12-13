// "Customers also bought" (B2). Uses the order history, and fills gaps with products from the same category.
import { prisma } from "@/lib/db";
import { rankProductIds } from "@/lib/commerce";

export async function relatedProducts(productId: number, limit = 4) {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { categoryId: true } });
  if (!product) return [];

  const coPurchases = await prisma.orderItem.findMany({
    where: { order: { items: { some: { productId } } } },
    select: { productId: true },
    take: 2000,
  });
  const ids = rankProductIds(
    coPurchases.map((i) => i.productId),
    productId,
    limit,
  );

  if (ids.length < limit) {
    const sameCategory = await prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { notIn: [productId, ...ids] } },
      orderBy: { createdAt: "desc" },
      take: limit - ids.length,
      select: { id: true },
    });
    ids.push(...sameCategory.map((p) => p.id));
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  return products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
