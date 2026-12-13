"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// B3: a customer who bought the product leaves a rating and a comment.
export function ReviewForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch(`/api/products/${slug}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: form.get("rating"), comment: form.get("comment") }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save your review");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-3 rounded-xl border border-line p-4">
      <h3 className="font-semibold">Leave a review</h3>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Rating</span>
        <select name="rating" defaultValue="5" className="w-32 rounded-lg border border-line bg-paper px-2 py-2">
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} / 5
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Comment</span>
        <textarea name="comment" rows={3} required minLength={3} maxLength={1000} className="rounded-lg border border-line bg-paper px-3 py-2" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="w-fit rounded-lg bg-espresso px-4 py-2 font-semibold text-cream hover:bg-bean disabled:opacity-60">
        {busy ? "Saving…" : "Post review"}
      </button>
    </form>
  );
}
