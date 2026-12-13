// /api/admin/products — admins list (GET) and create (POST) products (A9). Admins only, checked here and in middleware.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { productCreateSchema } from "@/lib/validation";

export async function GET() {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const products = await prisma.product.findMany({
    orderBy: { id: "asc" },
    select: { id: true, name: true, slug: true, priceBani: true, stock: true, category: { select: { name: true } } },
  });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = productCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  }

  const { origin, process, roastLevel, ...rest } = parsed.data;
  const clash = await prisma.product.findUnique({ where: { slug: rest.slug }, select: { id: true } });
  if (clash) return NextResponse.json({ error: "Another product already uses this address" }, { status: 409 });

  const product = await prisma.product.create({
    data: { ...rest, origin: origin || null, process: process || null, roastLevel: roastLevel ?? null },
  });
  return NextResponse.json({ id: product.id }, { status: 201 });
}
