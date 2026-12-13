// /admin/orders/[id] — one order with its status actions (A9). Admins only.
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";
import { canTransition, type OrderStatusValue } from "@/lib/commerce";
import { OrderStatusForm } from "@/components/OrderStatusForm";

export const dynamic = "force-dynamic";

const NEXT_STATUSES: OrderStatusValue[] = ["SHIPPED", "DELIVERED", "CANCELLED"];

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: { select: { email: true, name: true } }, items: true, deliveryMethod: true },
  });
  if (!order) notFound();

  const options = NEXT_STATUSES.filter((s) => canTransition(order.status, s));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <nav className="text-sm text-muted">
        <Link href="/admin/orders" className="hover:text-roast">
          Orders
        </Link>{" "}
        › {order.orderNumber}
      </nav>
      <h1 className="font-serif text-3xl font-bold">Order {order.orderNumber}</h1>
      <p>
        Customer: <span className="font-medium">{order.user.name}</span> ({order.user.email})
      </p>
      <p>
        Status: <span className="font-semibold">{order.status}</span>
      </p>
      <OrderStatusForm orderId={order.id} options={options} />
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
        <dt className="text-muted">{order.deliveryMethod.name}</dt>
        <dd className="text-right">{formatLei(order.deliveryBani)}</dd>
        <dt className="font-semibold">Total</dt>
        <dd className="text-right font-semibold">{formatLei(order.totalBani)}</dd>
        <dt className="text-muted">Ship to</dt>
        <dd className="text-right">
          {order.shipName}, {order.shipAddress}
        </dd>
      </dl>
    </div>
  );
}
