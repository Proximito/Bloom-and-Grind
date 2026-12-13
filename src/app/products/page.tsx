// /products — paginated catalog, search (A2) and filters (B1)
import Link from "next/link";
import { listProducts } from "@/lib/catalog";
import { catalogQuerySchema } from "@/lib/validation";
import { CategoryNav } from "@/components/CategoryNav";
import { ProductGrid } from "@/components/ProductGrid";
import { Pagination } from "@/components/Pagination";
import { FilterBar } from "@/components/FilterBar";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const query = catalogQuerySchema.parse(await searchParams);
  const { items, total, page, pageCount } = await listProducts(query);

  const paginationParams = {
    q: query.q,
    category: query.category,
    minPrice: query.minPrice?.toString(),
    maxPrice: query.maxPrice?.toString(),
    brew: query.brew,
    inStock: query.inStock,
    sort: query.sort === "newest" ? undefined : query.sort,
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">
          {query.q ? <>Results for “{query.q}”</> : "All products"}
        </h1>
        <p className="text-muted">
          {total} {total === 1 ? "product" : "products"}
          {pageCount > 1 && ` · page ${page} of ${pageCount}`}
        </p>
      </div>
      <CategoryNav />
      <FilterBar
        current={{
          q: query.q,
          category: query.category,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          brew: query.brew,
          inStock: query.inStock,
          sort: query.sort,
        }}
      />
      {items.length === 0 ? (
        <div className="rounded-xl border border-line bg-cream p-8 text-center">
          <p className="text-lg font-semibold">No products match{query.q ? ` “${query.q}”` : " these filters"}.</p>
          <p className="mt-2 text-muted">Check the spelling, or try fewer filters.</p>
          <Link href="/products" className="mt-4 inline-block rounded-lg bg-espresso px-4 py-2 text-cream">
            Back to all products
          </Link>
        </div>
      ) : (
        <ProductGrid items={items} />
      )}
      <Pagination page={page} pageCount={pageCount} basePath="/products" params={paginationParams} />
    </div>
  );
}
