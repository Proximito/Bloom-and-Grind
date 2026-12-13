// /account/orders/[orderNumber] — one order. Another customer's order returns "not found".
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { orderNumber } = await params;
  const order = await prisma.order.findFirst({
    where: { orderNumber, userId: user.id },
    include: { items: true, deliveryMethod: true },
  });
  if (!order) notFound();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <nav className="text-sm text-muted">
        <Link href="/account/orders" className="hover:text-roast">
          My orders
        </Link>{" "}
        › {order.orderNumber}
      </nav>
      <h1 className="font-serif text-3xl font-bold">Order {order.orderNumber}</h1>
      <p>
        Status: <span className="font-semibold">{order.status}</span>
      </p>
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 p-4 text-sm">
            <span>
              {i.quantity} × {i.productName}
            </span>
            <span className="font-medium">{formatLei(i.unitPriceBani * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-xl bg-cream p-4 text-sm">
        <dt className="text-muted">Items</dt>
        <dd className="text-right">{formatLei(order.subtotalBani)}</dd>
        <dt className="text-muted">{order.deliveryMethod.name}</dt>
        <dd className="text-right">{formatLei(order.deliveryBani)}</dd>
        <dt className="font-semibold">Total</dt>
        <dd className="text-right font-semibold">{formatLei(order.totalBani)}</dd>
        <dt className="text-muted">Shipping to</dt>
        <dd className="text-right">
          {order.shipName}, {order.shipAddress}
        </dd>
      </dl>
    </div>
  );
}
