// Catalog queries (A1, A2, B1). Used by both the pages and the /api/products routes.
import { prisma } from "@/lib/db";
import { PAGE_SIZE, type CatalogQuery } from "@/lib/validation";
import type { Prisma } from "@prisma/client";

export async function listProducts({
  page,
  q,
  category,
  minPrice,
  maxPrice,
  brew,
  inStock,
  sort = "newest",
}: Omit<CatalogQuery, "sort"> & { sort?: CatalogQuery["sort"] }) {
  const where: Prisma.ProductWhereInput = {};
  if (q) where.name = { contains: q, mode: "insensitive" }; // A2: case-insensitive name search
  if (category) where.category = { slug: category };
  // B1: price filters are typed in lei, the database stores bani.
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.priceBani = {
      ...(minPrice !== undefined && { gte: minPrice * 100 }),
      ...(maxPrice !== undefined && { lte: maxPrice * 100 }),
    };
  }
  if (brew) where.brewMethods = { has: brew };
  if (inStock) where.stock = { gt: 0 };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price-asc" ? { priceBani: "asc" } : sort === "price-desc" ? { priceBani: "desc" } : { createdAt: "desc" };

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { images: { orderBy: { position: "asc" }, take: 1 }, category: true },
    }),
  ]);

  // B3: the average rating shown on each card. Hidden reviews do not count.
  const ratings = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: items.map((i) => i.id) }, hidden: false },
    _avg: { rating: true },
    _count: true,
  });
  const byProduct = new Map(ratings.map((r) => [r.productId, r]));
  const withRatings = items.map((item) => {
    const r = byProduct.get(item.id);
    const rating = r && r._count > 0 ? { average: Math.round((r._avg.rating ?? 0) * 10) / 10, count: r._count } : null;
    return { ...item, rating };
  });

  return { items: withRatings, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export function getProductBySlug(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: { images: { orderBy: { position: "asc" } }, category: true },
  });
}

export function getCategories() {
  return prisma.category.findMany({ orderBy: { id: "asc" } });
}

export function getCategoryBySlug(slug: string) {
  return prisma.category.findUnique({ where: { slug } });
}

export function stockLabel(stock: number): { text: string; tone: "ok" | "low" | "out" } {
  if (stock <= 0) return { text: "Out of stock", tone: "out" };
  if (stock <= 3) return { text: `Only ${stock} left`, tone: "low" };
  return { text: "In stock", tone: "ok" };
}
