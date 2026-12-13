"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// B3: an admin hides a review from customers, or shows it again.
export function ReviewModerationButton({ id, hidden }: { id: number; hidden: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: !hidden }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} className="text-sm text-roast hover:underline disabled:opacity-60">
      {hidden ? "Show" : "Hide"}
    </button>
  );
}
