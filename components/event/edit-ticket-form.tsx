"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { updateTicketTypeAction } from "@/lib/actions/tickets";
import { updateTicketSchema } from "@/lib/schemas";
import { FormField } from "../form-field";

type TicketType = {
	id: string;
	name: string;
	price: number;
	category: string;
	eventId: string;
};

export default function EditTicketForm({
	ticketType,
	onSuccessAction: setOpen,
}: {
	ticketType: TicketType;
	onSuccessAction?: (isOpen: boolean) => void;
}) {
	const setOpenRef = useRef(setOpen);
	setOpenRef.current = setOpen;

	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm<z.infer<typeof updateTicketSchema>>({
		resolver: zodResolver(updateTicketSchema),
		defaultValues: {
			id: ticketType.id,
			eventId: ticketType.eventId,
			title: ticketType.name,
			category: ticketType.category === "child" ? "child" : "adult",
			price: ticketType.price.toString(),
		},
	});

	const onSubmit = async (values: z.infer<typeof updateTicketSchema>) => {
		setIsSubmitting(true);

		const result = await updateTicketTypeAction(values);

		if (result.success) {
			toast.success("Tickettyp erfolgreich aktualisiert!");
			setOpenRef.current?.(false);
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle>Tickettyp bearbeiten</DialogTitle>
			</DialogHeader>
			<form onSubmit={form.handleSubmit(onSubmit)}>
				<FieldGroup>
					<FormField
						control={form.control}
						name="title"
						label="Ticket-Typ"
						type="input"
						inputProps={{ placeholder: "z.B. Erwachsene, Kinder, Studenten" }}
					/>
					<FormField
            control={form.control}
            name="category"
            label="Kategorie"
            type="select"
            selectOptions={[
              { value: "adult", label: "Erwachsene" },
              { value: "child", label: "Kind" },
            ]}
          />
					<FormField
						name="price"
						control={form.control}
						label="Preis"
						type="input"
						inputProps={{
							placeholder: "Ticketpreis",
							type: "number",
							min: "0",
							step: "0.01",
						}}
					/>
				</FieldGroup>
				<DialogFooter className="mt-6">
					<Button asChild variant="secondary" disabled={isSubmitting}>
						<DialogClose>Abbrechen</DialogClose>
					</Button>
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? "Wird gespeichert..." : "Speichern"}
					</Button>
				</DialogFooter>
			</form>
		</>
	);
}
