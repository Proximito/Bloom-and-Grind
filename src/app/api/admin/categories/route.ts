// POST /api/admin/categories — creates a category (A9). Admins only.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

export async function POST(req: Request) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });

  const clash = await prisma.category.findUnique({ where: { slug: parsed.data.slug }, select: { id: true } });
  if (clash) return NextResponse.json({ error: "Another category already uses this address" }, { status: 409 });

  const category = await prisma.category.create({ data: parsed.data });
  return NextResponse.json({ id: category.id }, { status: 201 });
}
