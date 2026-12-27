"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { createEvent } from "@/lib/actions/events";
import { createEventSchema } from "@/lib/schemas";
import { FormField } from "../form-field";
import { EventImageField, type ImageChange, submitEventImage } from "./event-image-field";
import { EventTypeToggle } from "./event-type-toggle";

export default function CreateEventForm({ onSuccessAction: setOpen }: { onSuccessAction: (isOpen: boolean) => void }) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [image, setImage] = useState<ImageChange>(undefined);

	const form = useForm<z.infer<typeof createEventSchema>>({
		resolver: zodResolver(createEventSchema),
		defaultValues: {
			title: "",
			description: "",
			date: "",
			time: "",
			location: "",
			maxTickets: "",
			bus: false,
			ticketTypes: [{ name: "Erwachsene", price: "", category: "adult" }],
		},
	});

	const { fields, append, remove } = useFieldArray({
		control: form.control,
		name: "ticketTypes",
	});

	const onSubmit = async (data: z.infer<typeof createEventSchema>) => {
		setIsSubmitting(true);

		const result = await createEvent(data);

		if (result.success) {
			if (result.event) await submitEventImage(result.event.id, image);
			toast.success("Veranstaltung erfolgreich erstellt!");
			form.reset();
			setOpen(false);
		} else {
			toast.error(result.error || "Ein Fehler ist aufgetreten");
		}

		setIsSubmitting(false);
	};

	const isBus = form.watch("bus");

	const addTicketType = () => {
		append({ name: "", price: "", category: "adult" });
	};

	return (
		<DialogContent className="max-h-[90vh] overflow-y-auto">
			<DialogHeader>
				<DialogTitle>Neue Veranstaltung erstellen</DialogTitle>
			</DialogHeader>
			<form onSubmit={form.handleSubmit(onSubmit)}>
				<EventTypeToggle isBus={isBus} onChange={(bus) => form.setValue("bus", bus)} />
				<FieldGroup>
					<FormField
						control={form.control}
						name="title"
						label="Titel"
						type="input"
						inputProps={{ placeholder: "Titel der Veranstaltung" }}
					/>
					<FormField
						control={form.control}
						name="description"
						label="Beschreibung"
						type="textarea"
						textareaProps={{
							placeholder: "Beschreibung der Veranstaltung",
							rows: 4,
						}}
					/>
					<FormField control={form.control} name="date" label="Datum" type="input" inputProps={{ type: "date" }} />
					<FormField control={form.control} name="time" label="Uhrzeit" type="input" inputProps={{ type: "time" }} />
					<FormField
						control={form.control}
						name="location"
						label={isBus ? "Abfahrtsort" : "Ort"}
						type="input"
						inputProps={{ placeholder: isBus ? "z.B. Oberlarer Platz" : "Veranstaltungsort" }}
					/>
					<FormField
						control={form.control}
						name="maxTickets"
						label="Gesamtanzahl Tickets"
						type="input"
						inputProps={{
							placeholder: "Gesamtanzahl verfügbarer Tickets",
							type: "number",
							min: "1",
						}}
					/>
					<EventImageField onChange={setImage} />
				</FieldGroup>

				<Separator className="my-6" />

				<div className="space-y-4">
					<div className="flex items-center justify-between">
						<div>
							<h3 className="text-lg font-semibold">Tickettypen</h3>
							<p className="text-sm text-muted-foreground">
								Fügen Sie verschiedene Tickettypen mit individuellen Preisen hinzu
							</p>
						</div>
						<Button type="button" variant="outline" size="sm" onClick={addTicketType}>
							<Plus className="mr-2 h-4 w-4" />
							Tickettyp hinzufügen
						</Button>
					</div>

					{fields.map((field, index) => (
						<div key={field.id} className="rounded-lg border p-4 space-y-4">
							<div className="flex items-center justify-between mb-2">
								<h4 className="text-sm font-medium">Tickettyp {index + 1}</h4>
								{fields.length > 1 && (
									<Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}>
										<Trash2 className="h-4 w-4 text-destructive" />
									</Button>
								)}
							</div>
							<FieldGroup>
								<FormField
									control={form.control}
									name={`ticketTypes.${index}.name`}
									label="Ticketname"
									type="input"
									inputProps={{
										placeholder: "z.B. Erwachsene, Kinder, Studenten",
									}}
								/>
								<FormField
            control={form.control}
            name={`ticketTypes.${index}.category`}
            label="Kategorie"
            type="select"
            selectOptions={[
              { value: "adult", label: "Erwachsene" },
              { value: "child", label: "Kind" },
            ]}
          />
								<FormField
									control={form.control}
									name={`ticketTypes.${index}.price`}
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
						</div>
					))}
				</div>

				<DialogFooter className="mt-8">
					<Button asChild variant="secondary" disabled={isSubmitting}>
						<DialogClose>Abbrechen</DialogClose>
					</Button>
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? "Wird erstellt..." : "Veranstaltung erstellen"}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
