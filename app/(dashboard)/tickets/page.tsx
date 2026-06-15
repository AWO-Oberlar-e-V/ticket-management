import { AllTicketsTable } from "@/components/ticket/all-tickets-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllTickets } from "@/lib/actions/tickets";

export default async function TicketsPage() {
  const tickets = await getAllTickets();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tickets</h1>
        <p className="text-muted-foreground">Übersicht aller verkauften Tickets</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ticketliste</CardTitle>
          <CardDescription>Alle aktiven Tickets über sämtliche Veranstaltungen hinweg</CardDescription>
        </CardHeader>
        <CardContent>
          <AllTicketsTable data={tickets} />
        </CardContent>
      </Card>
    </div>
  );
}
