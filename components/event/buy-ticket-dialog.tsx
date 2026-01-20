"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { buyTicket, getEventById } from "@/lib/actions/events";
import type { Ticket, WaitingList } from "@/lib/generated/prisma";
import { buyTicketSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type TicketType = {
	id: string;
	name: string;
	price: number;
};

type Customer = {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	tickets: Ticket[];
	waitingList: WaitingList[];
};

type Event = {
	id: string;
	title: string;
	description: string | null;
	date: Date;
	time: string | null;
	bus: boolean;
	location: string | null;
	maxTickets: number;
	ticketTypes: TicketType[];
};

export function BuyTicketDialog({
	eventId,
	ticketTypes,
	customers,
}: {
	eventId: string;
	ticketTypes: TicketType[];
	customers: Customer[];
}) {
	const [open, setOpen] = useState(false);
	const [customerPopoverOpen, setCustomerPopoverOpen] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [event, setEvent] = useState<Event | null>(null);

	useEffect(() => {
		const fetchEvent = async () => {
			const eventData = await getEventById(eventId);
			setEvent(eventData);
		};
		fetchEvent();
	}, [eventId]);

	const form = useForm<z.infer<typeof buyTicketSchema>>({
		resolver: zodResolver(buyTicketSchema),
		defaultValues: {
			eventId,
			customerId: "",
			ticketTypeId: "",
			quantity: "1",
		},
	});

	const selectedCustomerId = form.watch("customerId");
	const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

	const onSubmit = async (values: z.infer<typeof buyTicketSchema>) => {
		setIsSubmitting(true);

		const result = await buyTicket(values);

		if (result.success) {
			toast.success("Ticket erfolgreich verkauft!");
			form.reset();
			setOpen(false);
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	const ticketTypeOptions = ticketTypes.map((ticketType) => ({
		value: ticketType.id,
		label: `${ticketType.name} - ${Number(ticketType.price).toFixed(2)} €`,
	}));

	const filteredCustomers = customers.filter(
		(customer) =>
			(customer.tickets ?? []).every((ticket) => ticket.eventId !== eventId) &&
			(customer.waitingList ?? []).every((waiting) => waiting.eventId !== eventId),
	);

	if (!event) {
		return null;
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button>
					<Plus className="size-4 mr-2" />
					Ticket verkaufen
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Ticket verkaufen</DialogTitle>
				</DialogHeader>
				<form onSubmit={form.handleSubmit(onSubmit)}>
					<FieldGroup>
						<Field data-invalid={!!form.formState.errors.customerId}>
							<FieldLabel>Kunde</FieldLabel>
							<Popover open={customerPopoverOpen} onOpenChange={setCustomerPopoverOpen}>
								<PopoverTrigger asChild>
									<Button
										variant="outline"
										role="combobox"
										aria-expanded={customerPopoverOpen}
										className="w-full justify-between font-normal"
									>
										{selectedCustomer
											? `${selectedCustomer.firstName} ${selectedCustomer.lastName}`
											: "Kunde auswählen..."}
										<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-[--radix-popover-trigger-width] p-0">
									<Command>
										<CommandInput placeholder="Kunde suchen..." />
										<CommandList
											onWheel={(e) => {
												e.stopPropagation();
											}}
										>
											<CommandEmpty>Kein Kunde gefunden.</CommandEmpty>
											<CommandGroup>
												{filteredCustomers.map((customer) => (
													<CommandItem
														key={customer.id}
														value={`${customer.firstName} ${customer.lastName} ${customer.email}`}
														onSelect={() => {
															form.setValue("customerId", customer.id, { shouldValidate: true });
															setCustomerPopoverOpen(false);
														}}
													>
														<Check
															className={cn(
																"mr-2 h-4 w-4",
																selectedCustomerId === customer.id ? "opacity-100" : "opacity-0",
															)}
														/>
														<div className="flex flex-col">
															<span>
																{customer.firstName} {customer.lastName}
															</span>
															<span className="text-xs text-muted-foreground">{customer.email}</span>
														</div>
													</CommandItem>
												))}
											</CommandGroup>
										</CommandList>
									</Command>
								</PopoverContent>
							</Popover>
							<FieldError>{form.formState.errors.customerId?.message}</FieldError>
						</Field>
						<FormField
							control={form.control}
							name="ticketTypeId"
							label="Tickettyp"
							type="select"
							selectOptions={ticketTypeOptions}
						/>
						{event.bus ?? (
							<FormField
								name="quantity"
								control={form.control}
								label="Anzahl"
								type="input"
								inputProps={{
									placeholder: "1",
									type: "number",
									min: "1",
									step: "1",
								}}
							/>
						)}
					</FieldGroup>
					<DialogFooter className="mt-6">
						<DialogClose asChild>
							<Button variant="secondary" disabled={isSubmitting}>
								Abbrechen
							</Button>
						</DialogClose>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Wird erstellt..." : "Ticket verkaufen"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
