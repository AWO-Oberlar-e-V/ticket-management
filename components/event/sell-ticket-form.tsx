"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { CustomerCombobox } from "@/components/customer/customer-combobox";
import { QuickCreateCustomerDialog } from "@/components/customer/quick-create-customer-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getCustomersForCombobox } from "@/lib/actions/customers";
import { sellTicket } from "@/lib/actions/tickets";
import { sellTicketSchema } from "@/lib/schemas";
import { typesFor } from "@/lib/ticket-category";

type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  isMember: boolean;
  parentId?: string | null;
};

type TicketType = {
  id: string;
  name: string;
  price: number;
  category: string;
  order?: number;
};

type Event = {
  id: string;
  bus: boolean;
  ticketTypes: TicketType[];
  remainingCapacity: number;
};

interface SellTicketFormProps {
  event: Event;
  onSuccessAction?: (open: boolean) => void;
}

export default function SellTicketForm({ event, onSuccessAction }: SellTicketFormProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadCustomers = async () => {
    const data = await getCustomersForCombobox();
    setCustomers(data);
    return data;
  };

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleCustomerCreated = (customerId: string) => {
    // Reload customers and select the newly created one
    loadCustomers().then((list) => chooseCustomer(customerId, list));
  };

  /** Selecting a person also picks the matching ticket type. */
  const chooseCustomer = (customerId: string, list: Customer[] = customers) => {
    form.setValue("customerId", customerId, { shouldValidate: false });
    form.clearErrors("customerId");
    const customer = list.find((c) => c.id === customerId);
    if (!customer) return;

    // A child is one person: one ticket.
    if (customer.parentId) form.setValue("quantity", 1);

    const category = customer.parentId ? "child" : "adult";
    const current = event.ticketTypes.find((t) => t.id === form.getValues("ticketTypeId"));
    if (current?.category === category) return;

    const match = [...event.ticketTypes]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .find((t) => t.category === category);
    if (match) form.setValue("ticketTypeId", match.id, { shouldValidate: true });
    else if (event.bus || event.ticketTypes.length > 1) form.setValue("ticketTypeId", "");
  };

  const form = useForm<z.infer<typeof sellTicketSchema>>({
    resolver: zodResolver(sellTicketSchema),
    defaultValues: {
      eventId: event.id,
      customerId: "",
      // With exactly one ticket type there is nothing to choose: preselect it.
      ticketTypeId: event.ticketTypes.length === 1 ? event.ticketTypes[0].id : "",
      quantity: event.bus ? 1 : 1,
      soldBy: "",
      notes: "",
    },
  });

  const selectedTicketTypeId = form.watch("ticketTypeId");
  const quantity = form.watch("quantity");
  const selectedCustomerId = form.watch("customerId");
  const buyer = customers.find((c) => c.id === selectedCustomerId);
  const isChild = Boolean(buyer?.parentId);
  // On a bus tour only the types for this person are offered.
  const offeredTypes = typesFor(event.bus, buyer, event.ticketTypes);
  const missingType =
    buyer && (event.bus || isChild) && !event.ticketTypes.some((t) => t.category === (isChild ? "child" : "adult"));

  const selectedTicketType = event.ticketTypes.find((t) => t.id === selectedTicketTypeId);
  const totalPrice = selectedTicketType ? selectedTicketType.price * quantity : 0;

  const isSoldOut = event.remainingCapacity <= 0;
  const exceedsCapacity = quantity > event.remainingCapacity;

  const onSubmit = async (data: z.infer<typeof sellTicketSchema>) => {
    if (isSoldOut) {
      toast.error("Diese Veranstaltung ist ausverkauft");
      return;
    }
    if (data.quantity > event.remainingCapacity) {
      toast.error(`Nur noch ${event.remainingCapacity} Ticket(s) verfügbar`);
      return;
    }
    setIsLoading(true);
    try {
      const result = await sellTicket(data);

      if (result.success) {
        toast.success("Ticket erfolgreich verkauft");
        form.reset();
        onSuccessAction?.(false);
      } else {
        toast.error(result.error || "Fehler beim Verkauf des Tickets");
      }
    } catch (error) {
      console.error("Error selling ticket:", error);
      toast.error("Ein unerwarteter Fehler ist aufgetreten");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="min-w-0 space-y-4">
      <Controller
        control={form.control}
        name="customerId"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor={field.name}>Kunde</FieldLabel>
              <QuickCreateCustomerDialog onCustomerCreated={handleCustomerCreated} />
            </div>
            <CustomerCombobox
              customers={customers}
              value={field.value}
              onValueChange={(value) => chooseCustomer(value)}
              disabled={isLoading}
            />
            {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="ticketTypeId"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Tickettyp</FieldLabel>
            <Select onValueChange={field.onChange} value={field.value} disabled={isLoading}>
              <SelectTrigger id={field.name} aria-invalid={fieldState.invalid}>
                <SelectValue placeholder="Tickettyp auswählen" />
              </SelectTrigger>
              <SelectContent>
                {offeredTypes.map((ticketType) => (
                  <SelectItem key={ticketType.id} value={ticketType.id}>
                    {ticketType.name} - {ticketType.price.toFixed(2)}€
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {missingType && (
              <FieldDescription>Es gibt keinen Tickettyp der Kategorie „{isChild ? "Kind" : "Erwachsene"}“.</FieldDescription>
            )}
            {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="quantity"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Anzahl</FieldLabel>
            <Input
              type="number"
              {...field}
              id={field.name}
              value={field.value}
              onChange={(e) => field.onChange(Number(e.target.value))}
              disabled={event.bus || isChild || isSoldOut || isLoading}
              min={1}
              max={event.remainingCapacity}
              aria-invalid={fieldState.invalid || exceedsCapacity}
            />
            {event.bus && <FieldDescription>Nur 1 Ticket pro Person bei Busfahrten</FieldDescription>}
            {!event.bus && isChild && <FieldDescription>Nur 1 Ticket pro Kind</FieldDescription>}
            {!event.bus && !isChild && !isSoldOut && (
              <FieldDescription>Noch {event.remainingCapacity} Ticket(s) verfügbar</FieldDescription>
            )}
            {exceedsCapacity && !isSoldOut && (
              <FieldError>Nur noch {event.remainingCapacity} Ticket(s) verfügbar</FieldError>
            )}
            {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="notes"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Bemerkungen</FieldLabel>
            <Textarea
              {...field}
              id={field.name}
              placeholder="Optionale Bemerkungen zum Ticket"
              rows={3}
              disabled={isLoading}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
          </Field>
        )}
      />

      <div className="rounded-md border p-4">
        <div className="flex justify-between items-center">
          <span className="font-semibold">Gesamtpreis:</span>
          <span className="text-xl font-bold">{totalPrice.toFixed(2)}€</span>
        </div>
      </div>

      {isSoldOut && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm font-medium text-destructive">
          Diese Veranstaltung ist ausverkauft. Es können keine weiteren Tickets verkauft werden.
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => onSuccessAction?.(false)} disabled={isLoading}>
          Abbrechen
        </Button>
        <Button type="submit" disabled={isLoading || isSoldOut || exceedsCapacity}>
          {isLoading ? "Verkaufe..." : "Ticket verkaufen"}
        </Button>
      </div>
    </form>
  );
}
