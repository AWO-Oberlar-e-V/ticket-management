"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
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
import { isGrownUp } from "@/lib/age";
import { makeIndependentCustomer, createCustomer, updateCustomer, updateChild } from "@/lib/actions/customers";
import type { Customer } from "@/lib/generated/prisma";
import { childSchema, createCustomerSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { FormField } from "../form-field";

const isoDate = (date: Date | string | null | undefined) =>
  date ? new Date(date).toISOString().slice(0, 10) : "";

/**
 * The one customer form: used on the customer pages (create and edit) and for
 * quick creation during a ticket sale or a waiting-list entry, so all places
 * ask for the same fields.
 */
/** The earliest birth date a child may have today. */
const youngestAdultDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 18);
  date.setDate(date.getDate() + 1);
  return isoDate(date);
};

/** Edit window for a child: only name and birth date, the rest comes from the adult. */
function ChildForm({
  customer,
  onSuccessAction,
  className,
}: {
  customer: Customer;
  onSuccessAction?: (open: boolean) => void;
  className?: string;
}) {
  const form = useForm<z.infer<typeof childSchema>>({
    resolver: zodResolver(childSchema),
    defaultValues: {
      firstName: customer.firstName,
      lastName: customer.lastName,
      birthDate: isoDate(customer.birthDate),
    },
  });

  const onSubmit = async (data: z.infer<typeof childSchema>) => {
    const result = await updateChild(customer.id, data);
    if (result.success) {
      toast.success("Kind gespeichert");
      onSuccessAction?.(false);
    } else {
      toast.error(result.error || "Ein Fehler ist aufgetreten");
    }
  };

  return (
    <DialogContent className={className}>
      <DialogHeader>
        <DialogTitle>Kind bearbeiten</DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(event) => {
          event.stopPropagation();
          void form.handleSubmit(onSubmit)(event);
        }}
      >
        <FieldGroup>
          <FormField control={form.control} name="firstName" label="Vorname" type="input" />
          <FormField control={form.control} name="lastName" label="Nachname" type="input" />
          <FormField control={form.control} name="birthDate" label="Geburtsdatum" type="input" inputProps={{ type: "date" }} />
        </FieldGroup>
        <p className="mt-4 text-sm text-muted-foreground">
          Telefon, Notfallkontakt, Mobilitätshilfe und Mitgliedschaft kommen vom Erwachsenen.
        </p>
        <DialogFooter className="mt-8">
          <Button asChild variant="secondary">
            <DialogClose>Abbrechen</DialogClose>
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Speichern
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/**
 * Chooses the form: adults get the full one (including their children),
 * a child only its own data.
 */
export function CustomerForm(props: Parameters<typeof AdultForm>[0]) {
  if (props.customer?.parentId) {
    return (
      <ChildForm customer={props.customer} onSuccessAction={props.onSuccessAction} className={props.className} />
    );
  }
  return <AdultForm {...props} />;
}

function AdultForm({
  onSuccessAction: setOpen,
  onCreated,
  customer,
  className,
}: {
  onSuccessAction?: (open: boolean) => void;
  className?: string;
  /** Called with the new customer's id after creating one. */
  onCreated?: (customerId: string) => void;
  customer?: Customer & { children?: Customer[] };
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
          children: (customer.children ?? []).map((child) => ({
            childId: child.id,
            firstName: child.firstName,
            lastName: child.lastName,
            birthDate: isoDate(child.birthDate),
          })),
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
      children: [],
    },
  });
  const childFields = useFieldArray({ control: form.control, name: "children" });

  // Takes effect at once, so it asks for a second click.
  const [confirmChildId, setConfirmChildId] = useState<string>();
  const makeIndependent = async (childId: string, index: number) => {
    if (confirmChildId !== childId) {
      setConfirmChildId(childId);
      return;
    }
    const result = await makeIndependentCustomer(childId);
    if (result.success) {
      childFields.remove(index);
      toast.success("Als eigenständiger Kunde angelegt");
    } else {
      toast.error(result.error || "Ein Fehler ist aufgetreten");
    }
    setConfirmChildId(undefined);
  };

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
    <DialogContent className={cn("max-h-[90vh] overflow-y-auto", className)}>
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
        <section className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Kinder</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                childFields.append({ firstName: "", lastName: form.getValues("lastName"), birthDate: "" })
              }
            >
              Kind hinzufügen
            </Button>
          </div>
          {childFields.fields.map((field, index) => (
            <div key={field.id} className="space-y-3 rounded-md border p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField control={form.control} name={`children.${index}.firstName`} label="Vorname" type="input" />
                <FormField control={form.control} name={`children.${index}.lastName`} label="Nachname" type="input" />
              </div>
              <FormField
                control={form.control}
                name={`children.${index}.birthDate`}
                label="Geburtsdatum"
                type="input"
                inputProps={
                  field.childId ? { type: "date" } : { type: "date", min: youngestAdultDate(), max: isoDate(new Date()) }
                }
              />
              {field.childId && field.birthDate && isGrownUp(field.birthDate) && (
                <p className="text-sm text-muted-foreground">18 Jahre alt: inaktiv und nicht mehr auswählbar.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => childFields.remove(index)}>
                  Kind entfernen
                </Button>
                {field.childId && field.birthDate && isGrownUp(field.birthDate) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => makeIndependent(field.childId as string, index)}
                  >
                    {confirmChildId === field.childId ? "Wirklich anlegen?" : "Als eigenständigen Kunden anlegen"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </section>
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
