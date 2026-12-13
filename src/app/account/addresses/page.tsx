// /account/addresses — the customer's saved delivery addresses (A4). Logged-in customers only.
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AddressManager } from "@/components/AddressManager";

export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  const user = await currentUser();
  if (!user) redirect("/login?callbackUrl=/account/addresses");

  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">Delivery addresses</h1>
      <AddressManager addresses={addresses} />
    </div>
  );
}
