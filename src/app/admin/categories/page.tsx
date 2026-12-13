// /admin/categories — create, rename and delete categories (A9). Admins only.
import Link from "next/link";
import { prisma } from "@/lib/db";
import { CategoryManager } from "@/components/CategoryManager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({ orderBy: { id: "asc" }, include: { _count: { select: { products: true } } } });

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="hover:text-roast">
          Products
        </Link>{" "}
        › Categories
      </nav>
      <h1 className="font-serif text-3xl font-bold">Categories</h1>
      <CategoryManager
        categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, productCount: c._count.products }))}
      />
    </div>
  );
}
