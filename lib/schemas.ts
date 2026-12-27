import * as z from "zod";
import { mobility_aid, payment_method } from "./generated/prisma";

const ticketCategory = z.enum(["adult", "child"]);

export const ticketTypeSchema = z.object({
  name: z.string().min(1, "Name ist erforderlich"),
  category: ticketCategory,
  price: z
    .string()
    .min(1, "Preis ist erforderlich")
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) >= 0, {
      message: "Muss eine gültige Zahl sein",
    }),
});

/** A child only has its own name and birth date; the rest comes from the adult. */
export const childSchema = z.object({
  childId: z.string().optional(),
  firstName: z.string().trim().min(1, "Vorname ist erforderlich"),
  lastName: z.string().trim().min(1, "Nachname ist erforderlich"),
  birthDate: z.iso.date("Geburtsdatum ist erforderlich"),
});

export const createCustomerSchema = z.object({
  firstName: z.string().min(1, "Vorname ist erforderlich"),
  lastName: z.string().min(1, "Nachname ist erforderlich"),
  phone: z.string(),
  // Optional: either empty or a valid address.
  email: z.union([z.literal(""), z.email("Ungültige E-Mail-Adresse")]),
  isMember: z.boolean(),
  mobilityAid: z.enum(mobility_aid),
  emergencyContact: z.string(),
  children: z.array(childSchema),
});

export const createEventSchema = z.object({
  title: z.string().min(1, "Titel ist erforderlich"),
  description: z.string().min(1, "Beschreibung ist erforderlich"),
  date: z.iso.date("Ungültiges Datum"),
  time: z.iso.time("Ungültige Uhrzeit"),
  location: z.string().min(1, "Bitte einen Ort angeben"),
  maxTickets: z
    .string()
    .min(1, "Gesamtanzahl der Tickets ist erforderlich")
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
      message: "Muss eine positive Zahl sein",
    }),
  bus: z.boolean(),
  ticketTypes: z.array(ticketTypeSchema).min(1, "Mindestens ein Tickettyp ist erforderlich"),
});

export const updateEventSchema = z.object({
  title: z.string().min(1, "Titel ist erforderlich"),
  description: z.string().min(1, "Beschreibung ist erforderlich"),
  date: z.iso.date("Ungültiges Datum"),
  time: z.iso.time("Ungültige Uhrzeit"),
  location: z.string().min(1, "Bitte einen Ort angeben"),
  maxTickets: z
    .string()
    .min(1, "Gesamtanzahl der Tickets ist erforderlich")
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
      message: "Muss eine positive Zahl sein",
    }),
  bus: z.boolean(),
});

export const createTicketSchema = z.object({
  eventId: z.string().min(1, "Event-ID ist erforderlich"),
  title: z.string().min(1, "Ticket-Typ ist erforderlich"),
  category: ticketCategory,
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
  category: ticketCategory,
  price: z
    .string()
    .min(1, "Preis ist erforderlich")
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) >= 0, {
      message: "Muss eine gültige Zahl sein",
    }),
});

export const sellTicketSchema = z.object({
  eventId: z.string().min(1, "Event-ID ist erforderlich"),
  customerId: z.string().min(1, "Kunde ist erforderlich"),
  ticketTypeId: z.string().min(1, "Tickettyp ist erforderlich"),
  quantity: z
    .number()
    .int("Muss eine ganze Zahl sein")
    .min(1, "Mindestens 1 Ticket erforderlich")
    .max(100, "Maximal 100 Tickets pro Kauf"),
  soldBy: z.string().optional(),
  notes: z.string().max(1000, "Bemerkungen dürfen maximal 1000 Zeichen lang sein").optional(),
});

export const markAsPaidSchema = z.object({
  ticketIds: z.array(z.string().min(1)).min(1, "Mindestens ein Ticket erforderlich"),
  eventId: z.string().min(1, "Event-ID ist erforderlich"),
  paymentMethod: z.enum(payment_method, { error: "Zahlungsart ist erforderlich" }),
});

export const editSoldTicketSchema = z.object({
  ticketId: z.string().min(1),
  eventId: z.string().min(1),
  customerId: z.string().min(1, "Kunde ist erforderlich"),
  ticketTypeId: z.string().min(1, "Tickettyp ist erforderlich"),
  notes: z.string().max(1000, "Bemerkungen dürfen maximal 1000 Zeichen lang sein").optional(),
});

export const addToWaitingListSchema = z.object({
  eventId: z.string().min(1, "Event-ID ist erforderlich"),
  customerId: z.string().min(1, "Kunde ist erforderlich"),
  ticketTypes: z
    .array(
      z.object({
        ticketTypeId: z.string().min(1, "Tickettyp ist erforderlich"),
        requestedTickets: z
          .number()
          .int("Muss eine ganze Zahl sein")
          .min(1, "Mindestens 1 Ticket erforderlich")
          .max(100, "Maximal 100 Tickets"),
      }),
    )
    .min(1, "Mindestens ein Tickettyp muss ausgewählt werden"),
});

export const updateWaitingListSchema = z.object({
  waitingListId: z.string().min(1, "Wartelisten-ID ist erforderlich"),
  eventId: z.string().min(1, "Event-ID ist erforderlich"),
  ticketTypes: z
    .array(
      z.object({
        ticketTypeId: z.string().min(1, "Tickettyp ist erforderlich"),
        requestedTickets: z
          .number()
          .int("Muss eine ganze Zahl sein")
          .min(1, "Mindestens 1 Ticket erforderlich")
          .max(100, "Maximal 100 Tickets"),
      }),
    )
    .min(1, "Mindestens ein Tickettyp muss ausgewählt werden"),
});
