"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LABELS: Record<string, string> = { SHIPPED: "Mark as shipped", DELIVERED: "Mark as delivered", CANCELLED: "Cancel order" };

// A9: admin moves an order to its next status. The server decides which moves are allowed.
export function OrderStatusForm({ orderId, options }: { orderId: number; options: string[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function change(status: string) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not change the status");
      return;
    }
    router.refresh();
  }

  if (options.length === 0) return <p className="text-sm text-muted">No further changes for this order.</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {options.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy}
            onClick={() => change(s)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
              s === "CANCELLED" ? "border border-red-800 text-red-800" : "bg-espresso text-cream hover:bg-bean"
            }`}
          >
            {LABELS[s] ?? s}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
