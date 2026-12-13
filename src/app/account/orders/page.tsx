// /account/orders — the customer's own order history (A8). Each customer sees only their orders.
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/account/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true, createdAt: true, status: true, totalBani: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">My orders</h1>
      {orders.length === 0 ? (
        <p className="text-muted">
          You have not placed an order yet.{" "}
          <Link href="/products" className="font-medium text-roast">
            Start shopping
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
          {orders.map((o) => (
            <li key={o.orderNumber}>
              <Link href={`/account/orders/${o.orderNumber}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-cream">
                <span className="font-semibold">{o.orderNumber}</span>
                <span className="text-sm text-muted">{o.createdAt.toLocaleDateString("en-GB")}</span>
                <span className="text-sm">{o.status}</span>
                <span className="font-semibold">{formatLei(o.totalBani)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
