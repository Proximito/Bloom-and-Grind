// Product reviews (B3). Only customers who bought a product (paid, shipped or delivered) may review it.
import { prisma } from "@/lib/db";

const BOUGHT_STATUSES = ["PAID", "SHIPPED", "DELIVERED"] as const;

export async function canReview(userId: number, productId: number): Promise<boolean> {
  const bought = await prisma.order.findFirst({
    where: { userId, status: { in: [...BOUGHT_STATUSES] }, items: { some: { productId } } },
    select: { id: true },
  });
  return Boolean(bought);
}

export async function reviewsFor(productId: number) {
  const [reviews, stats] = await Promise.all([
    prisma.review.findMany({
      where: { productId, hidden: false },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true } } },
    }),
    prisma.review.aggregate({ where: { productId, hidden: false }, _avg: { rating: true }, _count: true }),
  ]);
  return {
    reviews,
    average: stats._avg.rating ? Math.round(stats._avg.rating * 10) / 10 : null,
    count: stats._count,
  };
}
