"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import CreateTicketForm from "@/components/event/create-ticket-form";
import { TicketDialog } from "@/components/event/ticket-dialog";
import {
  EventImageField,
  type ImageChange,
  submitEventImage,
} from "@/components/event/event-image-field";
import { EventTypeToggle } from "@/components/event/event-type-toggle";
import TicketTypes from "@/components/event/ticket-types";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { updateEvent } from "@/lib/actions/events";
import { updateEventSchema } from "@/lib/schemas";

type TicketTypeRow = {
  id: string;
  name: string;
  price: number;
  category: string;
  eventId: string;
  order: number;
};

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
  ticketTypes?: TicketTypeRow[];
};

const FORM_ID = "edit-event-form";

export default function EditEventForm({
  event,
  onSuccessAction: setOpen,
  canBeBus,
}: {
  event: Event;
  /** False while any customer holds more than one ticket. */
  canBeBus: boolean;
  onSuccessAction: (isOpen: boolean) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [image, setImage] = useState<ImageChange>(undefined);

  const isAdmin = useIsAdmin();

  const form = useForm<z.infer<typeof updateEventSchema>>({
    resolver: zodResolver(updateEventSchema),
    defaultValues: {
      title: event.title,
      description: event.description,
      date: event.date.toISOString().split("T")[0],
      time: event.time,
      location: event.location,
      maxTickets: event.maxTickets.toString(),
      bus: event.bus,
    },
  });

  const isBus = form.watch("bus");

  const onSubmit = async (data: z.infer<typeof updateEventSchema>) => {
    setIsSubmitting(true);

    const result = await updateEvent(event.id, data);

    if (result.success) {
      await submitEventImage(event.id, image);
      toast.success("Veranstaltung erfolgreich aktualisiert!");
      setOpen(false);
    } else {
      toast.error(result.error || "Ein Fehler ist aufgetreten");
    }

    setIsSubmitting(false);
  };

  return (
    <DialogContent>
      {/* Only this part scrolls, so the buttons stay visible (and may sit outside). */}
      <div className="-mx-2 max-h-[calc(90vh-8rem)] min-w-0 overflow-y-auto px-2 lg:max-h-[calc(90vh-3rem)]">
      <DialogHeader className="mb-4">
        <DialogTitle>Veranstaltung bearbeiten</DialogTitle>
      </DialogHeader>

      {/* Event fields and total ticket count. The ticket types below are saved
          immediately, so they stay outside this form (forms cannot be nested). */}
      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
        <EventTypeToggle
          isBus={isBus}
          onChange={(bus) => form.setValue("bus", bus)}
          busDisabled={!event.bus && !canBeBus}
        />
        <FieldGroup>
          <FormField
            control={form.control}
            name="title"
            label="Titel"
            type="input"
            inputProps={{ placeholder: "Titel der Veranstaltung" }}
          />
          <FormField
            control={form.control}
            name="description"
            label="Beschreibung"
            type="textarea"
            textareaProps={{
              placeholder: "Beschreibung der Veranstaltung",
              rows: 4,
            }}
          />
          <FormField
            control={form.control}
            name="date"
            label="Datum"
            type="input"
            inputProps={{ type: "date" }}
          />
          <FormField
            control={form.control}
            name="time"
            label="Uhrzeit"
            type="input"
            inputProps={{ type: "time" }}
          />
          <FormField
            control={form.control}
            name="location"
            label={isBus ? "Abfahrtsort" : "Ort"}
            type="input"
            inputProps={{
              placeholder: isBus ? "z.B. Oberlarer Platz" : "Veranstaltungsort",
            }}
          />
          {isAdmin && (
            <FormField
              control={form.control}
              name="maxTickets"
              label="Gesamtanzahl Tickets"
              type="input"
              inputProps={{
                placeholder: "Gesamtanzahl verfügbarer Tickets",
                type: "number",
                min: "1",
              }}
            />
          )}
          <EventImageField
            currentUrl={
              event.image
                ? `/api/event-image/${event.id}?v=${event.image.updatedAt.getTime()}`
                : undefined
            }
            onChange={setImage}
          />
        </FieldGroup>
      </form>

      <Separator className="my-6" />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Tickettypen</h3>
          {isAdmin && (
            <TicketDialog title="Neuer Tickettyp">
              <CreateTicketForm eventId={event.id} />
            </TicketDialog>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Tickettypen werden sofort gespeichert. Die Reihenfolge lässt sich mit
          dem Griff ändern.
        </p>
        <TicketTypes types={event.ticketTypes ?? []} />
      </section>

      </div>

      {/* Large screens: floating to the right of the window. Otherwise: below. */}
      <DialogFooter className="lg:absolute lg:top-0 lg:left-full lg:ml-3 lg:w-56 lg:flex-col-reverse lg:rounded-lg lg:border lg:bg-background lg:p-3 lg:shadow-lg">
        <Button asChild variant="secondary" disabled={isSubmitting}>
          <DialogClose>Abbrechen</DialogClose>
        </Button>
        <Button type="submit" form={FORM_ID} disabled={isSubmitting}>
          {isSubmitting ? "Wird gespeichert..." : "Änderungen speichern"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
