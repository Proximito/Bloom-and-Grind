// POST /api/orders — places an order from the cart (A5), reserves stock (A7) and starts the Stripe test payment (A6).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { createOrderFromCart, OrderError, setOrderStatus } from "@/lib/orders";
import { createCheckoutSession, stripeConfigured } from "@/lib/stripe";
import { checkoutSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  if (!stripeConfigured()) {
    return NextResponse.json({ error: "Payments are not configured yet (STRIPE_SECRET_KEY is missing)" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Choose an address and a delivery method" }, { status: 400 });

  let order;
  try {
    order = await createOrderFromCart(user.id, parsed.data.addressId, parsed.data.deliveryMethodId);
  } catch (err) {
    if (err instanceof OrderError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }

  const full = await prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { deliveryMethod: true, items: true },
  });
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const session = await createCheckoutSession(
      {
        id: full.id,
        orderNumber: full.orderNumber,
        deliveryName: full.deliveryMethod.name,
        deliveryBani: full.deliveryBani,
        items: full.items,
      },
      appUrl,
    );
    await prisma.order.update({ where: { id: full.id }, data: { stripeSessionId: session.id } });
    return NextResponse.json({ url: session.url, orderNumber: full.orderNumber }, { status: 201 });
  } catch {
    // Payment could not start, so give the stock back and tell the customer.
    await setOrderStatus(full.id, "CANCELLED");
    return NextResponse.json({ error: "The payment page could not be opened. Try again." }, { status: 502 });
  }
}
