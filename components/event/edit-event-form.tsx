"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { updateEvent } from "@/lib/actions/events";
import { updateEventSchema } from "@/lib/schemas";

type Event = {
  id: string;
  title: string;
  description: string;
  date: Date;
  time: string;
  location: string;
  maxTickets: number;
  bus: boolean;
};

export default function EditEventForm({
  event,
  onSuccessAction: setOpen,
}: {
  event: Event;
  onSuccessAction: (isOpen: boolean) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const onSubmit = async (data: z.infer<typeof updateEventSchema>) => {
    setIsSubmitting(true);

    const result = await updateEvent(event.id, data);

    if (result.success) {
      toast.success("Veranstaltung erfolgreich aktualisiert!");
      setOpen(false);
    } else {
      toast.error(result.error || "Ein Fehler ist aufgetreten");
    }

    setIsSubmitting(false);
  };

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Veranstaltung bearbeiten</DialogTitle>
      </DialogHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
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
          <FormField control={form.control} name="date" label="Datum" type="input" inputProps={{ type: "date" }} />
          <FormField control={form.control} name="time" label="Uhrzeit" type="input" inputProps={{ type: "time" }} />
          <FormField
            control={form.control}
            name="location"
            label="Ort"
            type="input"
            inputProps={{ placeholder: "Veranstaltungsort" }}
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
          <FormField control={form.control} name="bus" label="Busfahrt" type="checkbox" />
        </FieldGroup>

        <Separator className="my-6" />

        <p className="text-sm text-muted-foreground">
          Hinweis: Tickettypen können nicht über dieses Formular bearbeitet werden. Verwenden Sie die
          Tickettypen-Verwaltung auf der Veranstaltungsseite.
        </p>

        <DialogFooter className="mt-8">
          <Button asChild variant="secondary" disabled={isSubmitting}>
            <DialogClose>Abbrechen</DialogClose>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Wird gespeichert..." : "Änderungen speichern"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
