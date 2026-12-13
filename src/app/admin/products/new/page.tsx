// /admin/products/new — create a product (A9). Admins only.
import Link from "next/link";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { id: "asc" }, select: { id: true, name: true } });

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="hover:text-roast">
          Products
        </Link>{" "}
        › New product
      </nav>
      <h1 className="font-serif text-3xl font-bold">New product</h1>
      <ProductForm categories={categories} />
    </div>
  );
}
