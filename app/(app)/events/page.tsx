"use client";
import { getAllEventsAction } from "@/actions/events";
import CreateEventForm from "@/components/forms/createEventForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { Event } from "@/prisma/generated";
import { eventsColumns } from "@/components/events/columns";
import DataTable from "@/components/Table";

const EventsPage = () => {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    const fetchEvents = async () => {
      const events = await getAllEventsAction();

      if (!events) return;

      setEvents(events);
    };
    fetchEvents();
  }, []);
  return (
    <div className="mx-auto container">
      <Dialog>
        <DialogTrigger asChild>
          <Button className="block ml-auto mb-8">
            Veranstaltung erstellen
          </Button>
        </DialogTrigger>
        <DialogContent>
          <CreateEventForm />
        </DialogContent>
      </Dialog>
      <DataTable columns={eventsColumns} data={events} />
    </div>
  );
};

export default EventsPage;
