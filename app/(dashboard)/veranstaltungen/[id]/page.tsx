import { CalendarFold, Clock, House } from "lucide-react";
import CreateTicketForm from "@/components/event/create-ticket-form";
import { TicketDialog } from "@/components/event/ticket-dialog";
import TicketTypes from "@/components/event/ticket-types";
import { getEventById } from "@/lib/actions/events";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const event = await getEventById(id);

	if (!event) {
		return <div>Event not found</div>;
	}

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
			{/* Left Side */}
			<div className="border border-border rounded-md p-4 shadow-sm">
				<h2 className="text-2xl font-semibold">{event.title}</h2>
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
			</div>
			{/* Right Side */}
			<div className="border border-border rounded-md p-4 shadow-sm relative">
				<h1 className="text-2xl font-bold absolute top-5">Tickets</h1>
				<TicketDialog title="Neues Ticket erstellen">
					<CreateTicketForm eventId={event.id} />
				</TicketDialog>
				<TicketTypes types={event.ticketTypes} />
			</div>
		</div>
	);
}
