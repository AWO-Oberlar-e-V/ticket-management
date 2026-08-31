"use client";

import { BanknoteArrowUp, CalendarFold, Euro, Hash, Ticket as TicketIcon, User, UserCheck } from "lucide-react";
import Link from "next/link";
import { PaymentBadge } from "@/components/ticket/payment-badge";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { payment_method, payment_status } from "@/lib/generated/prisma";
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from "@/lib/utils";

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Aktiv", className: "bg-green-50 text-green-700" },
  rückgabe: { label: "Rückgabe", className: "bg-yellow-50 text-yellow-700" },
  refunded: { label: "Erstattet", className: "bg-gray-50 text-gray-700" },
};

export type TicketDetailsDialogData = {
  ticketNumber: number;
  status: string;
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
  paidAt: Date | null;
  paidBy: string | null;
  quantity: number;
  totalPrice: number;
  purchaseDate: Date;
  notes: string | null;
  soldBy: string | null;
  customer: { id: string; firstName: string; lastName: string; isMember: boolean };
  ticketType: { name: string };
  event: { id: string; title: string; date: Date; bus: boolean };
};

export function TicketDetailsDialog({
  ticket,
  open,
  onOpenChange,
}: {
  ticket: TicketDetailsDialogData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const status = statusConfig[ticket.status] ?? {
    label: "Storniert",
    className: "bg-red-50 text-red-700",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Ticket #{ticket.ticketNumber}</span>
            <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${status.className}`}>
              {status.label}
            </span>
            <PaymentBadge paymentStatus={ticket.paymentStatus} paymentMethod={ticket.paymentMethod} />
            {ticket.event.bus && <Badge variant="secondary">Busfahrt</Badge>}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          <p className="flex items-center gap-2">
            <User className="size-4" />
            <Link href={`/kunden/${ticket.customer.id}`} className="font-medium hover:underline">
              {ticket.customer.firstName} {ticket.customer.lastName}
            </Link>
            {ticket.customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
          </p>
          <p className="flex items-center gap-2">
            <CalendarFold className="size-4" />
            <Link href={`/veranstaltungen/${ticket.event.id}`} className="hover:underline">
              {ticket.event.title}
            </Link>
            <span className="text-muted-foreground">({ticket.event.date.toLocaleDateString("de-DE")})</span>
          </p>
          <p className="flex items-center gap-2">
            <TicketIcon className="size-4" />
            {ticket.ticketType.name}
          </p>
          <p className="flex items-center gap-2">
            <Hash className="size-4" />
            {ticket.quantity} {ticket.quantity === 1 ? "Ticket" : "Tickets"}
          </p>
          <p className="flex items-center gap-2">
            <Euro className="size-4" />
            {formatCurrency(ticket.totalPrice)}
          </p>
          <p className="flex items-center gap-2">
            <CalendarFold className="size-4" />
            Reserviert am {formatDate(ticket.purchaseDate)} Uhr
          </p>
          {ticket.soldBy && (
            <p className="flex items-center gap-2">
              <UserCheck className="size-4" />
              Reserviert bei {ticket.soldBy}
            </p>
          )}
          {ticket.paymentStatus === "PAID" && ticket.paidAt && (
            <p className="flex items-center gap-2">
              <BanknoteArrowUp className="size-4" />
              {ticket.paymentMethod ? `${PAYMENT_METHOD_LABELS[ticket.paymentMethod]} ` : ""}bezahlt am{" "}
              {formatDate(ticket.paidAt)} Uhr
              {ticket.paidBy && ` bei ${ticket.paidBy}`}
            </p>
          )}
        </div>

        {ticket.notes && (
          <div className="border-t pt-4">
            <h3 className="mb-1 font-semibold">Notizen</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{ticket.notes}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
