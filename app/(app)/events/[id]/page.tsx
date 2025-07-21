import CreateTicketForm from "@/components/forms/createTicketForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import prisma from "@/lib/prisma";
import {
  CalendarFold,
  Clock,
  Edit,
  Euro,
  House,
  Minus,
  Plus,
  Tag,
} from "lucide-react";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await prisma.event.findUnique({
    where: {
      id,
    },
    include: {
      tickets: true,
    },
  });
  if (!event) {
    return <div>Event konnte nicht gefunden werden</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      {/* Left Side */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <h2 className="text-2xl font-semibold">{event.title}</h2>
        <p className="flex items-center gap-2">
          <span>
            <House className="size-4" />
          </span>
          {event.place}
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

      {/* Right Side */}
      <div className="border border-border rounded-md p-4 shadow-sm">
        <h1 className="text-2xl font-bold">Tickets</h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="block ml-auto">Neues Ticket erstellen</Button>
          </DialogTrigger>
          <DialogContent>
            <CreateTicketForm eventId={event.id} />
          </DialogContent>
        </Dialog>
        {event.tickets.map((ticket) => {
          return (
            <div
              key={ticket.id}
              className="mt-4 flex items-center gap-2 border border-border rounded-md p-4"
            >
              <h2>{ticket.type}</h2>
              <p className="flex gap-1 items-center">
                <span>
                  <Euro className="size-4" />
                </span>
                {ticket.price}
              </p>
              <div className="ml-auto flex gap-2">
                <Button variant="outline" className="flex-1">
                  <Edit className="size-4" />
                </Button>
                <Button variant="outline" className="flex-1">
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
