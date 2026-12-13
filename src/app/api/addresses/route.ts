// /api/addresses — the customer's delivery addresses (A4). Only the owner can read or add them.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { addressSchema } from "@/lib/validation";

const MAX_ADDRESSES = 5;

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });
  return NextResponse.json(addresses);
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ errors: { form: "Invalid request" } }, { status: 400 });
  }
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return NextResponse.json({ errors }, { status: 400 });
  }

  const count = await prisma.address.count({ where: { userId: user.id } });
  if (count >= MAX_ADDRESSES) {
    return NextResponse.json({ errors: { form: `You can save up to ${MAX_ADDRESSES} addresses` } }, { status: 409 });
  }

  const address = await prisma.address.create({
    data: { ...parsed.data, userId: user.id, isDefault: count === 0 },
  });
  return NextResponse.json(address, { status: 201 });
}
