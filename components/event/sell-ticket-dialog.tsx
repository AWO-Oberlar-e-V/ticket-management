"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import SellTicketForm from "./sell-ticket-form";

type Event = {
	id: string;
	bus: boolean;
	ticketTypes: Array<{
		id: string;
		name: string;
		price: number;
	}>;
	remainingCapacity: number;
};

export function SellTicketDialog({
	children,
	event,
	defaultOpen = false,
}: {
	children: React.ReactNode;
	event: Event;
	defaultOpen?: boolean;
}) {
	const [open, setOpen] = useState(defaultOpen);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Ticket verkaufen</DialogTitle>
				</DialogHeader>
				<SellTicketForm event={event} onSuccessAction={setOpen} />
			</DialogContent>
		</Dialog>
	);
}
