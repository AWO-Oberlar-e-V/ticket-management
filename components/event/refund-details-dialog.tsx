"use client";

import {
  BanknoteArrowUp,
  CalendarFold,
  CheckCircle2,
  Euro,
  Ticket as TicketIcon,
  User,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { payment_method } from "@/lib/generated/prisma";
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from "@/lib/utils";

export const REFUND_STATUS_BADGE: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "outline";
    className?: string;
  }
> = {
  completed: {
    label: "Abgeschlossen",
    variant: "default",
    className:
      "border-transparent bg-brand-green text-white hover:bg-brand-green",
  },
  pending: {
    label: "Ausstehend",
    variant: "secondary",
    className:
      "border-transparent bg-brand-yellow text-black hover:bg-brand-yellow",
  },
  benachrichtigt: {
    label: "Benachrichtigt",
    variant: "outline",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
};

export type RefundDetailsData = {
  refundNumber: number;
  status: string;
  totalPrice: number;
  paymentMethod: payment_method | null;
  refundDate: Date;
  originalPurchaseDate: Date;
  completedAt: Date | null;
  refundedBy: string | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    isMember: boolean;
  };
  ticketType: { name: string };
};

function formatDay(date: Date) {
  return new Date(date).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function RefundDetailsDialog({
  refund,
  open,
  onOpenChange,
}: {
  refund: RefundDetailsData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const status =
    REFUND_STATUS_BADGE[refund.status] ?? REFUND_STATUS_BADGE.pending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Rückerstattung #{refund.refundNumber}</span>
            <Badge variant={status.variant} className={status.className}>
              {status.label}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          <p className="flex items-center gap-2">
            <User className="size-4" />
            <Link
              href={`/kunden/${refund.customer.id}`}
              className="font-medium hover:underline"
            >
              {refund.customer.firstName} {refund.customer.lastName}
            </Link>
            {refund.customer.isMember && (
              <Badge variant="secondary">Mitglied</Badge>
            )}
          </p>
          <p className="flex items-center gap-2">
            <TicketIcon className="size-4" />
            {refund.ticketType.name}
          </p>
          <p className="flex items-center gap-2">
            <Euro className="size-4" />
            {formatCurrency(refund.totalPrice)}
          </p>
          <p className="flex items-center gap-2">
            <BanknoteArrowUp className="size-4" />
            {refund.paymentMethod
              ? `Bezahlt per ${PAYMENT_METHOD_LABELS[refund.paymentMethod]}`
              : "Zahlungsart unbekannt"}
          </p>
          <p className="flex items-center gap-2">
            <CalendarFold className="size-4" />
            Urspr. gekauft am {formatDay(refund.originalPurchaseDate)}
          </p>
          <p className="flex items-center gap-2">
            <CalendarFold className="size-4" />
            Zurückgegeben am {formatDay(refund.refundDate)}
          </p>
          {refund.completedAt && (
            <p className="flex items-center gap-2">
              <CheckCircle2 className="size-4" />
              Abgeschlossen am {formatDate(refund.completedAt)} Uhr
            </p>
          )}
          {refund.refundedBy && (
            <p className="flex items-center gap-2">
              <UserCheck className="size-4" />
              Erstattet von {refund.refundedBy}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
