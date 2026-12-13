// POST /api/products/[slug]/reviews — writes a review (B3). Only customers who bought the product may review it,
// and each customer has one review per product (a second post replaces the first).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canReview } from "@/lib/reviews";
import { reviewSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review" }, { status: 400 });
  }

  if (!(await canReview(user.id, product.id))) {
    return NextResponse.json({ error: "Only customers who bought this product can review it" }, { status: 403 });
  }

  await prisma.review.upsert({
    where: { productId_userId: { productId: product.id, userId: user.id } },
    update: { rating: parsed.data.rating, comment: parsed.data.comment },
    create: { productId: product.id, userId: user.id, rating: parsed.data.rating, comment: parsed.data.comment },
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
