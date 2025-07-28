"use client";

import { DialogClose, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import FormInput from "../fields/Input";
import { Button } from "@/components/ui/button";
import { createTicketSchema } from "@/schemas/ticket";
import { createTicketTypeAction } from "@/actions/ticket";
import { useForm } from "react-hook-form";

const CreateTicketForm = ({ eventId }: { eventId: string }) => {
  const form = useForm<z.infer<typeof createTicketSchema>>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      eventId,
      title: "",
      price: 0,
    },
  });

  const onSubmit = async (values: z.infer<typeof createTicketSchema>) => {
    await createTicketTypeAction(values);
  };

  return (
    <>
      <DialogTitle>Tickettypen erstellen</DialogTitle>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormInput name="title" label="Ticket-Typ" placeholder="" />
          <FormInput type="number" name="price" label="Preis" placeholder="" />
          <div className="flex gap-4">
            <DialogClose asChild>
              <Button variant="outline" className="flex-1">
                Abbrechen
              </Button>
            </DialogClose>
            <Button className="flex-1" type="submit">
              Erstellen
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
};

export default CreateTicketForm;
