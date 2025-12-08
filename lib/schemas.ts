import * as z from "zod";
import { mobility_aid } from "@/prisma/generated/enums";

export const createCustomerSchema = z.object({
	firstName: z.string().min(1, "Vorname ist erforderlich"),
	lastName: z.string().min(1, "Nachname ist erforderlich"),
	email: z.email("Ungültige E-Mail-Adresse"),
	phone: z.string(),
	isMember: z.boolean(),
	mobilityAid: z.enum(mobility_aid),
});
