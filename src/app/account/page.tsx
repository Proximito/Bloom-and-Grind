// /account — logged-in customers only. Links to addresses (A4) and order history (A8).
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/account");

  const account = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, email: true } });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">My account</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl bg-cream p-5">
        <dt className="text-muted">Name</dt>
        <dd className="font-medium">{account.name}</dd>
        <dt className="text-muted">Email</dt>
        <dd className="font-medium">{account.email}</dd>
        <dt className="text-muted">Role</dt>
        <dd className="font-medium">{user.role === "ADMIN" ? "Administrator" : "Customer"}</dd>
      </dl>
      <nav className="flex flex-col gap-2">
        <Link href="/account/orders" className="rounded-xl border border-line p-4 font-medium hover:border-roast">
          My orders
        </Link>
        <Link href="/account/addresses" className="rounded-xl border border-line p-4 font-medium hover:border-roast">
          Delivery addresses
        </Link>
      </nav>
    </div>
  );
}
