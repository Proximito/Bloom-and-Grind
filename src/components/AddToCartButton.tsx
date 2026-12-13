"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// A3: adds a product to the cart. Guests are sent to the login page first.
export function AddToCartButton({ productId, stock, slug }: { productId: number; stock: number; slug: string }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (stock <= 0) {
    return (
      <button type="button" disabled className="mt-2 w-full rounded-lg bg-espresso px-4 py-3 font-semibold text-cream opacity-60 sm:w-auto">
        Out of stock
      </button>
    );
  }

  async function add() {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity }),
    });
    setBusy(false);
    if (res.status === 401) {
      router.push(`/login?callbackUrl=/product/${slug}`);
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error ?? "Could not add to cart");
      return;
    }
    setMessage("Added to your cart");
    router.refresh();
  }

  const max = Math.min(stock, 20);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Quantity</span>
          <select
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="rounded-lg border border-line bg-paper px-2 py-2"
          >
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={add}
          disabled={busy}
          className="rounded-lg bg-espresso px-4 py-3 font-semibold text-cream hover:bg-bean disabled:opacity-60"
        >
          {busy ? "Adding…" : "Add to cart"}
        </button>
      </div>
      {message && (
        <p role="status" className="text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
