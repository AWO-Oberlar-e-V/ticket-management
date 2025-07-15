import { DialogClose, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import FormInput from "../fields/Input";
import { Button } from "@/components/ui/button";
import FormSelect from "../fields/Select";
import FormCheckbox from "../fields/Checkbox";
import { createCustomerSchema } from "@/schemas/customer";
import { createCustomerAction } from "@/actions/customer";

const CreateCustomerForm = () => {
  const form = useForm<z.infer<typeof createCustomerSchema>>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      telephone: "",
      emergency_contact: "",
      is_member: false,
      mobility_aid: "none",
    },
  });

  const onSubmit = async (values: z.infer<typeof createCustomerSchema>) => {
    await createCustomerAction(values);
  };

  return (
    <>
      <DialogTitle>Kunde erstellen</DialogTitle>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormInput name="first_name" label="Vorname" placeholder="Max" />
          <FormInput
            name="last_name"
            label="Nachname"
            placeholder="Mustermann"
          />
          <FormInput
            name="telephone"
            label="Telefon"
            placeholder="+49-123456789"
            type="tel"
          />
          <FormInput
            name="emergency_contact"
            label="Notfallkontakt"
            placeholder="+49-123456789"
            type="tel"
          />
          <FormSelect name="mobility_aid" label="Mobilitätshilfe" />
          <FormCheckbox name="is_member" label="AWO-Mitglied" />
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

export default CreateCustomerForm;
