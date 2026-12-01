import { UpcomingEventsCard } from "@/components/dashboard/upcoming-events-card";
import { getUpcomingEventsOverview } from "@/lib/actions/events";

export default async function DashboardPage() {
  const events = await getUpcomingEventsOverview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Übersicht über die kommenden Veranstaltungen
        </p>
      </div>

      <UpcomingEventsCard events={events} />
    </div>
  );
}
