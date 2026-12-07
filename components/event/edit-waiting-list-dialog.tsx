"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import EditWaitingListForm from "./edit-waiting-list-form";

type TicketType = {
	id: string;
	name: string;
	price: number;
	category?: string;
};

type CurrentTicketType = {
	ticketTypeId: string;
	requestedTickets: number;
};

interface EditWaitingListDialogProps {
	waitingListId: string;
	eventId: string;
	currentTicketTypes: CurrentTicketType[];
	isBusTour: boolean;
	customerName: string;
	customerParentId?: string | null;
	ticketTypes: TicketType[];
	children: React.ReactNode;
}

export function EditWaitingListDialog({
	waitingListId,
	eventId,
	currentTicketTypes,
	isBusTour,
	customerName,
	customerParentId,
	ticketTypes,
	children,
}: EditWaitingListDialogProps) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="sm:max-w-[500px]">
				<DialogHeader>
					<DialogTitle>Wartelisten-Eintrag bearbeiten</DialogTitle>
					<DialogDescription>Ändern Sie die Tickettypen und gewünschte Anzahl.</DialogDescription>
				</DialogHeader>
				<EditWaitingListForm
					waitingListId={waitingListId}
					eventId={eventId}
					currentTicketTypes={currentTicketTypes}
					isBusTour={isBusTour}
					customerName={customerName}
					customerParentId={customerParentId}
					ticketTypes={ticketTypes}
					onSuccessAction={setOpen}
				/>
			</DialogContent>
		</Dialog>
	);
}
