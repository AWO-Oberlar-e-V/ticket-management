"use client";

import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { updateTicketTypeOrderAction } from "@/lib/actions/tickets";

type SerializedTicketType = {
	id: string;
	name: string;
	price: number;
	category: string;
	eventId: string;
	order: number;
};

const SortableTicketType = dynamic(() => import("@/components/event/sortable-ticket-type"), {
	ssr: false,
});

export default function TicketTypes({ types }: { types: SerializedTicketType[] }) {
	const [ticketTypes, setTicketTypes] = useState(types.sort((a, b) => a.order - b.order));

	// Sync state when props change (e.g., after revalidatePath)
	useEffect(() => {
		setTicketTypes(types.sort((a, b) => a.order - b.order));
	}, [types]);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const handleDragEnd = async (event: DragEndEvent) => {
		const { active, over } = event;

		if (over && active.id !== over.id) {
			const oldIndex = ticketTypes.findIndex((type) => type.id === active.id);
			const newIndex = ticketTypes.findIndex((type) => type.id === over.id);

			const newOrder = arrayMove(ticketTypes, oldIndex, newIndex);
			setTicketTypes(newOrder);

			const updates = newOrder.map((type, index) => ({
				id: type.id,
				order: index,
			}));

			await updateTicketTypeOrderAction(updates);
		}
	};

	return (
		<DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
			<SortableContext items={ticketTypes} strategy={verticalListSortingStrategy}>
				{ticketTypes.map((type) => {
					return <SortableTicketType key={type.id} type={type} />;
				})}
			</SortableContext>
		</DndContext>
	);
}
