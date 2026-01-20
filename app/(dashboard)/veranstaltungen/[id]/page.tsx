import { BusFront, CalendarFold, Clock, House } from "lucide-react";
import { BuyTicketDialog } from "@/components/event/buy-ticket-dialog";
import CreateTicketForm from "@/components/event/create-ticket-form";
import EventTicketsTable from "@/components/event/event-tickets-table";
import { TicketDialog } from "@/components/event/ticket-dialog";
import TicketTypes from "@/components/event/ticket-types";
import { getCustomers } from "@/lib/actions/customers";
import { getEventById, getEventTickets } from "@/lib/actions/events";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [event, customers, tickets] = await Promise.all([getEventById(id), getCustomers(), getEventTickets(id)]);

	if (!event) {
		return <div>Event not found</div>;
	}

	return (
		<div className="flex flex-col gap-4 w-full">
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				{/* Left Side - Event Details */}
				<div className="border border-border rounded-md p-4 shadow-sm">
					<h2 className="text-2xl font-semibold flex gap-2 mb-4 items-center">
						{event.bus ? <BusFront className="size-8" /> : <House className="size-8" />}
						{event.title}
					</h2>
					<div className="ml-2">
						<p className="flex items-center gap-2">
							<span>{event.bus ? <BusFront className="size-4" /> : <House className="size-4" />}</span>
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
				</div>
				{/* Right Side - Ticket Types */}
				<div className="border border-border rounded-md p-4 shadow-sm relative">
					<h2 className="text-2xl font-bold absolute top-5">Tickettypen</h2>
					<TicketDialog title="Neuer Tickettyp">
						<CreateTicketForm eventId={event.id} />
					</TicketDialog>
					<TicketTypes types={event.ticketTypes} />
				</div>
			</div>
			{/* Bottom - Sold Tickets Table */}
			<div className="border border-border rounded-md p-4 shadow-sm">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-2xl font-bold">Verkaufte Tickets</h2>
					<BuyTicketDialog
						eventId={event.id}
						ticketTypes={event.ticketTypes}
						customers={customers.map((c) => ({
							id: c.id,
							firstName: c.firstName,
							lastName: c.lastName,
							email: c.email,
							tickets: c.tickets,
							waitingList: c.waitingLists,
						}))}
					/>
				</div>
				<EventTicketsTable tickets={tickets} />
			</div>
		</div>
	);
}
