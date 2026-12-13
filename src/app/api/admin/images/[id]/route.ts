// DELETE /api/admin/images/[id] — removes a product photo (A9). Admins only.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { removeImage } from "@/lib/uploads";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid image" }, { status: 400 });

  const image = await prisma.productImage.findUnique({ where: { id }, select: { url: true } });
  if (!image) return NextResponse.json({ error: "Image not found" }, { status: 404 });

  await prisma.productImage.delete({ where: { id } });
  await removeImage(image.url);
  return NextResponse.json({ ok: true });
}
