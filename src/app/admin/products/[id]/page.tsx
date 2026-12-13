// /admin/products/[id] — edit a product, manage its photos, or delete it (A9, A7). Admins only.
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/ProductForm";
import { ImageManager } from "@/components/ImageManager";
import { DeleteButton } from "@/components/DeleteButton";

export const dynamic = "force-dynamic";

export default async function AdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } }),
    prisma.category.findMany({ orderBy: { id: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-10">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="hover:text-roast">
          Products
        </Link>{" "}
        › {product.name}
      </nav>

      <section className="flex flex-col gap-4">
        <h1 className="font-serif text-3xl font-bold">Edit product</h1>
        <ProductForm
          categories={categories}
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            priceBani: product.priceBani,
            stock: product.stock,
            categoryId: product.categoryId,
            origin: product.origin,
            process: product.process,
            roastLevel: product.roastLevel,
            brewMethods: product.brewMethods,
          }}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl font-bold">Photos</h2>
        <ImageManager productId={product.id} images={product.images} />
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="font-serif text-xl font-bold">Delete this product</h2>
        <p className="text-sm text-muted">Products that appear in orders cannot be deleted. Set their stock to 0 instead.</p>
        <DeleteButton url={`/api/admin/products/${product.id}`} redirectTo="/admin" label={`Delete ${product.name}`} />
      </section>
    </div>
  );
}
