"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { CustomerCombobox } from "@/components/customer/customer-combobox";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getCustomersForCombobox } from "@/lib/actions/customers";
import { updateSoldTicketAction } from "@/lib/actions/tickets";
import { editSoldTicketSchema } from "@/lib/schemas";

type Customer = {
	id: string;
	firstName: string;
	lastName: string;
	phone: string;
	isMember: boolean;
};

type TicketType = {
	id: string;
	name: string;
	price: number;
};

interface EditSoldTicketFormProps {
	ticket: {
		id: string;
		eventId: string;
		customerId: string;
		ticketTypeId: string;
		totalPrice: number;
		isBusTour: boolean;
		notes?: string | null;
	};
	ticketTypes: TicketType[];
	onSuccessAction?: (open: boolean) => void;
}

export default function EditSoldTicketForm({ ticket, ticketTypes, onSuccessAction }: EditSoldTicketFormProps) {
	const [customers, setCustomers] = useState<Customer[]>([]);
	const [isLoading, setIsLoading] = useState(false);

	useEffect(() => {
		getCustomersForCombobox().then(setCustomers);
	}, []);

	const form = useForm<z.infer<typeof editSoldTicketSchema>>({
		resolver: zodResolver(editSoldTicketSchema),
		defaultValues: {
			ticketId: ticket.id,
			eventId: ticket.eventId,
			customerId: ticket.customerId,
			ticketTypeId: ticket.ticketTypeId,
			notes: ticket.notes ?? "",
		},
	});

	const selectedTicketTypeId = form.watch("ticketTypeId");
	const selectedTicketType = ticketTypes.find((t) => t.id === selectedTicketTypeId);

	const onSubmit = async (data: z.infer<typeof editSoldTicketSchema>) => {
		setIsLoading(true);
		try {
			const result = await updateSoldTicketAction(data);
			if (result.success) {
				toast.success("Ticket erfolgreich aktualisiert");
				onSuccessAction?.(false);
			} else {
				toast.error(result.error || "Fehler beim Bearbeiten des Tickets");
			}
		} catch {
			toast.error("Ein unerwarteter Fehler ist aufgetreten");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle>Ticket bearbeiten</DialogTitle>
			</DialogHeader>
			<form onSubmit={form.handleSubmit(onSubmit)} className="min-w-0 space-y-4 py-2">
				<Controller
					control={form.control}
					name="customerId"
					render={({ field, fieldState }) => (
						<Field data-invalid={fieldState.invalid}>
							<FieldLabel htmlFor={field.name}>Kunde</FieldLabel>
							<CustomerCombobox
								customers={customers}
								value={field.value}
								onValueChange={field.onChange}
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
									{ticketTypes.map((ticketType) => (
										<SelectItem key={ticketType.id} value={ticketType.id}>
											{ticketType.name} - {ticketType.price.toFixed(2)}€
										</SelectItem>
									))}
								</SelectContent>
							</Select>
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
						<span className="font-semibold">Preis:</span>
						<span className="text-xl font-bold">
							{selectedTicketType ? selectedTicketType.price.toFixed(2) : ticket.totalPrice.toFixed(2)}€
						</span>
					</div>
				</div>

				<DialogFooter>
					<Button type="button" variant="secondary" onClick={() => onSuccessAction?.(false)} disabled={isLoading}>
						Abbrechen
					</Button>
					<Button type="submit" disabled={isLoading}>
						{isLoading ? "Wird gespeichert..." : "Speichern"}
					</Button>
				</DialogFooter>
			</form>
		</>
	);
}
