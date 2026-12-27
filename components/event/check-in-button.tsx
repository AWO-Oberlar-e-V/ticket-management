"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkInTicket } from "@/lib/actions/ticket-print";

export function CheckInButton({ ticketId }: { ticketId: string }) {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      size="lg"
      className="h-14 w-full text-lg"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const result = await checkInTicket(ticketId);
        if (!result.success) toast.error(result.error ?? "Fehler beim Einlass");
        setBusy(false);
      }}
    >
      {busy ? "Wird gespeichert..." : "Einlass bestätigen"}
    </Button>
  );
}
