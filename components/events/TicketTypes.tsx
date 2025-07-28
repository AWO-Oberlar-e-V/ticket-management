"use client";

import { useState } from "react";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TicketType } from "@/prisma/generated";
import SortableTicketType from "./SortableTicketType";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import { updateTicketTypeOrderAction } from "@/actions/ticket";

export default function TicketTypes({ types }: { types: TicketType[] }) {
  const [ticketTypes, setTicketTypes] = useState(
    types.sort((a, b) => a.order - b.order),
  );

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

      console.log("About to update orders:", updates);
      const result = await updateTicketTypeOrderAction(updates);
      console.log("Update result:", result);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={ticketTypes}
        strategy={verticalListSortingStrategy}
      >
        {ticketTypes.map((type) => {
          return <SortableTicketType key={type.id} type={type} />;
        })}
      </SortableContext>
    </DndContext>
  );
}
