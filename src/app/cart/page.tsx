// /cart — the customer's cart (A3). Logged-in customers only.
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { getCart } from "@/lib/cart";
import { formatLei } from "@/lib/money";
import { CartLines } from "@/components/CartLines";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/cart");

  const cart = await getCart(user.id);

  if (cart.items.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="font-serif text-3xl font-bold">Your cart</h1>
        <p className="text-muted">Your cart is empty.</p>
        <Link href="/products" className="w-fit rounded-lg bg-espresso px-4 py-2 text-cream">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">Your cart</h1>
      <CartLines items={cart.items} />
      <div className="flex flex-col items-end gap-3">
        <p className="text-lg">
          Items: <span className="font-semibold">{formatLei(cart.subtotalBani)}</span>
        </p>
        <p className="text-sm text-muted">Delivery is added at checkout.</p>
        <Link href="/checkout" className="rounded-lg bg-espresso px-4 py-3 font-semibold text-cream hover:bg-bean">
          Continue to checkout
        </Link>
      </div>
    </div>
  );
}
