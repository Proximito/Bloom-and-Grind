// Order confirmation email (B6). Sent through the Mailtrap sandbox API, so the mail never reaches a real customer.
// Without MAILTRAP_API_TOKEN and MAILTRAP_INBOX_ID, the message is printed to the console instead.
import { prisma } from "@/lib/db";
import { formatLei } from "@/lib/money";

export async function sendOrderConfirmation(orderNumber: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { user: { select: { email: true, name: true } }, items: true },
  });
  if (!order) return;

  const lines = order.items.map((i) => `${i.quantity} × ${i.productName} — ${formatLei(i.unitPriceBani * i.quantity)}`);
  const text = [
    `Hello ${order.user.name},`,
    "",
    `Thank you for your order ${order.orderNumber}.`,
    "",
    ...lines,
    `Delivery: ${formatLei(order.deliveryBani)}`,
    `Total: ${formatLei(order.totalBani)}`,
    "",
    `Shipping to: ${order.shipName}, ${order.shipAddress}`,
    "",
    "Bloom & Grind",
  ].join("\n");

  const token = process.env.MAILTRAP_API_TOKEN;
  const inboxId = process.env.MAILTRAP_INBOX_ID;
  if (!token || !inboxId) {
    console.log(`[email not sent: Mailtrap not configured]\nTo: ${order.user.email}\n${text}`);
    return;
  }

  // EU-region Mailtrap accounts use sandbox.api.eu.mailtrap.io; the token only works on its own region's host.
  const host = process.env.MAILTRAP_API_HOST || "sandbox.api.mailtrap.io";
  const res = await fetch(`https://${host}/api/send/${inboxId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: { email: "shop@bloomgrind.test", name: "Bloom & Grind" },
      to: [{ email: order.user.email }],
      subject: `Order ${order.orderNumber} confirmed`,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Mailtrap responded with ${res.status}`);
}
