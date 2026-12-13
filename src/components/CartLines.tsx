"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatLei } from "@/lib/money";

type Line = { productId: number; name: string; slug: string; priceBani: number; quantity: number; stock: number; image: string | null };

// A3: change quantities and remove lines. Each change is checked against the stock on the server.
export function CartLines({ items }: { items: Line[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function setQuantity(productId: number, quantity: number) {
    setError(null);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not update the cart");
      return;
    }
    router.refresh();
  }

  async function remove(productId: number) {
    setError(null);
    const res = await fetch(`/api/cart/items/${productId}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not remove the item");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {items.map((line) => (
          <li key={line.productId} className="flex flex-wrap items-center gap-4 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={line.image ?? "/products/placeholder.svg"} alt="" className="h-20 w-20 rounded-lg border border-line object-cover" />
            <div className="flex min-w-0 flex-1 flex-col">
              <Link href={`/product/${line.slug}`} className="font-semibold hover:text-roast">
                {line.name}
              </Link>
              <span className="text-sm text-muted">{formatLei(line.priceBani)} each</span>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">Quantity for {line.name}</span>
              <select
                value={line.quantity}
                onChange={(e) => setQuantity(line.productId, Number(e.target.value))}
                className="rounded-lg border border-line bg-paper px-2 py-1"
              >
                {Array.from({ length: Math.min(line.stock, 20) }, (_, i) => i + 1)
                  .concat(line.quantity > line.stock ? [line.quantity] : [])
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </select>
            </label>
            <p className="w-24 text-right font-semibold">{formatLei(line.priceBani * line.quantity)}</p>
            <button type="button" onClick={() => remove(line.productId)} className="text-sm text-roast hover:underline">
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
