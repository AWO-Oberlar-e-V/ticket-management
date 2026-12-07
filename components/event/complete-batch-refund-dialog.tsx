"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { completeTicketRefunds } from "@/lib/actions/tickets";

type WaitingListEntry = {
  id: string;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
  };
  waitingListTicketTypes: Array<{
    requestedTickets: number;
    ticketType: {
      id: string;
      name: string;
      price: number;
    };
  }>;
};

type Ticket = {
  id: string;
  ticketNumber: number | null;
  customer: {
    firstName: string;
    lastName: string;
  };
};

interface CompleteBatchRefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tickets: Ticket[];
  eventId: string;
  waitingList: WaitingListEntry[];
  onSuccess?: () => void;
}

export function CompleteBatchRefundDialog({
  open,
  onOpenChange,
  tickets,
  eventId,
  waitingList,
  onSuccess,
}: CompleteBatchRefundDialogProps) {
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const totalNeeded = tickets.length;

  // Calculate how many tickets each selected customer will receive
  const getTicketDistribution = () => {
    const distribution: {
      customerId: string;
      requested: number;
      willReceive: number;
    }[] = [];
    let remainingTickets = totalNeeded;

    for (const customerId of selectedCustomerIds) {
      const entry = waitingList.find((e) => e.customer.id === customerId);
      if (!entry) continue;

      // Calculate total requested across all ticket types
      const totalRequested = entry.waitingListTicketTypes.reduce(
        (sum, wlt) => sum + wlt.requestedTickets,
        0,
      );

      const ticketsToGive = Math.min(totalRequested, remainingTickets);
      distribution.push({
        customerId,
        requested: totalRequested,
        willReceive: ticketsToGive,
      });
      remainingTickets -= ticketsToGive;
    }

    return distribution;
  };

  const distribution = getTicketDistribution();
  const totalAllocated = distribution.reduce(
    (sum, d) => sum + d.willReceive,
    0,
  );
  // Tickets nobody on the waiting list takes stay in return; completing is possible as soon as one is given.
  const leftover = totalNeeded - totalAllocated;
  const canComplete = totalAllocated > 0;

  const handleToggleCustomer = (customerId: string) => {
    setSelectedCustomerIds((prev) => {
      if (prev.includes(customerId)) {
        return prev.filter((id) => id !== customerId);
      }
      return [...prev, customerId];
    });
  };

  const handleComplete = async () => {
    if (!canComplete) {
      toast.error(
        "Bitte wählen Sie mindestens einen Kunden von der Warteliste aus.",
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await completeTicketRefunds({
        ticketIds: tickets.map((t) => t.id),
        eventId,
        waitingListCustomerIds: selectedCustomerIds,
      });

      if (result.success) {
        toast.success("Rückerstattungen erfolgreich abgeschlossen");
        setSelectedCustomerIds([]);
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast.error(
          result.error || "Fehler beim Abschließen der Rückerstattungen",
        );
      }
    } catch (error) {
      console.error("Error completing batch refund:", error);
      toast.error("Ein unerwarteter Fehler ist aufgetreten");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-md flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Rückerstattungen abschließen</DialogTitle>
          <DialogDescription>
            Wählen Sie Kunden von der Warteliste aus, um die {tickets.length}{" "}
            Ticket(s) zu übertragen. Teilweise Vergabe ist möglich.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          <div className="rounded-md border p-3 bg-muted/50">
            <p className="text-sm font-medium mb-2">
              Tickets zur Rückerstattung: {tickets.length}
            </p>
            <div className="max-h-32 space-y-1 overflow-y-auto text-xs text-muted-foreground">
              {tickets.map((ticket) => (
                <div key={ticket.id}>
                  #{ticket.ticketNumber}: {ticket.customer.firstName}{" "}
                  {ticket.customer.lastName}
                </div>
              ))}
            </div>
          </div>

          {waitingList.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              Keine Kunden auf der Warteliste. Sie können die Rückerstattung
              nicht abschließen.
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              <div className="flex items-center justify-between text-sm font-medium p-2 rounded-md bg-muted/50">
                <span>Tickets vergeben:</span>
                <span
                  className={
                    canComplete
                      ? "text-green-600"
                      : totalAllocated < totalNeeded
                        ? "text-amber-600"
                        : "text-red-600"
                  }
                >
                  {totalAllocated} / {totalNeeded}
                </span>
              </div>
              {leftover > 0 && totalAllocated > 0 && (
                <div className="rounded-md border p-2 text-xs text-muted-foreground">
                  {leftover} Ticket(s) bleiben auf Rückgabe, bis sich dafür ein
                  Kunde auf der Warteliste findet.
                </div>
              )}
              {distribution.some((d) => d.willReceive < d.requested) && (
                <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded-md border border-amber-200">
                  ℹ️ Teilweise Vergabe: Kunden mit unvollständiger Erfüllung
                  bleiben mit reduzierter Anzahl auf der Warteliste.
                </div>
              )}
              {waitingList.map((entry, index) => {
                const isSelected = selectedCustomerIds.includes(
                  entry.customer.id,
                );
                const dist = distribution.find(
                  (d) => d.customerId === entry.customer.id,
                );
                const willReceive = dist?.willReceive || 0;
                const totalRequested = entry.waitingListTicketTypes.reduce(
                  (sum, wlt) => sum + wlt.requestedTickets,
                  0,
                );
                const isPartial = isSelected && willReceive < totalRequested;

                return (
                  <Label
                    key={entry.id}
                    htmlFor={`batch-${entry.id}`}
                    className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-accent"
                  >
                    <Checkbox
                      id={`batch-${entry.id}`}
                      checked={isSelected}
                      onCheckedChange={() =>
                        handleToggleCustomer(entry.customer.id)
                      }
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          #{index + 1} - {entry.customer.firstName}{" "}
                          {entry.customer.lastName}
                        </span>
                        {entry.customer.isMember && (
                          <Badge variant="secondary">Mitglied</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {entry.customer.phone}
                      </p>
                      <div className="space-y-1">
                        <div className="flex flex-col gap-1">
                          {entry.waitingListTicketTypes.map((wlt) => (
                            <p
                              key={wlt.ticketType.id}
                              className="text-sm text-muted-foreground"
                            >
                              {wlt.ticketType.name}: {wlt.requestedTickets}x
                            </p>
                          ))}
                        </div>
                        {isSelected && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                              →
                            </span>
                            <p
                              className={`text-sm font-medium ${isPartial ? "text-amber-600" : "text-green-600"}`}
                            >
                              Erhält: {willReceive} Ticket(s)
                              {isPartial && " (Teilweise)"}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </Label>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Abbrechen
          </Button>
          <Button
            type="button"
            onClick={handleComplete}
            disabled={isLoading || !canComplete || waitingList.length === 0}
          >
            {isLoading
              ? "Wird abgeschlossen..."
              : "Rückerstattungen abschließen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
