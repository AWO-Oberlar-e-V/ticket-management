import * as z from "zod";
import { mobility_aid } from "./generated/prisma";

export const ticketTypeSchema = z.object({
	name: z.string().min(1, "Name ist erforderlich"),
	price: z
		.string()
		.min(1, "Preis ist erforderlich")
		.refine((val) => !Number.isNaN(Number(val)) && Number(val) >= 0, {
			message: "Muss eine gültige Zahl sein",
		}),
});

export const createCustomerSchema = z.object({
	firstName: z.string().min(1, "Vorname ist erforderlich"),
	lastName: z.string().min(1, "Nachname ist erforderlich"),
	emergencyContact: z.string().min(1, "Notfallkontakt ist erforderlich"),
	phone: z.string(),
	isMember: z.boolean(),
	mobilityAid: z.enum(mobility_aid),
});

export const createEventSchema = z.object({
	title: z.string().min(1, "Titel ist erforderlich"),
	description: z.string().min(1, "Beschreibung ist erforderlich"),
	date: z.iso.date("Ungültiges Datum"),
	time: z.iso.time("Ungültige Uhrzeit"),
	location: z.string().min(1, "Ort ist erforderlich"),
	bus: z.boolean().optional(),
	maxTickets: z
		.string()
		.min(1, "Gesamtanzahl der Tickets ist erforderlich")
		.refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
			message: "Muss eine positive Zahl sein",
		}),
	ticketTypes: z.array(ticketTypeSchema).min(1, "Mindestens ein Tickettyp ist erforderlich"),
});

export const createTicketSchema = z.object({
	eventId: z.string().min(1, "Event-ID ist erforderlich"),
	title: z.string().min(1, "Ticket-Typ ist erforderlich"),
	price: z
		.string()
		.min(1, "Preis ist erforderlich")
		.refine((val) => !Number.isNaN(Number(val)) && Number(val) >= 0, {
			message: "Muss eine gültige Zahl sein",
		}),
});

export const updateTicketSchema = z.object({
	id: z.string().min(1, "Ticket-ID ist erforderlich"),
	eventId: z.string().min(1, "Event-ID ist erforderlich"),
	title: z.string().min(1, "Ticket-Typ ist erforderlich"),
	price: z
		.string()
		.min(1, "Preis ist erforderlich")
		.refine((val) => !Number.isNaN(Number(val)) && Number(val) >= 0, {
			message: "Muss eine gültige Zahl sein",
		}),
});

export const buyTicketSchema = z.object({
	eventId: z.string().min(1, "Event-ID ist erforderlich"),
	customerId: z.string().min(1, "Kunde ist erforderlich"),
	ticketTypeId: z.string().min(1, "Tickettyp ist erforderlich"),
	quantity: z
		.string()
		.min(1, "Anzahl ist erforderlich")
		.refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
			message: "Muss eine positive Zahl sein",
		}),
});
