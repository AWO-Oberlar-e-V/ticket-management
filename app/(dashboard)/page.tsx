import { Calendar, Ticket, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCustomers } from "@/lib/actions/customers";
import { getEvents } from "@/lib/actions/events";

export default async function DashboardPage() {
  const [events, customers] = await Promise.all([getEvents(), getCustomers()]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingEvents = events
    .filter((e) => new Date(e.date) >= today)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const totalTicketsSold = events.reduce((sum, e) => sum + e.soldTickets, 0);
  const totalCapacity = events.reduce((sum, e) => sum + e.maxTickets, 0);
  const memberCount = customers.filter((c) => c.isMember).length;
  const utilization = totalCapacity > 0 ? Math.round((totalTicketsSold / totalCapacity) * 100) : 0;

  const dateFormatter = new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Übersicht über Veranstaltungen, Kunden und Tickets</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Veranstaltungen</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{events.length}</div>
            <p className="text-xs text-muted-foreground">
              {upcomingEvents.length} bevorstehend · {events.length - upcomingEvents.length} vergangen
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kunden</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customers.length}</div>
            <p className="text-xs text-muted-foreground">davon {memberCount} Mitglieder</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verkaufte Tickets</CardTitle>
            <Ticket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTicketsSold}</div>
            <p className="text-xs text-muted-foreground">von {totalCapacity} Plätzen</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Auslastung</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{utilization}%</div>
            <p className="text-xs text-muted-foreground">der Gesamtkapazität</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>Bevorstehende Veranstaltungen</CardTitle>
            <CardDescription>Die nächsten geplanten Veranstaltungen</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/veranstaltungen">Alle anzeigen</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {upcomingEvents.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Keine bevorstehenden Veranstaltungen</p>
          ) : (
            <ul className="divide-y">
              {upcomingEvents.slice(0, 5).map((event) => {
                const remaining = event.maxTickets - event.soldTickets;
                const soldOut = remaining <= 0;
                return (
                  <li key={event.id}>
                    <Link
                      href={`/veranstaltungen/${event.id}`}
                      className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-medium">{event.title}</p>
                          {event.bus && <Badge variant="secondary">Busfahrt</Badge>}
                        </div>
                        <p className="truncate text-sm text-muted-foreground">
                          {dateFormatter.format(new Date(event.date))}
                          {event.time ? ` · ${event.time}` : ""}
                          {event.location ? ` · ${event.location}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-medium">
                          {event.soldTickets} / {event.maxTickets}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {soldOut ? "Ausverkauft" : `${remaining} verfügbar`}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
