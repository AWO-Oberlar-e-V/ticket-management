import { ArrowLeft, Badge, CalendarIcon, EuroIcon, Mail, Siren, Smartphone, User } from "lucide-react";
import { isInactive } from "@/lib/age";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerDialog } from "@/components/customer/customer-dialog";
import { DeleteCustomerButton } from "@/components/customer/delete-customer-button";
import { PaymentBadge } from "@/components/ticket/payment-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCustomerById } from "@/lib/actions/customers";
import { isAdmin } from "@/lib/auth";
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from "@/lib/utils";

interface CustomerPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function CustomerPage({ params }: CustomerPageProps) {
  const { id } = await params;
  const [customer, admin] = await Promise.all([getCustomerById(id), isAdmin()]);

  console.log(admin);

  if (!customer) {
    notFound();
  }

  // Only count active and pending return tickets (not refunded)
  const activeAndPendingTickets = customer.tickets.filter(
    (ticket) => ticket.status === "active" || ticket.status === "rückgabe"
  );
  const totalSpent = activeAndPendingTickets.reduce((sum, ticket) => sum + Number(ticket.totalPrice), 0);
  const maxTickets = activeAndPendingTickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
  const activeTickets = customer.tickets.filter((ticket) => ticket.status === "active");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/kunden">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Zurück zur Übersicht
          </Button>
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {customer.firstName} {customer.lastName}
            </h1>
            {customer.parent && (
              <p className="mt-1 text-sm">
                {isInactive(customer) ? "Inaktiv (18+)" : "Kind"}
                {customer.birthDate && `, geb. ${customer.birthDate.toLocaleDateString("de-DE", { timeZone: "UTC" })}`}
                {", Erwachsener: "}
                <Link href={`/kunden/${customer.parent.id}`} className="underline">
                  {customer.parent.firstName} {customer.parent.lastName}
                </Link>
              </p>
            )}
            {customer.children.length > 0 && (
              <p className="mt-1 text-sm">
                Kinder:{" "}
                {customer.children.map((child, index) => (
                  <span key={child.id}>
                    {index > 0 && ", "}
                    <Link href={`/kunden/${child.id}`} className="underline">
                      {child.firstName} {child.lastName}
                    </Link>
                    {child.birthDate && ` (geb. ${child.birthDate.toLocaleDateString("de-DE", { timeZone: "UTC" })})`}
                    {isInactive(child) && <span className="text-muted-foreground"> – inaktiv</span>}
                  </span>
                ))}
              </p>
            )}
            <div className="flex items-center gap-4 mt-2 text-muted-foreground">
              <div className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                {customer.email || "-"}
              </div>
              <div className="flex items-center gap-1">
                <Smartphone className="h-4 w-4" />
                {customer.phone}
              </div>
              <div className="flex items-center gap-1">
                <Siren className="h-4 w-4" />
                {customer.emergencyContact}
              </div>
            </div>
          </div>
          {customer.isMember && (
            <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-primary">
              <Badge className="h-5 w-5" />
              <span className="font-medium">Mitglied</span>
            </div>
          )}
          <div className="flex gap-2">
            <CustomerDialog icon={<User />} title="Kundendaten bearbeiten" customer={customer} />
            {admin && (
              <DeleteCustomerButton
                customerId={customer.id}
                customerName={`${customer.firstName} ${customer.lastName}`}
              />
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gekaufte Tickets</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{maxTickets}</div>
            <p className="text-xs text-muted-foreground">{activeTickets.length} aktiv</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gesamtausgaben</CardTitle>
            <EuroIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalSpent)}</div>
            <p className="text-xs text-muted-foreground">
              Durchschnitt: {formatCurrency(maxTickets > 0 ? totalSpent / maxTickets : 0)}
              /Ticket
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Veranstaltungen besucht</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(customer.tickets.map((t) => t.eventId)).size}</div>
            <p className="text-xs text-muted-foreground">Kunde seit {formatDate(customer.createdAt)} Uhr</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Aktive Tickets</CardTitle>
          <CardDescription>Aktuelle und ausstehende Tickets ({customer.tickets.length})</CardDescription>
        </CardHeader>
        <CardContent>
          {customer.tickets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Noch keine Tickets gekauft</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Veranstaltung</TableHead>
                  <TableHead>Datum</TableHead>
                  <TableHead>Ticket-Typ</TableHead>
                  <TableHead>Anzahl</TableHead>
                  <TableHead>Gesamtpreis</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Zahlung</TableHead>
                  <TableHead>Kaufdatum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.tickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                      <Link href={`/veranstaltungen/${ticket.eventId}`} className="font-medium hover:underline">
                        {ticket.event.title}
                      </Link>
                      <div className="text-sm text-muted-foreground">{ticket.event.location}</div>
                    </TableCell>
                    <TableCell>
                      <div>{formatDate(ticket.event.date)}</div>
                      <div className="text-sm text-muted-foreground">{ticket.event.time}</div>
                    </TableCell>
                    <TableCell>{ticket.ticketType.name}</TableCell>
                    <TableCell>{ticket.quantity}</TableCell>
                    <TableCell>{formatCurrency(Number(ticket.totalPrice))}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                          ticket.status === "active"
                            ? "bg-green-50 text-green-700"
                            : ticket.status === "rückgabe"
                              ? "bg-yellow-50 text-yellow-700"
                              : ticket.status === "refunded"
                                ? "bg-gray-50 text-gray-700"
                                : "bg-red-50 text-red-700"
                        }`}
                      >
                        {ticket.status === "active"
                          ? "Aktiv"
                          : ticket.status === "rückgabe"
                            ? "Rückgabe"
                            : ticket.status === "refunded"
                              ? "Erstattet"
                              : "Storniert"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <PaymentBadge paymentStatus={ticket.paymentStatus} paymentMethod={ticket.paymentMethod} />
                    </TableCell>
                    <TableCell>{formatDate(ticket.purchaseDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {customer.refundedTickets && customer.refundedTickets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Erstattete Tickets</CardTitle>
            <CardDescription>Rückerstattete Tickets ({customer.refundedTickets.length})</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Veranstaltung</TableHead>
                  <TableHead>Datum</TableHead>
                  <TableHead>Ticket-Typ</TableHead>
                  <TableHead>Preis</TableHead>
                  <TableHead>Zahlungsart</TableHead>
                  <TableHead>Kaufdatum</TableHead>
                  <TableHead>Rückerstattungsdatum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.refundedTickets.map((refund) => (
                  <TableRow key={refund.id} className="opacity-60">
                    <TableCell>
                      <Link href={`/veranstaltungen/${refund.eventId}`} className="font-medium hover:underline">
                        {refund.event.title}
                      </Link>
                      <div className="text-sm text-muted-foreground">{refund.event.location}</div>
                    </TableCell>
                    <TableCell>
                      <div>{formatDate(refund.event.date)}</div>
                      <div className="text-sm text-muted-foreground">{refund.event.time}</div>
                    </TableCell>
                    <TableCell>{refund.ticketType.name}</TableCell>
                    <TableCell>{formatCurrency(Number(refund.totalPrice))}</TableCell>
                    <TableCell>
                      {refund.paymentMethod ? (
                        PAYMENT_METHOD_LABELS[refund.paymentMethod]
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(refund.originalPurchaseDate)}</TableCell>
                    <TableCell>
                      <div>{formatDate(refund.refundDate)}</div>
                      <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-gray-50 text-gray-700">
                        Erstattet
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
