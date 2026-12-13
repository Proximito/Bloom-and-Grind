// Small helper: the signed-in user's id and role, or null when nobody is logged in.
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function currentUser(): Promise<{ id: number; role: "CUSTOMER" | "ADMIN" } | null> {
  const session = await getServerSession(authOptions);
  if (!session) return null;
  return { id: Number(session.user.id), role: session.user.role };
}
