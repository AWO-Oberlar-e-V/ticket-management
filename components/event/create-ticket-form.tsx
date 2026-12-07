"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { createTicketTypeAction } from "@/lib/actions/tickets";
import { createTicketSchema } from "@/lib/schemas";
import { FormField } from "../form-field";

export default function CreateTicketForm({
	eventId,
	onSuccessAction: setOpen,
}: {
	eventId: string;
	onSuccessAction?: (isOpen: boolean) => void;
}) {
	const setOpenRef = useRef(setOpen);
	setOpenRef.current = setOpen;

	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm<z.infer<typeof createTicketSchema>>({
		resolver: zodResolver(createTicketSchema),
		defaultValues: {
			eventId,
			title: "",
			category: "adult",
			price: "",
		},
	});

	const onSubmit = async (values: z.infer<typeof createTicketSchema>) => {
		setIsSubmitting(true);

		const result = await createTicketTypeAction(values);

		if (result.success) {
			toast.success("Tickettyp erfolgreich erstellt!");
			form.reset();
			setOpenRef.current?.(false);
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle>Tickettyp erstellen</DialogTitle>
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
						label="Preis (€)"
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
						{isSubmitting ? "Wird erstellt..." : "Tickettyp erstellen"}
					</Button>
				</DialogFooter>
			</form>
		</>
	);
}
