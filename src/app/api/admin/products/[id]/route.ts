// /api/admin/products/[id] — admin edits (PATCH) and deletes (DELETE) a product (A9, A7). Admins only.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { productFieldsSchema } from "@/lib/validation";
import { removeImage } from "@/lib/uploads";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid product" }, { status: 400 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = productFieldsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  }

  const { origin, process, roastLevel, ...rest } = parsed.data;
  const updated = await prisma.product.updateMany({
    where: { id },
    data: { ...rest, origin: origin || null, process: process || null, roastLevel: roastLevel ?? null },
  });
  if (updated.count === 0) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid product" }, { status: 400 });

  // Orders keep their own copy of the product name, but the link to the product must stay for the records.
  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) {
    return NextResponse.json(
      { error: "This product is in orders, so it cannot be deleted. Set its stock to 0 instead." },
      { status: 409 },
    );
  }

  const images = await prisma.productImage.findMany({ where: { productId: id }, select: { url: true } });
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { productId: id } }),
    prisma.product.delete({ where: { id } }),
  ]);
  for (const image of images) await removeImage(image.url);
  return NextResponse.json({ ok: true });
}
