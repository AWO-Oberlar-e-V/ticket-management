"use client";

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
import { markTicketsAsPaid } from "@/lib/actions/tickets";
import type { payment_method } from "@/lib/generated/prisma";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/utils";

interface MarkAsPaidDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketIds: string[];
  eventId: string;
  onSuccess?: () => void;
}

export function MarkAsPaidDialog({ open, onOpenChange, ticketIds, eventId, onSuccess }: MarkAsPaidDialogProps) {
  const [paymentMethod, setPaymentMethod] = useState<payment_method | "">("");
  const [isLoading, setIsLoading] = useState(false);

  const count = ticketIds.length;

  const handleConfirm = async () => {
    if (!paymentMethod) {
      toast.error("Bitte wählen Sie eine Zahlungsart aus");
      return;
    }

    setIsLoading(true);
    try {
      const result = await markTicketsAsPaid({ ticketIds, eventId, paymentMethod });

      if (result.success) {
        toast.success(count === 1 ? "Ticket als bezahlt markiert" : `${count} Tickets als bezahlt markiert`);
        setPaymentMethod("");
        onOpenChange(false);
        onSuccess?.();
      } else {
        toast.error(result.error || "Fehler beim Markieren der Zahlung");
      }
    } catch (error) {
      console.error("Error marking tickets as paid:", error);
      toast.error("Ein unerwarteter Fehler ist aufgetreten");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Als bezahlt markieren</DialogTitle>
          <DialogDescription>
            {count === 1
              ? "Wie wurde dieses Ticket bezahlt? Die Zahlungsart wird bei einer späteren Rückgabe angezeigt."
              : `Wie wurden diese ${count} Tickets bezahlt? Die Zahlungsart wird bei einer späteren Rückgabe angezeigt.`}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as payment_method)}>
          <div className="space-y-2">
            {PAYMENT_METHOD_OPTIONS.map((option) => (
              <Label
                key={option.value}
                htmlFor={`payment-method-${option.value}`}
                className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-accent"
              >
                <RadioGroupItem value={option.value} id={`payment-method-${option.value}`} />
                <span className="font-medium">{option.label}</span>
              </Label>
            ))}
          </div>
        </RadioGroup>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Abbrechen
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={isLoading || !paymentMethod}>
            {isLoading ? "Wird gespeichert..." : "Als bezahlt markieren"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
