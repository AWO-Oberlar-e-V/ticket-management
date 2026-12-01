import { CalendarFold, Clock, House } from "lucide-react";
import { AddToWaitingListDialog } from "@/components/event/add-to-waiting-list-dialog";
import { EditEventDialog } from "@/components/event/edit-event-dialog";
import { ExportPdfDialog } from "@/components/event/export-pdf-dialog";
import { RefundedTicketsTable } from "@/components/event/refunded-tickets-table";
import { SellTicketDialog } from "@/components/event/sell-ticket-dialog";
import { SoldTicketsTable } from "@/components/event/sold-tickets-table";
import { WaitingListTable } from "@/components/event/waiting-list-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getEventById } from "@/lib/actions/events";
import { isAdmin } from "@/lib/auth";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getEventById(id);
  const admin = await isAdmin();

  if (!event) {
    return <div>Event not found</div>;
  }

  const ticketTypes = [...event.ticketTypes].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {/* Section 1: Event details (left) and ticket types (right) */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-semibold">{event.title}</h2>
                {event.bus && <Badge variant="secondary">Busfahrt</Badge>}
              </div>
              <div className="flex gap-2">
                <ExportPdfDialog event={event} />
                <EditEventDialog event={event} />
              </div>
            </div>
            <p className="text-muted-foreground mb-4">{event.description}</p>
            <div className="space-y-2">
              <p className="flex items-center gap-2">
                <span>
                  <House className="size-4" />
                </span>
                {event.location}
              </p>
              <p className="flex items-center gap-2">
                <span>
                  <CalendarFold className="size-4" />
                </span>
                {event.date.toLocaleDateString("de-DE")}
              </p>
              <p className="flex items-center gap-2">
                <span>
                  <Clock className="size-4" />
                </span>
                {event.time}
              </p>
              <p className="text-sm text-muted-foreground">
                Kapazität: {event.soldTicketsCount} / {event.maxTickets} Tickets
                verkauft ({event.remainingCapacity} verfügbar)
              </p>
            </div>
          </div>

          <div className="md:border-l md:pl-6">
            <h2 className="text-lg font-semibold mb-2">Ticket-Typen</h2>
            {ticketTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Noch keine Tickettypen angelegt.
              </p>
            ) : (
              <ul className="divide-y rounded-md border">
                {ticketTypes.map((type) => (
                  <li
                    key={type.id}
                    className="flex items-center justify-between px-3 py-2"
                  >
                    <span className="font-medium">{type.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {type.price.toFixed(2)} €
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              Gesamtanzahl Tickets:{" "}
              <span className="font-medium text-foreground">
                {event.maxTickets}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Sold Tickets */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Verkaufte Tickets</h1>
          <SellTicketDialog event={event}>
            <Button>Ticket verkaufen</Button>
          </SellTicketDialog>
        </div>
        <SoldTicketsTable
          tickets={event.tickets}
          eventId={event.id}
          eventTitle={event.title}
          eventDate={event.date}
          waitingList={event.waitingLists}
          isBusTour={event.bus}
          ticketTypes={event.ticketTypes}
          isAdmin={admin}
        />
      </div>

      {/* Section 3: Waiting List */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Warteliste</h1>
          <AddToWaitingListDialog
            eventId={event.id}
            isBusTour={event.bus}
            ticketTypes={event.ticketTypes}
          >
            <Button variant="outline">Zur Warteliste hinzufügen</Button>
          </AddToWaitingListDialog>
        </div>
        <WaitingListTable
          entries={event.waitingLists}
          eventId={event.id}
          isBusTour={event.bus}
          ticketTypes={event.ticketTypes}
        />
      </div>

      {/* Section 4: Refunded Tickets */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">Rückerstattungen</h1>
            {event.refundedTickets.filter((r) => r.status === "pending")
              .length > 0 && (
              <Badge variant="secondary">
                {
                  event.refundedTickets.filter((r) => r.status === "pending")
                    .length
                }{" "}
                ausstehend
              </Badge>
            )}
          </div>
        </div>
        <RefundedTicketsTable
          refundedTickets={event.refundedTickets}
          eventId={event.id}
        />
      </div>
    </div>
  );
}
