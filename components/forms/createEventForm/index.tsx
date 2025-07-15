import { DialogClose, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormInput from "../fields/Input";
import { Button } from "@/components/ui/button";
import { createEventSchema } from "@/schemas/event";
import { useUser } from "@clerk/nextjs";
import { creatEventAction } from "@/actions/events";
import DatePicker from "../fields/DatePicker";
import TimePicker from "../fields/TimePicker";

const CreateEventForm = () => {
  const user = useUser();

  const userName =
    (user.user && user.user.firstName + " " + user.user.lastName) ||
    "Unbekannt";

  const form = useForm<z.infer<typeof createEventSchema>>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: "",
      created_by: userName,
      date: new Date(),
      time: "18:00",
      place: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof createEventSchema>) => {
    await creatEventAction(values);
  };

  return (
    <>
      <DialogTitle>Veranstaltung erstellen</DialogTitle>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormInput name="title" label="Titel" placeholder="" />
          <FormInput name="place" label="Ort" placeholder="" />
          <div className="flex gap-4">
            <DatePicker />
            <TimePicker />
          </div>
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

export default CreateEventForm;
