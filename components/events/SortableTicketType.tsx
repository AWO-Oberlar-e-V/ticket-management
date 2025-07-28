"use client";

import { TicketType } from "@/prisma/generated";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Edit, Euro } from "lucide-react";
import { Button } from "../ui/button";
import TicketQuantityControls from "../forms/addTicketForm";

export default function SortableTicketType({ type }: { type: TicketType }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: type.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <div
        key={type.id}
        className="mt-4 flex items-center gap-2 border border-border rounded-md p-4"
      >
        <h2>{type.title}</h2>
        <p className="flex gap-1 items-center">
          <span>
            <Euro className="size-4" />
          </span>
          {type.price}
        </p>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" className="flex-1">
            <Edit className="size-4" />
          </Button>
          <TicketQuantityControls />
        </div>
      </div>
    </div>
  );
}
