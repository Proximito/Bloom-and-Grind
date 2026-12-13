// /admin/reviews — every review, including hidden ones (B3). Admins only.
import Link from "next/link";
import { prisma } from "@/lib/db";
import { ReviewModerationButton } from "@/components/ReviewModerationButton";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true, slug: true } }, user: { select: { email: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="hover:text-roast">
          Products
        </Link>{" "}
        › Reviews
      </nav>
      <h1 className="font-serif text-3xl font-bold">Reviews</h1>
      {reviews.length === 0 ? (
        <p className="text-muted">No reviews yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  {r.product.name} · {r.rating} / 5
                </span>
                <span className="text-sm text-muted">{r.user.email}</span>
              </div>
              <p className="text-sm">{r.comment}</p>
              <div className="flex items-center gap-3 text-sm">
                <span className={r.hidden ? "text-red-800" : "text-green-800"}>{r.hidden ? "Hidden" : "Visible"}</span>
                <ReviewModerationButton id={r.id} hidden={r.hidden} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
