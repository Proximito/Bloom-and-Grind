// /product/[slug] — name, description, price, images, availability (A1), add to cart (A3),
// reviews (B3) and "customers also bought" (B2).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, stockLabel } from "@/lib/catalog";
import { formatLei } from "@/lib/money";
import { StockBadge } from "@/components/StockBadge";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ReviewForm } from "@/components/ReviewForm";
import { ProductCard } from "@/components/ProductCard";
import { currentUser } from "@/lib/session";
import { canReview, reviewsFor } from "@/lib/reviews";
import { relatedProducts } from "@/lib/recommendations";

export const dynamic = "force-dynamic";

const brewNames: Record<string, string> = {
  "pour-over": "Pour-over",
  immersion: "Immersion",
  "cold-brew": "Cold brew",
  espresso: "Espresso",
  moka: "Moka pot",
};

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) notFound();
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const user = await currentUser();
  const [{ reviews, average, count }, related, allowedToReview] = await Promise.all([
    reviewsFor(product.id),
    relatedProducts(product.id),
    user ? canReview(user.id, product.id) : Promise.resolve(false),
  ]);

  const label = stockLabel(product.stock);
  const facts = [
    product.origin && ["Origin", product.origin],
    product.process && ["Process", product.process],
    product.roastLevel && ["Roast", product.roastLevel.charAt(0) + product.roastLevel.slice(1).toLowerCase()],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link href="/products" className="hover:text-roast">
            Shop
          </Link>{" "}
          ›{" "}
          <Link href={`/category/${product.category.slug}`} className="hover:text-roast">
            {product.category.name}
          </Link>{" "}
          › {product.name}
        </nav>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            {product.images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img.id}
                src={img.url}
                alt={img.alt}
                className={`w-full rounded-xl border border-line object-cover ${i === 0 ? "aspect-square" : "aspect-video"}`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">{product.name}</h1>
            {count > 0 && (
              <p className="text-sm text-muted">
                {average} / 5 · {count} {count === 1 ? "review" : "reviews"}
              </p>
            )}
            <p className="text-2xl font-semibold">
              {formatLei(product.priceBani)}
              {product.category.slug.endsWith("coffee") && <span className="ml-2 text-base font-normal text-muted">/ 250 g</span>}
            </p>
            <StockBadge text={product.stock > 3 ? `In stock (${product.stock})` : label.text} tone={label.tone} />

            {product.brewMethods.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Works with">
                {product.brewMethods.map((m) => (
                  <li key={m} className="rounded-full border border-line px-3 py-1 text-sm">
                    {brewNames[m] ?? m}
                  </li>
                ))}
              </ul>
            )}

            <p className="leading-relaxed text-bean">{product.description}</p>

            {facts.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-xl bg-cream p-4 text-sm">
                {facts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <AddToCartButton productId={product.id} stock={product.stock} slug={product.slug} />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="related-heading">
          <h2 id="related-heading" className="font-serif text-2xl font-bold">
            Customers also bought
          </h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="font-serif text-2xl font-bold">
          Reviews
        </h2>
        {allowedToReview ? (
          <ReviewForm slug={product.slug} />
        ) : (
          <p className="text-sm text-muted">Customers who have bought this product can leave a review.</p>
        )}
        {reviews.length === 0 ? (
          <p className="text-muted">No reviews yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-line p-4">
                <p className="font-medium">
                  {r.rating} / 5 · {r.user.name}
                </p>
                <p className="mt-1 text-sm text-bean">{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
