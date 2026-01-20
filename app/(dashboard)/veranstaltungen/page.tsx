import { EventsTable } from "@/components/event/events-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getEvents } from "@/lib/actions/events";
import { EventDialog } from "../../../components/event/event-dialog";

export default async function EventsPage() {
	const events = await getEvents();

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Veranstaltungen</h1>
					<p className="text-muted-foreground">Verwalten Sie Ihre Veranstaltungen und Tickets</p>
				</div>
				<EventDialog />
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Veranstaltungsliste</CardTitle>
					<CardDescription>Eine Übersicht aller geplanten Veranstaltungen</CardDescription>
				</CardHeader>
				<CardContent>
					<EventsTable data={events} />
				</CardContent>
			</Card>
		</div>
	);
}
