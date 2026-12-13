"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Image = { id: number; url: string; alt: string };

// A9: upload a product photo, or remove one. The server checks the file content and the size.
export function ImageManager({ productId, images }: { productId: number; images: Image[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Upload failed");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  async function remove(id: number) {
    setError(null);
    const res = await fetch(`/api/admin/images/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not remove the image");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img) => (
            <li key={img.id} className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt} className="aspect-square w-full rounded-lg border border-line object-cover" />
              <button type="button" onClick={() => remove(img.id)} className="text-sm text-roast hover:underline">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={upload} className="flex flex-wrap items-center gap-3">
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-espresso file:px-3 file:py-2 file:text-cream"
        />
        <button type="submit" disabled={busy} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:border-roast disabled:opacity-60">
          {busy ? "Uploading…" : "Upload photo"}
        </button>
      </form>
      <p className="text-xs text-muted">JPEG, PNG or WebP, up to 2 MB.</p>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
