"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { createCustomer, updateCustomer } from "@/lib/actions/customers";
import type { Customer } from "@/lib/generated/prisma";
import { createCustomerSchema } from "@/lib/schemas";
import { FormField } from "../form-field";

/**
 * The one customer form: used on the customer pages (create and edit) and for
 * quick creation during a ticket sale or a waiting-list entry, so all places
 * ask for the same fields.
 */
export function CustomerForm({
  onSuccessAction: setOpen,
  onCreated,
  customer,
  className,
}: {
  onSuccessAction?: (open: boolean) => void;
  className?: string;
  /** Called with the new customer's id after creating one. */
  onCreated?: (customerId: string) => void;
  customer?: Customer;
}) {
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = Boolean(customer);

  const form = useForm<z.infer<typeof createCustomerSchema>>({
    resolver: zodResolver(createCustomerSchema),
    values: customer
      ? {
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email ?? "",
          phone: customer.phone,
          emergencyContact: customer.emergencyContact,
          isMember: customer.isMember,
          mobilityAid: customer.mobilityAid,
        }
      : undefined,
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      emergencyContact: "",
      phone: "",
      isMember: false,
      mobilityAid: "NONE",
    },
  });

  const onSubmit = async (data: z.infer<typeof createCustomerSchema>) => {
    setIsSubmitting(true);

    const result = !customer
      ? await createCustomer(data)
      : await updateCustomer(customer.id, data);

    if (result.success) {
      toast.success(
        isEdit
          ? "Kunde erfolgreich aktualisiert!"
          : "Kunde erfolgreich erstellt!",
      );
      if (!isEdit && result.customer) onCreated?.(result.customer.id);
      setOpenRef.current?.(false);
      form.reset();
    } else {
      toast.error(result.error || "Ein Fehler ist aufgetreten");
    }

    setIsSubmitting(false);
  };

  return (
    <DialogContent className={className}>
      <DialogHeader>
        <DialogTitle>
          {isEdit ? "Kunden bearbeiten" : "Neuen Kunden erstellen"}
        </DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(event) => {
          // The form can sit inside another form's React tree (a ticket sale). Keep
          // its submit from reaching the outer form.
          event.stopPropagation();
          void form.handleSubmit(onSubmit)(event);
        }}
      >
        <FieldGroup>
          <FormField
            control={form.control}
            name="firstName"
            label="Vorname"
            type="input"
            inputProps={{ placeholder: "Vorname eingeben" }}
          />
          <FormField
            control={form.control}
            name="lastName"
            label="Nachname"
            type="input"
            inputProps={{ placeholder: "Nachname eingeben" }}
          />
          <FormField
            control={form.control}
            name="email"
            label="E-Mail (optional)"
            type="input"
            inputProps={{ placeholder: "E-Mail eingeben", type: "email" }}
          />
          <FormField
            control={form.control}
            name="phone"
            label="Handynummer"
            type="input"
            inputProps={{ placeholder: "Handynummer eingeben", type: "tel" }}
          />
          <FormField
            control={form.control}
            name="emergencyContact"
            label="Notfallkontakt"
            type="input"
            inputProps={{ placeholder: "Notfallkontakt eingeben" }}
          />
          <FormField
            control={form.control}
            name="mobilityAid"
            label="Mobilitätshilfe"
            type="select"
            selectOptions={[
              { value: "NONE", label: "Keine" },
              { value: "WHEELCHAIR", label: "Rollstuhl" },
              { value: "WALKER", label: "Rollator" },
              { value: "OTHER", label: "Andere" },
            ]}
          />
          <FormField
            control={form.control}
            name="isMember"
            label="Mitgliedschaft in der AWO"
            type="checkbox"
          />
        </FieldGroup>
        <DialogFooter className="mt-8">
          <Button asChild variant="secondary" disabled={isSubmitting}>
            <DialogClose>Abbrechen</DialogClose>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Wird gespeichert..."
              : isEdit
                ? "Speichern"
                : "Kunden erstellen"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
