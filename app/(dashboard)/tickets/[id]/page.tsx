import {
  ArrowLeft,
  BanknoteArrowUp,
  CalendarFold,
  Euro,
  Hash,
  Ticket as TicketIcon,
  User,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentBadge } from "@/components/ticket/payment-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTicketById } from "@/lib/actions/tickets";
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from "@/lib/utils";

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Aktiv", className: "bg-green-50 text-green-700" },
  rückgabe: { label: "Rückgabe", className: "bg-yellow-50 text-yellow-700" },
  refunded: { label: "Erstattet", className: "bg-gray-50 text-gray-700" },
};

export default async function SingleTicketRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await getTicketById(id);

  if (!ticket) {
    notFound();
  }

  const status = statusConfig[ticket.status] ?? {
    label: "Storniert",
    className: "bg-red-50 text-red-700",
  };

  return (
    <div className="space-y-4">
      <Link href="/tickets">
        <Button variant="ghost">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Zurück zur Übersicht
        </Button>
      </Link>

      {/* Section 1: Ticket Details */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold">Ticket</h2>
            <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${status.className}`}>
              {status.label}
            </span>
            <PaymentBadge paymentStatus={ticket.paymentStatus} paymentMethod={ticket.paymentMethod} />
            {ticket.event.bus && <Badge variant="secondary">Busfahrt</Badge>}
          </div>
        </div>

        <div className="space-y-2">
          <p className="flex items-center gap-2">
            <span>
              <User className="size-4" />
            </span>
            <Link href={`/kunden/${ticket.customer.id}`} className="font-medium hover:underline">
              {ticket.customer.firstName} {ticket.customer.lastName}
            </Link>
            {ticket.customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
          </p>
          <p className="flex items-center gap-2">
            <span>
              <CalendarFold className="size-4" />
            </span>
            <Link href={`/veranstaltungen/${ticket.event.id}`} className="hover:underline">
              {ticket.event.title}
            </Link>
            <span className="text-muted-foreground">({ticket.event.date.toLocaleDateString("de-DE")})</span>
          </p>
          <p className="flex items-center gap-2">
            <span>
              <TicketIcon className="size-4" />
            </span>
            {ticket.ticketType.name}
          </p>
          <p className="flex items-center gap-2">
            <span>
              <Hash className="size-4" />
            </span>
            {ticket.quantity} {ticket.quantity === 1 ? "Ticket" : "Tickets"}
          </p>
          <p className="flex items-center gap-2">
            <span>
              <Euro className="size-4" />
            </span>
            {formatCurrency(Number(ticket.totalPrice))}
          </p>
          <p className="flex items-center gap-2">
            <span>
              <CalendarFold className="size-4" />
            </span>
            Reserviert am {formatDate(ticket.purchaseDate)} Uhr
          </p>
          {ticket.soldBy && (
            <p className="flex items-center gap-2">
              <span>
                <UserCheck className="size-4" />
              </span>
              Verkauft von {ticket.soldBy}
            </p>
          )}
          {ticket.paymentStatus === "PAID" && ticket.paidAt && (
            <p className="flex items-center gap-2">
              <span>
                <BanknoteArrowUp className="size-4" />
              </span>
              {ticket.paymentMethod ? `${PAYMENT_METHOD_LABELS[ticket.paymentMethod]} ` : ""}bezahlt am{" "}
              {formatDate(ticket.paidAt)} Uhr
              {ticket.paidBy && ` von ${ticket.paidBy}`}
            </p>
          )}
        </div>
      </div>

      {/* Section 2: Notes */}
      {ticket.notes && (
        <div className="border border-border rounded-md p-4 shadow-sm">
          <h1 className="text-2xl font-bold mb-2">Notizen</h1>
          <p className="text-muted-foreground whitespace-pre-wrap">{ticket.notes}</p>
        </div>
      )}
    </div>
  );
}
