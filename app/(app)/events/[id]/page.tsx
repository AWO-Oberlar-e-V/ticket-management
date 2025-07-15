import prisma from "@/lib/prisma";
import { CalendarFold, Clock, House } from "lucide-react";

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
        {event.tickets.map((ticket) => {
          return (
            <div key={ticket.id} className="flex items-center gap-2">
              <span>
                <House className="size-4" />
              </span>
              {ticket.title}
            </div>
          );
        })}
      </div>
    </div>
  );
}
