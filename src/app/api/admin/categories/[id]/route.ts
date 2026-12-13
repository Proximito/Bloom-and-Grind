// /api/admin/categories/[id] — renames (PATCH) and deletes (DELETE) a category (A9). Admins only.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid category" }, { status: 400 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });

  const clash = await prisma.category.findFirst({ where: { slug: parsed.data.slug, NOT: { id } }, select: { id: true } });
  if (clash) return NextResponse.json({ error: "Another category already uses this address" }, { status: 409 });

  const updated = await prisma.category.updateMany({ where: { id }, data: parsed.data });
  if (updated.count === 0) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid category" }, { status: 400 });

  const products = await prisma.product.count({ where: { categoryId: id } });
  if (products > 0) {
    return NextResponse.json({ error: "Move or delete its products before deleting the category" }, { status: 409 });
  }
  await prisma.category.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
