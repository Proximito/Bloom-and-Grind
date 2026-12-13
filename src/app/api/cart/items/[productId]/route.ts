// DELETE /api/cart/items/[productId] — remove one product from the cart (A3).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { setCartQuantity } from "@/lib/cart";

export async function DELETE(_req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const productId = Number((await params).productId);
  if (!Number.isInteger(productId) || productId < 1) return NextResponse.json({ error: "Invalid product" }, { status: 400 });

  const result = await setCartQuantity(user.id, productId, 0);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
