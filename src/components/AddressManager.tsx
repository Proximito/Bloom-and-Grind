"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Address = { id: number; fullName: string; street: string; city: string; postalCode: string; phone: string; isDefault: boolean };

const input = "w-full rounded-lg border border-line bg-paper px-3 py-2 text-base outline-none focus:border-roast";

// A4: list, add and delete delivery addresses.
export function AddressManager({ addresses }: { addresses: Address[] }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErrors(data.errors ?? { form: "Could not save the address" });
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  async function remove(id: number) {
    const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      {addresses.length > 0 && (
        <ul className="flex flex-col gap-3">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line p-4">
              <div className="text-sm">
                <p className="font-semibold">{a.fullName}</p>
                <p>
                  {a.street}, {a.postalCode} {a.city}
                </p>
                <p className="text-muted">{a.phone}</p>
              </div>
              <button type="button" onClick={() => remove(a.id)} className="text-sm text-roast hover:underline">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} noValidate className="grid max-w-xl gap-4 sm:grid-cols-2">
        <h2 className="font-serif text-xl font-bold sm:col-span-2">Add an address</h2>
        {[
          ["fullName", "Full name", "name"],
          ["street", "Street and number", "street-address"],
          ["city", "City", "address-level2"],
          ["postalCode", "Postal code", "postal-code"],
          ["phone", "Phone", "tel"],
        ].map(([name, label, autocomplete]) => (
          <label key={name} className={`flex flex-col gap-1 ${name === "street" ? "sm:col-span-2" : ""}`}>
            <span className="text-sm font-medium">{label}</span>
            <input name={name} autoComplete={autocomplete} className={input} />
            {errors[name] && <span className="text-sm text-red-800">{errors[name]}</span>}
          </label>
        ))}
        {errors.form && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2">
            {errors.form}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-espresso px-4 py-3 font-semibold text-cream hover:bg-bean disabled:opacity-60 sm:col-span-2 sm:w-auto"
        >
          {busy ? "Saving…" : "Save address"}
        </button>
      </form>
    </div>
  );
}
