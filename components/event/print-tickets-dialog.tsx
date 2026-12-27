"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { getTicketPrintData } from "@/lib/actions/ticket-print";
import type { TicketLayout } from "@/lib/pdf/ticket-print";

const STORAGE_KEY = "ticket-print-layout";

interface PrintTicketsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketIds: string[];
}

export function PrintTicketsDialog({
  open,
  onOpenChange,
  ticketIds,
}: PrintTicketsDialogProps) {
  const [layout, setLayout] = useState<TicketLayout>(() => {
    if (typeof window === "undefined") return "a6";
    return window.localStorage.getItem(STORAGE_KEY) === "a4" ? "a4" : "a6";
  });
  const [busy, setBusy] = useState(false);

  const handlePrint = async () => {
    window.localStorage.setItem(STORAGE_KEY, layout);
    // Open the tab right away: browsers block pop-ups opened after an await.
    const tab = window.open("", "_blank");
    setBusy(true);
    try {
      const data = await getTicketPrintData(ticketIds);
      if (!data.success) {
        tab?.close();
        toast.error(data.error);
        return;
      }
      const { createTicketPdf } = await import("@/lib/pdf/ticket-print");
      const blob = await createTicketPdf(data.tickets, layout);
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      tab?.close();
      toast.error("Das PDF konnte nicht erstellt werden");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {ticketIds.length === 1
              ? "Ticket drucken"
              : `${ticketIds.length} Tickets drucken`}
          </DialogTitle>
          <DialogDescription>
            Das PDF öffnet sich in einem neuen Tab. Drucke es in der Größe
            "Tatsächliche Größe" bzw. 100 %, ohne "An Seite anpassen".
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={layout}
          onValueChange={(v) => setLayout(v as TicketLayout)}
          className="space-y-2"
        >
          <div className="flex items-start gap-3">
            <RadioGroupItem value="a6" id="layout-a6" className="mt-1" />
            <Label
              htmlFor="layout-a6"
              className="flex flex-col items-start gap-0.5"
            >
              DIN A6 quer
              <span className="text-xs font-normal text-muted-foreground">
                Ein Ticket pro Seite, für Drucker mit A6-Papier
              </span>
            </Label>
          </div>
          <div className="flex items-start gap-3">
            <RadioGroupItem value="a4" id="layout-a4" className="mt-1" />
            <Label
              htmlFor="layout-a4"
              className="flex flex-col items-start gap-0.5"
            >
              DIN A4 quer, 4 Tickets pro Seite
              <span className="text-xs font-normal text-muted-foreground">
                Mit Schnittlinien zum Zerschneiden
              </span>
            </Label>
          </div>
        </RadioGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handlePrint} disabled={busy}>
            <Printer className="mr-2 h-4 w-4" />
            {busy ? "Wird erstellt..." : "PDF erstellen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
