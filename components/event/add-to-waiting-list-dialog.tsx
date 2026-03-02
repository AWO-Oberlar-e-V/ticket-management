"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import AddToWaitingListForm from "./add-to-waiting-list-form";

type TicketType = {
	id: string;
	name: string;
	price: number;
};

interface AddToWaitingListDialogProps {
	children: React.ReactNode;
	eventId: string;
	isBusTour: boolean;
	ticketTypes: TicketType[];
}

export function AddToWaitingListDialog({ children, eventId, isBusTour, ticketTypes }: AddToWaitingListDialogProps) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Zur Warteliste hinzufügen</DialogTitle>
				</DialogHeader>
				<AddToWaitingListForm
					eventId={eventId}
					isBusTour={isBusTour}
					ticketTypes={ticketTypes || []}
					onSuccessAction={setOpen}
				/>
			</DialogContent>
		</Dialog>
	);
}
