// /admin/orders — every order, newest first, filterable by status (A9). Admins only.
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";
import { ORDER_STATUSES } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.find((s) => s === status);

  const orders = await prisma.order.findMany({
    where: filter ? { status: filter } : undefined,
    orderBy: { createdAt: "desc" },
    include: { user: { select: { email: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold tracking-widest text-roast uppercase">Administration</p>
        <h1 className="font-serif text-3xl font-bold">Orders</h1>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/orders"
          aria-current={filter ? undefined : "page"}
          className={`rounded-lg px-3 py-1.5 ${!filter ? "bg-espresso text-cream" : "border border-line hover:border-roast"}`}
        >
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            aria-current={filter === s ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 ${filter === s ? "bg-espresso text-cream" : "border border-line hover:border-roast"}`}
          >
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="text-muted">No orders with this status.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="px-4 py-2 font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-2">{o.user.email}</td>
                  <td className="px-4 py-2">{o.createdAt.toLocaleDateString("en-GB")}</td>
                  <td className="px-4 py-2">{o.status}</td>
                  <td className="px-4 py-2 text-right">{formatLei(o.totalBani)}</td>
                  <td className="px-4 py-2 text-right">
                    <Link href={`/admin/orders/${o.id}`} className="text-roast hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
