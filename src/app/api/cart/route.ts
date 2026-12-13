// GET /api/cart — the signed-in customer's cart (A3). Customers only.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getCart } from "@/lib/cart";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  return NextResponse.json(await getCart(user.id));
}
