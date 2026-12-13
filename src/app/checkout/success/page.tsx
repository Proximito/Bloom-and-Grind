// /checkout/success — shown after Stripe redirects back. The webhook marks the order paid, which can be a few seconds later.
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { order: orderNumber } = await searchParams;
  const order = orderNumber
    ? await prisma.order.findFirst({ where: { orderNumber, userId: user.id } })
    : null;
  if (!order) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="font-serif text-3xl font-bold">Order not found</h1>
        <Link href="/account/orders" className="text-roast">
          Go to my orders
        </Link>
      </div>
    );
  }

  const paid = order.status !== "NEW";
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h1 className="font-serif text-3xl font-bold">{paid ? "Thank you for your order" : "Payment received, confirming…"}</h1>
      <p className="text-muted">
        Order <span className="font-semibold text-bean">{order.orderNumber}</span> · total {formatLei(order.totalBani)}
      </p>
      <p>
        {paid
          ? "We have sent a confirmation to your email."
          : "This page updates when Stripe confirms the payment. Refresh in a few seconds."}
      </p>
      <Link href={`/account/orders/${order.orderNumber}`} className="w-fit rounded-lg bg-espresso px-4 py-2 text-cream">
        View this order
      </Link>
    </div>
  );
}
