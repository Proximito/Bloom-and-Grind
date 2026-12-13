// DELETE /api/addresses/[id] — removes one of the customer's own addresses (A4).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid address" }, { status: 400 });

  // userId in the filter means another customer's address is simply not found.
  const removed = await prisma.address.deleteMany({ where: { id, userId: user.id } });
  if (removed.count === 0) return NextResponse.json({ error: "Address not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
