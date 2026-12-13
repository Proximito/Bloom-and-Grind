"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BREW_METHODS } from "@/lib/validation";

const input = "w-full rounded-lg border border-line bg-paper px-3 py-2 text-base outline-none focus:border-roast";
const brewNames: Record<string, string> = {
  "pour-over": "Pour-over",
  immersion: "Immersion",
  "cold-brew": "Cold brew",
  espresso: "Espresso",
  moka: "Moka pot",
};

export type ProductFormValues = {
  id?: number;
  name: string;
  slug: string;
  description: string;
  priceBani: number;
  stock: number;
  categoryId: number;
  origin: string | null;
  process: string | null;
  roastLevel: string | null;
  brewMethods: string[];
};

// A9 + A7: create a product or edit one. The price is typed in lei and saved in bani.
export function ProductForm({
  product,
  categories,
}: {
  product?: ProductFormValues;
  categories: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing = Boolean(product?.id);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const form = new FormData(e.currentTarget);
    const priceLei = Number(String(form.get("price")).replace(",", "."));
    const payload = {
      name: form.get("name"),
      slug: form.get("slug"),
      description: form.get("description"),
      priceBani: Math.round(priceLei * 100),
      stock: Number(form.get("stock")),
      categoryId: Number(form.get("categoryId")),
      origin: form.get("origin") || null,
      process: form.get("process") || null,
      roastLevel: form.get("roastLevel") || null,
      brewMethods: form.getAll("brewMethods"),
    };

    const res = await fetch(editing ? `/api/admin/products/${product?.id}` : "/api/admin/products", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error ?? "Could not save");
      return;
    }
    if (editing) {
      setMessage("Saved");
      router.refresh();
    } else {
      router.push(`/admin/products/${data.id}`);
    }
  }

  return (
    <form onSubmit={save} className="flex max-w-2xl flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Name</span>
          <input name="name" defaultValue={product?.name} required className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Address (slug)</span>
          <input name="slug" defaultValue={product?.slug} readOnly={editing} required pattern="[a-z0-9-]{2,100}" className={input} />
          {editing && <span className="text-xs text-muted">The address cannot change after it is created.</span>}
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Category</span>
        <select name="categoryId" defaultValue={product?.categoryId} required className={input}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Description</span>
        <textarea name="description" defaultValue={product?.description} rows={4} required className={input} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Price (lei)</span>
          <input
            name="price"
            defaultValue={product ? (product.priceBani / 100).toFixed(2) : ""}
            inputMode="decimal"
            required
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Stock</span>
          <input name="stock" type="number" min={0} defaultValue={product?.stock ?? 0} required className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Origin</span>
          <input name="origin" defaultValue={product?.origin ?? ""} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Process</span>
          <input name="process" defaultValue={product?.process ?? ""} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Roast</span>
          <select name="roastLevel" defaultValue={product?.roastLevel ?? ""} className={input}>
            <option value="">Not set</option>
            <option value="LIGHT">Light</option>
            <option value="MEDIUM">Medium</option>
            <option value="DARK">Dark</option>
          </select>
        </label>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Works with</legend>
        <div className="flex flex-wrap gap-4">
          {BREW_METHODS.map((m) => (
            <label key={m} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="brewMethods" value={m} defaultChecked={product?.brewMethods.includes(m)} />
              {brewNames[m]}
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-espresso px-4 py-3 font-semibold text-cream hover:bg-bean disabled:opacity-60 sm:w-auto"
      >
        {busy ? "Saving…" : editing ? "Save product" : "Create product"}
      </button>
      {message && (
        <p role="status" className="text-sm text-muted">
          {message}
        </p>
      )}
    </form>
  );
}
