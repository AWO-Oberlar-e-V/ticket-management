"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { createCustomer } from "@/actions/customers";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { createCustomerSchema } from "@/lib/schemas";
import { FormField } from "../form-field";

export default function CreateCustomerForm({ onSuccessAction: setOpen }: { onSuccessAction: (open: boolean) => void }) {
	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm<z.infer<typeof createCustomerSchema>>({
		resolver: zodResolver(createCustomerSchema),
		defaultValues: {
			firstName: "",
			lastName: "",
			email: "",
			phone: "",
			isMember: false,
			mobilityAid: "NONE",
		},
	});

	const onSubmit = async (data: z.infer<typeof createCustomerSchema>) => {
		setIsSubmitting(true);

		console.log(data);
		const result = await createCustomer(data);

		if (result.success) {
			toast.success("Kunde erfolgreich erstellt!");
			setOpen(false);
			form.reset();
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	return (
		<DialogContent>
			<DialogHeader>
				<DialogTitle>Neuen Kunden erstellen</DialogTitle>
			</DialogHeader>
			<form onSubmit={form.handleSubmit(onSubmit)}>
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
						label="E-Mail"
						type="input"
						inputProps={{ placeholder: "E-Mail eingeben", type: "email" }}
					/>
					<FormField
						control={form.control}
						name="phone"
						label="Telefonnummer"
						type="input"
						inputProps={{ placeholder: "Telefonnummer eingeben", type: "tel" }}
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
					<FormField control={form.control} name="isMember" label="Mitgliedschaft in der AWO Oberlar" type="checkbox" />
				</FieldGroup>
				<DialogFooter className="mt-8">
					<Button asChild variant="secondary" disabled={isSubmitting}>
						<DialogClose>Abbrechen</DialogClose>
					</Button>
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? "Wird erstellt..." : "Kunden erstellen"}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
