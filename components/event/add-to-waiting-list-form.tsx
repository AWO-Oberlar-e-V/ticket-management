"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { CustomerCombobox } from "@/components/customer/customer-combobox";
import { QuickCreateCustomerDialog } from "@/components/customer/quick-create-customer-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCustomersForCombobox } from "@/lib/actions/customers";
import { addToWaitingList } from "@/lib/actions/waiting-list";
import { addToWaitingListSchema } from "@/lib/schemas";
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
	category?: string;
};

interface AddToWaitingListFormProps {
	eventId: string;
	isBusTour: boolean;
	ticketTypes: TicketType[];
	onSuccessAction?: (open: boolean) => void;
}

export default function AddToWaitingListForm({
	eventId,
	isBusTour,
	ticketTypes,
	onSuccessAction,
}: AddToWaitingListFormProps) {
	const [customers, setCustomers] = useState<Customer[]>([]);
	const [isLoading, setIsLoading] = useState(false);

	const loadCustomers = async () => {
		const data = await getCustomersForCombobox();
		setCustomers(data);
		return data;
	};

	useEffect(() => {
		loadCustomers();
	}, []);

	const handleCustomerCreated = (customerId: string) => {
		loadCustomers().then((list) => chooseCustomer(customerId, list));
	};

	/** Selecting a person also picks the matching ticket type. */
	const chooseCustomer = (customerId: string, list: Customer[] = customers) => {
		form.setValue("customerId", customerId, { shouldValidate: false });
		form.clearErrors("customerId");
		const customer = list.find((c) => c.id === customerId);
		const rows = form.getValues("ticketTypes");
		if (!customer || (!customer.parentId && rows.length > 1)) return;

		const category = customer.parentId ? "child" : "adult";
		const match = ticketTypes.find((t) => t.category === category);
		replace([
			{
				ticketTypeId: match?.id ?? "",
				requestedTickets: customer.parentId ? 1 : rows[0].requestedTickets,
			},
		]);
	};

	const form = useForm<z.infer<typeof addToWaitingListSchema>>({
		resolver: zodResolver(addToWaitingListSchema),
		defaultValues: {
			eventId: eventId,
			customerId: "",
			ticketTypes: [
				{
					ticketTypeId: "",
					requestedTickets: 1,
				},
			],
		},
	});

	const { fields, append, remove, replace } = useFieldArray({
		control: form.control,
		name: "ticketTypes",
	});

	const selectedCustomerId = form.watch("customerId");
	const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
	const isChild = Boolean(selectedCustomer?.parentId);
	const onePerPerson = isBusTour || isChild;

	const onSubmit = async (data: z.infer<typeof addToWaitingListSchema>) => {
		setIsLoading(true);
		try {
			const result = await addToWaitingList(data);

			if (result.success) {
				toast.success("Zur Warteliste hinzugefügt");
				form.reset();
				onSuccessAction?.(false);
			} else {
				toast.error(result.error || "Fehler beim Hinzufügen zur Warteliste");
			}
		} catch (error) {
			console.error("Error adding to waiting list:", error);
			toast.error("Ein unerwarteter Fehler ist aufgetreten");
		} finally {
			setIsLoading(false);
		}
	};

	// Get available ticket types (not already selected)
	const getAvailableTicketTypes = (currentIndex: number) => {
		const selectedIds = form.watch("ticketTypes")?.map((tt, idx) => (idx !== currentIndex ? tt.ticketTypeId : null)) || [];
		return typesFor(isBusTour, selectedCustomer, ticketTypes).filter((tt) => !selectedIds.includes(tt.id));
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

			<div className="space-y-2">
				<div className="flex items-center justify-between">
					<FieldLabel>Tickettypen</FieldLabel>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() =>
							append({
								ticketTypeId: "",
								requestedTickets: 1,
							})
						}
						disabled={isLoading || onePerPerson || fields.length >= ticketTypes.length}
					>
						<Plus className="h-4 w-4 mr-1" />
						Hinzufügen
					</Button>
				</div>

				{fields.map((field, index) => (
					<div key={field.id} className="flex gap-2 items-start">
						<Controller
							control={form.control}
							name={`ticketTypes.${index}.ticketTypeId`}
							render={({ field, fieldState }) => (
								<Field data-invalid={fieldState.invalid} className="flex-1">
									<Select onValueChange={field.onChange} value={field.value} disabled={isLoading}>
										<SelectTrigger aria-invalid={fieldState.invalid}>
											<SelectValue placeholder="Tickettyp auswählen" />
										</SelectTrigger>
										<SelectContent>
											{getAvailableTicketTypes(index).map((type) => (
												<SelectItem key={type.id} value={type.id}>
													{type.name} - {Number(type.price).toFixed(2)}€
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
							name={`ticketTypes.${index}.requestedTickets`}
							render={({ field, fieldState }) => (
								<Field data-invalid={fieldState.invalid} className="w-24">
									<Input
										type="number"
										{...field}
										value={field.value}
										onChange={(e) => field.onChange(Number(e.target.value))}
										disabled={onePerPerson || isLoading}
										min={1}
										max={100}
										aria-invalid={fieldState.invalid}
									/>
									{fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
								</Field>
							)}
						/>

						{fields.length > 1 && (
							<Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={isLoading}>
								<Trash2 className="h-4 w-4" />
							</Button>
						)}
					</div>
				))}
				{isBusTour && <FieldDescription>Nur 1 Ticket pro Person bei Busfahrten</FieldDescription>}
				{!isBusTour && isChild && <FieldDescription>Nur 1 Ticket pro Kind</FieldDescription>}
			</div>

			<div className="flex justify-end gap-2">
				<Button type="button" variant="outline" onClick={() => onSuccessAction?.(false)} disabled={isLoading}>
					Abbrechen
				</Button>
				<Button type="submit" disabled={isLoading}>
					{isLoading ? "Wird hinzugefügt..." : "Zur Warteliste hinzufügen"}
				</Button>
			</div>
		</form>
	);
}
