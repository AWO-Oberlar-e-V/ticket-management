"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { createCustomer, updateCustomer } from "@/lib/actions/customers";
import type { Customer } from "@/lib/generated/prisma";
import { createCustomerSchema } from "@/lib/schemas";
import { FormField } from "../form-field";

export function CustomerForm({
	onSuccessAction: setOpen,
	customer,
}: {
	onSuccessAction?: (open: boolean) => void;
	customer?: Customer;
}) {
	const setOpenRef = useRef(setOpen);
	setOpenRef.current = setOpen;

	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm<z.infer<typeof createCustomerSchema>>({
		resolver: zodResolver(createCustomerSchema),
		values: customer
			? {
					firstName: customer.firstName,
					lastName: customer.lastName,
					phone: customer.phone,
					isMember: customer.isMember,
					emergencyContact: customer.emergencyContact,
					mobilityAid: customer.mobilityAid,
				}
			: undefined,
		defaultValues: {
			firstName: "",
			lastName: "",
			phone: "",
			emergencyContactNumber: "",
			isMember: false,
			mobilityAid: "NONE",
		},
	});

	const onSubmit = async (data: z.infer<typeof createCustomerSchema>) => {
		setIsSubmitting(true);

		const result = !customer ? await createCustomer(data) : await updateCustomer(customer.id, data);

		if (result.success) {
			toast.success(customer ? "Kunde erfolgreich aktualisiert!" : "Kunde erfolgreich erstellt!");
			setOpenRef.current?.(false);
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
						name="phone"
						label="Mobilnummer"
						type="input"
						inputProps={{ placeholder: "Mobilnummer eingeben", type: "tel" }}
					/>
					<FormField
						control={form.control}
						name="emergencyContact"
						label="Notfallkontakt Nummer"
						type="input"
						inputProps={{ placeholder: "Notfallkontakt Nummer eingeben", type: "tel" }}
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
					<FormField control={form.control} name="isMember" label="Mitgliedschaft in der AWO" type="checkbox" />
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
