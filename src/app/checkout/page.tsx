// /checkout — address, delivery method and the test payment (A5, A6). Logged-in customers only.
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getCart } from "@/lib/cart";
import { CheckoutForm } from "@/components/CheckoutForm";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/checkout");

  const [cart, addresses, deliveryMethods] = await Promise.all([
    getCart(user.id),
    prisma.address.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } }),
    prisma.deliveryMethod.findMany({ orderBy: { id: "asc" } }),
  ]);

  if (cart.items.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="font-serif text-3xl font-bold">Checkout</h1>
        <p className="text-muted">Your cart is empty, so there is nothing to pay for.</p>
        <Link href="/products" className="w-fit rounded-lg bg-espresso px-4 py-2 text-cream">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">Checkout</h1>
      <CheckoutForm addresses={addresses} deliveryMethods={deliveryMethods} subtotalBani={cart.subtotalBani} />
    </div>
  );
}
