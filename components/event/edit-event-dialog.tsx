"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import EditEventForm from "./edit-event-form";

type Event = {
  id: string;
  title: string;
  description: string;
  date: Date;
  time: string;
  location: string;
  maxTickets: number;
  bus: boolean;
  image?: { updatedAt: Date } | null;
  ticketTypes?: {
    id: string;
    name: string;
    price: number;
    category: string;
    eventId: string;
    order: number;
  }[];
};

export function EditEventDialog({ event, canBeBus }: { event: Event; canBeBus: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="h-4 w-4 mr-1" />
          Bearbeiten
        </Button>
      </DialogTrigger>
      <EditEventForm event={event} canBeBus={canBeBus} onSuccessAction={setOpen} />
    </Dialog>
  );
}
