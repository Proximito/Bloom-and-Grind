// POST /api/cart/items — set the quantity of one product (A3). Quantity 0 removes it.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { setCartQuantity } from "@/lib/cart";
import { cartItemSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = cartItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });

  const result = await setCartQuantity(user.id, parsed.data.productId, parsed.data.quantity);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
