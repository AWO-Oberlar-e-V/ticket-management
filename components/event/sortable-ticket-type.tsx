"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Edit, Euro, GripVertical } from "lucide-react";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { DeleteTicketTypeButton } from "./delete-ticket-type-button";
import EditTicketForm from "./edit-ticket-form";
import { TicketDialog } from "./ticket-dialog";

type SerializedTicketType = {
	id: string;
	name: string;
	price: number;
	category: string;
	eventId: string;
	order: number;
};

export default function SortableTicketType({ type }: { type: SerializedTicketType }) {
	const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: type.id });
	const admin = useIsAdmin();

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<div ref={setNodeRef} style={style} {...attributes}>
			<div key={type.id} className="mt-4 flex items-center gap-2 border border-border rounded-md p-4">
				<button type="button" className="cursor-grab touch-none" {...listeners}>
					<GripVertical className="size-4 text-muted-foreground" />
				</button>
				<h2>{type.name}</h2>
				{type.category === "child" && <Badge variant="outline">Kind</Badge>}
				<p className="flex gap-1 items-center">
					<span>
						<Euro className="size-4" />
					</span>
					{type.price.valueOf()}
				</p>
				<div className="ml-auto flex gap-2">
					<TicketDialog
						trigger={
							<Button variant="outline" size="icon">
								<Edit className="size-4" />
							</Button>
						}
					>
						<EditTicketForm ticketType={type} />
					</TicketDialog>
					{admin && (
						<DeleteTicketTypeButton ticketTypeId={type.id} ticketTypeName={type.name} eventId={type.eventId} />
					)}
				</div>
			</div>
		</div>
	);
}
