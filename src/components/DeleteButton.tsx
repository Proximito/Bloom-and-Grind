"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// A9: deletes a record through its API route, after a confirmation. Used for products and categories.
export function DeleteButton({ url, redirectTo, label }: { url: string; redirectTo?: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`${label}? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not delete");
      return;
    }
    if (redirectTo) router.push(redirectTo);
    else router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={remove} disabled={busy} className="w-fit rounded-lg border border-red-800 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-60">
        {busy ? "Deleting…" : "Delete"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
