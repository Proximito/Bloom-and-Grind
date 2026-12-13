// /admin — role ADMIN only. The middleware blocks everyone else on the server (A10).
// Products (A7, A9), categories (A9), orders (A9) and reviews (B3) are managed from here.
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const products = await prisma.product.findMany({
    orderBy: { id: "asc" },
    include: { category: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-widest text-roast uppercase">Administration</p>
          <h1 className="font-serif text-3xl font-bold">Products</h1>
          <p className="text-muted">Edit prices and stock, and manage the shop.</p>
        </div>
        <nav className="flex flex-wrap gap-2 text-sm">
          <Link href="/admin/products/new" className="rounded-lg bg-espresso px-4 py-2 font-semibold text-cream hover:bg-bean">
            New product
          </Link>
          <Link href="/admin/categories" className="rounded-lg border border-line px-4 py-2 hover:border-roast">
            Categories
          </Link>
          <Link href="/admin/orders" className="rounded-lg border border-line px-4 py-2 hover:border-roast">
            Orders
          </Link>
          <Link href="/admin/reviews" className="rounded-lg border border-line px-4 py-2 hover:border-roast">
            Reviews
          </Link>
        </nav>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="px-4 py-2 text-muted">{p.id}</td>
                <td className="px-4 py-2 font-medium">{p.name}</td>
                <td className="px-4 py-2">{p.category.name}</td>
                <td className="px-4 py-2 text-right">{formatLei(p.priceBani)}</td>
                <td className="px-4 py-2 text-right">{p.stock}</td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/admin/products/${p.id}`} className="text-roast hover:underline">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
