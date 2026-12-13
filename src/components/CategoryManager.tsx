"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DeleteButton } from "@/components/DeleteButton";

const input = "rounded-lg border border-line bg-paper px-3 py-2 text-base outline-none focus:border-roast";

type Category = { id: number; name: string; slug: string; productCount: number };

// A9: create, rename and delete categories. A category with products cannot be deleted.
export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function send(method: "POST" | "PATCH", url: string, form: FormData, after?: () => void) {
    setError(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.get("name"), slug: form.get("slug") }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save the category");
      return;
    }
    after?.();
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-col gap-3 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("PATCH", `/api/admin/categories/${c.id}`, new FormData(e.currentTarget));
              }}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">Name</span>
                <input name="name" defaultValue={c.name} required className={input} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">Address</span>
                <input name="slug" defaultValue={c.slug} required pattern="[a-z0-9-]{2,60}" className={input} />
              </label>
              <button type="submit" className="rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-roast">
                Save
              </button>
              <span className="text-sm text-muted">{c.productCount} products</span>
            </form>
            <DeleteButton url={`/api/admin/categories/${c.id}`} label={`Delete the category ${c.name}`} />
          </li>
        ))}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          send("POST", "/api/admin/categories", form, () => e.currentTarget.reset());
        }}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-line p-4"
      >
        <h2 className="w-full font-serif text-xl font-bold">Add a category</h2>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Name</span>
          <input name="name" required className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Address</span>
          <input name="slug" required pattern="[a-z0-9-]{2,60}" placeholder="tea-blends" className={input} />
        </label>
        <button type="submit" className="rounded-lg bg-espresso px-4 py-2 text-sm font-semibold text-cream hover:bg-bean">
          Add category
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
