"use client";

import { useState } from "react";
import Link from "next/link";
import { formatLei } from "@/lib/money";

type Address = { id: number; fullName: string; street: string; city: string; postalCode: string; isDefault: boolean };
type Delivery = { id: number; name: string; priceBani: number };

// A5 + A6: pick an address and a delivery method, then continue to the Stripe test payment page.
export function CheckoutForm({
  addresses,
  deliveryMethods,
  subtotalBani,
}: {
  addresses: Address[];
  deliveryMethods: Delivery[];
  subtotalBani: number;
}) {
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addressId, setAddressId] = useState(defaultAddress?.id ?? 0);
  const [deliveryId, setDeliveryId] = useState(deliveryMethods[0]?.id ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const delivery = deliveryMethods.find((d) => d.id === deliveryId);
  const total = subtotalBani + (delivery?.priceBani ?? 0);

  async function place(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId, deliveryMethodId: deliveryId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      setError(data.error ?? "Could not place the order");
      setBusy(false);
      return;
    }
    window.location.href = data.url;
  }

  return (
    <form onSubmit={place} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">Delivery address</legend>
        {addresses.length === 0 ? (
          <p className="text-muted">
            You have no saved address.{" "}
            <Link href="/account/addresses" className="font-medium text-roast">
              Add one first
            </Link>
            .
          </p>
        ) : (
          addresses.map((a) => (
            <label key={a.id} className="flex cursor-pointer gap-3 rounded-lg border border-line p-3">
              <input type="radio" name="address" value={a.id} checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1" />
              <span className="text-sm">
                <span className="font-medium">{a.fullName}</span>
                <br />
                {a.street}, {a.postalCode} {a.city}
              </span>
            </label>
          ))
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">Delivery method</legend>
        {deliveryMethods.map((d) => (
          <label key={d.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-line p-3">
            <span className="flex items-center gap-3">
              <input type="radio" name="delivery" value={d.id} checked={deliveryId === d.id} onChange={() => setDeliveryId(d.id)} />
              {d.name}
            </span>
            <span className="font-medium">{formatLei(d.priceBani)}</span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1 rounded-xl bg-cream p-4 text-sm">
        <p className="flex justify-between">
          <span>Items</span>
          <span>{formatLei(subtotalBani)}</span>
        </p>
        <p className="flex justify-between">
          <span>Delivery</span>
          <span>{formatLei(delivery?.priceBani ?? 0)}</span>
        </p>
        <p className="mt-2 flex justify-between text-lg font-semibold">
          <span>Total</span>
          <span>{formatLei(total)}</span>
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || addresses.length === 0}
        className="rounded-lg bg-espresso px-4 py-3 font-semibold text-cream hover:bg-bean disabled:opacity-60"
      >
        {busy ? "Opening the payment page…" : "Pay with the test card"}
      </button>
      <p className="text-sm text-muted">Test mode: use Stripe&apos;s test card 4242 4242 4242 4242, any future date and any CVC.</p>
    </form>
  );
}
