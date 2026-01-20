"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { deleteTicketTypeAction } from "@/lib/actions/tickets";

interface DeleteTicketTypeButtonProps {
	ticketTypeId: string;
	ticketTypeName: string;
	eventId: string;
}

export function DeleteTicketTypeButton({ ticketTypeId, ticketTypeName, eventId }: DeleteTicketTypeButtonProps) {
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

	const handleDelete = async () => {
		const result = await deleteTicketTypeAction(ticketTypeId, eventId);

		if (result.success) {
			toast.success("Ticket-Typ erfolgreich gelöscht");
		} else {
			toast.error(result.error || "Fehler beim Löschen des Ticket-Typs");
		}
	};

	return (
		<>
			<Button
				variant="outline"
				size="icon"
				onClick={(e) => {
					e.stopPropagation();
					setDeleteDialogOpen(true);
				}}
			>
				<Trash2 className="size-4" />
			</Button>
			<DeleteConfirmationDialog
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
				onConfirm={handleDelete}
				itemName={ticketTypeName}
			/>
		</>
	);
}
