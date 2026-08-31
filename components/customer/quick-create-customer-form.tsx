"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { createCustomer } from "@/lib/actions/customers";
import { mobility_aid } from "@/lib/generated/prisma";
import { createCustomerSchema } from "@/lib/schemas";

interface QuickCreateCustomerFormProps {
	onSuccess: (customerId: string) => void;
	onCancel: () => void;
}

export default function QuickCreateCustomerForm({ onSuccess, onCancel }: QuickCreateCustomerFormProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm<z.infer<typeof createCustomerSchema>>({
		resolver: zodResolver(createCustomerSchema),
		defaultValues: {
			firstName: "",
			lastName: "",
			phone: "",
			email: "",
			isMember: false,
			mobilityAid: mobility_aid.NONE,
			emergencyContact: "",
		},
	});

	const onSubmit = async (data: z.infer<typeof createCustomerSchema>) => {
		setIsSubmitting(true);

		const result = await createCustomer(data);

		if (result.success) {
			toast.success("Kunde erfolgreich erstellt!");
			onSuccess(result.customer!.id);
			form.reset();
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	return (
		<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
			<FieldGroup>
				<FormField
					control={form.control}
					name="firstName"
					label="Vorname"
					type="input"
					inputProps={{ placeholder: "Vorname" }}
				/>
				<FormField
					control={form.control}
					name="lastName"
					label="Nachname"
					type="input"
					inputProps={{ placeholder: "Nachname" }}
				/>
				<FormField control={form.control} name="phone" label="Handynummer" type="input" inputProps={{ type: "tel" }} />
				<FormField
					control={form.control}
					name="email"
					label="E-Mail"
					type="input"
					inputProps={{ type: "email", placeholder: "beispiel@email.com" }}
				/>
				<FormField
					control={form.control}
					name="emergencyContact"
					label="Notfallkontakt"
					type="input"
					inputProps={{ placeholder: "Name und Telefonnummer" }}
				/>
				<FormField control={form.control} name="isMember" label="Mitglied" type="checkbox" />
			</FieldGroup>

			<div className="flex justify-end gap-2">
				<Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
					Abbrechen
				</Button>
				<Button type="submit" disabled={isSubmitting}>
					{isSubmitting ? "Wird erstellt..." : "Kunde erstellen"}
				</Button>
			</div>
		</form>
	);
}
