"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateWaitingListEntry } from "@/lib/actions/waiting-list";
import { updateWaitingListSchema } from "@/lib/schemas";
import { typesFor } from "@/lib/ticket-category";

type TicketType = {
	id: string;
	name: string;
	price: number;
	category?: string;
};

type CurrentTicketType = {
	ticketTypeId: string;
	requestedTickets: number;
};

interface EditWaitingListFormProps {
	waitingListId: string;
	eventId: string;
	currentTicketTypes: CurrentTicketType[];
	isBusTour: boolean;
	customerName: string;
	customerParentId?: string | null;
	ticketTypes: TicketType[];
	onSuccessAction?: (open: boolean) => void;
}

export default function EditWaitingListForm({
	waitingListId,
	eventId,
	currentTicketTypes,
	isBusTour,
	customerName,
	customerParentId,
	ticketTypes,
	onSuccessAction,
}: EditWaitingListFormProps) {
	const [isLoading, setIsLoading] = useState(false);

	const form = useForm<z.infer<typeof updateWaitingListSchema>>({
		resolver: zodResolver(updateWaitingListSchema),
		defaultValues: {
			waitingListId,
			eventId,
			ticketTypes: currentTicketTypes.length > 0 ? currentTicketTypes : [{ ticketTypeId: "", requestedTickets: 1 }],
		},
	});

	const { fields, append, remove } = useFieldArray({
		control: form.control,
		name: "ticketTypes",
	});

	const onSubmit = async (data: z.infer<typeof updateWaitingListSchema>) => {
		setIsLoading(true);
		try {
			const result = await updateWaitingListEntry(data);

			if (result.success) {
				toast.success("Wartelisten-Eintrag aktualisiert");
				onSuccessAction?.(false);
			} else {
				toast.error(result.error || "Fehler beim Aktualisieren des Eintrags");
			}
		} catch (error) {
			console.error("Error updating waiting list entry:", error);
			toast.error("Ein unerwarteter Fehler ist aufgetreten");
		} finally {
			setIsLoading(false);
		}
	};

	// Get available ticket types (not already selected)
	const getAvailableTicketTypes = (currentIndex: number) => {
		const selectedIds = form.watch("ticketTypes")?.map((tt, idx) => (idx !== currentIndex ? tt.ticketTypeId : null)) || [];
		return typesFor(isBusTour, { parentId: customerParentId }, ticketTypes).filter((tt) => !selectedIds.includes(tt.id));
	};

	return (
		<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
			<div className="rounded-md border p-3 bg-muted/50">
				<p className="text-sm font-medium">Kunde</p>
				<p className="text-sm text-muted-foreground">{customerName}</p>
			</div>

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
						disabled={isLoading || isBusTour || fields.length >= ticketTypes.length}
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
										disabled={isBusTour || isLoading}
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
			</div>

			<div className="flex justify-end gap-2">
				<Button type="button" variant="outline" onClick={() => onSuccessAction?.(false)} disabled={isLoading}>
					Abbrechen
				</Button>
				<Button type="submit" disabled={isLoading}>
					{isLoading ? "Wird aktualisiert..." : "Aktualisieren"}
				</Button>
			</div>
		</form>
	);
}
