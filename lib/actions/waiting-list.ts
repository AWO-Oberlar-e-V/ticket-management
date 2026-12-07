"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { getCurrentUserName } from "@/lib/auth";
import { busCategoryError } from "@/lib/bus-category-rule";
import { inactiveChildError } from "@/lib/inactive-child-rule";
import prisma from "@/prisma/client";
import { addToWaitingListSchema, updateWaitingListSchema } from "@/lib/schemas";

/** Bus tours: one ticket per person, so an entry asks for exactly one. */
const busRuleError = async (
	eventId: string,
	ticketTypes: { requestedTickets: number }[],
): Promise<string | null> => {
	const event = await prisma.event.findUnique({ where: { id: eventId }, select: { bus: true } });
	if (!event?.bus) return null;
	const total = ticketTypes.reduce((sum, t) => sum + t.requestedTickets, 0);
	return total > 1 ? "Bei Busfahrten gibt es nur 1 Ticket pro Person" : null;
};

/** A child is one person, so it waits for one ticket. */
const childRuleError = async (
	customerId: string,
	ticketTypes: { requestedTickets: number }[],
): Promise<string | null> => {
	const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { parentId: true } });
	const total = ticketTypes.reduce((sum, t) => sum + t.requestedTickets, 0);
	return customer?.parentId && total > 1 ? "Für ein Kind gibt es nur 1 Ticket" : null;
};

export const addToWaitingList = async (data: z.infer<typeof addToWaitingListSchema>) => {
	try {
		// Validate input
		const validated = addToWaitingListSchema.parse(data);

		// Check if customer is already on the waiting list
		const existingWaitingList = await prisma.waitingList.findUnique({
			where: {
				customerId_eventId: {
					customerId: validated.customerId,
					eventId: validated.eventId,
				},
			},
		});

		if (existingWaitingList) {
			return {
				success: false,
				error: "Kunde steht bereits auf der Warteliste",
			};
		}

		const ruleError =
			(await inactiveChildError(validated.customerId)) ??
			(await busRuleError(validated.eventId, validated.ticketTypes)) ??
			(await childRuleError(validated.customerId, validated.ticketTypes)) ??
			(await busCategoryError(validated.eventId, validated.customerId, validated.ticketTypes.map((t) => t.ticketTypeId)));
		if (ruleError) return { success: false, error: ruleError };

		const event = await prisma.event.findUnique({
			where: { id: validated.eventId },
			select: { bus: true },
		});
		if (event?.bus) {
			const held = await prisma.ticket.findFirst({
				where: { eventId: validated.eventId, customerId: validated.customerId },
			});
			if (held) return { success: false, error: "Dieser Kunde hat bereits ein Ticket für diese Busfahrt" };
		}

		// Add to waiting list with ticket types.
		// createdBy is taken from the signed-in user, not the client, so it can't be spoofed.
		const waitingListEntry = await prisma.waitingList.create({
			data: {
				eventId: validated.eventId,
				customerId: validated.customerId,
				status: "waiting",
				createdBy: await getCurrentUserName(),
				waitingListTicketTypes: {
					create: validated.ticketTypes.map((tt) => ({
						ticketTypeId: tt.ticketTypeId,
						requestedTickets: tt.requestedTickets,
					})),
				},
			},
		});

		revalidatePath(`/veranstaltungen/${validated.eventId}`);

		return { success: true, waitingListEntry };
	} catch (error) {
		console.error("Error adding to waiting list:", error);
		return { success: false, error: "Fehler beim Hinzufügen zur Warteliste" };
	}
};

export const removeFromWaitingList = async (waitingListId: string, eventId: string) => {
	try {
		await prisma.waitingList.delete({
			where: { id: waitingListId },
		});

		revalidatePath(`/veranstaltungen/${eventId}`);

		return { success: true };
	} catch (error) {
		console.error("Error removing from waiting list:", error);
		return { success: false, error: "Fehler beim Entfernen von der Warteliste" };
	}
};

export const notifyWaitingListEntry = async (waitingListId: string, eventId: string) => {
	try {
		await prisma.waitingList.update({
			where: { id: waitingListId },
			data: {
				notifiedAt: new Date(),
				status: "notified",
			},
		});

		revalidatePath(`/veranstaltungen/${eventId}`);

		return { success: true };
	} catch (error) {
		console.error("Error notifying waiting list entry:", error);
		return { success: false, error: "Fehler beim Benachrichtigen" };
	}
};

export const updateWaitingListEntry = async (data: z.infer<typeof updateWaitingListSchema>) => {
	try {
		// Validate input
		const validated = updateWaitingListSchema.parse(data);

		const entry = await prisma.waitingList.findUnique({
			where: { id: validated.waitingListId },
			select: { customerId: true },
		});
		const ruleError =
			(await busRuleError(validated.eventId, validated.ticketTypes)) ??
			(entry ? await childRuleError(entry.customerId, validated.ticketTypes) : null) ??
			(entry
				? await busCategoryError(validated.eventId, entry.customerId, validated.ticketTypes.map((t) => t.ticketTypeId))
				: null);
		if (ruleError) return { success: false, error: ruleError };

		// Delete existing ticket types and create new ones in a transaction
		await prisma.$transaction([
			// Delete all existing ticket types for this waiting list entry
			prisma.waitingListTicketType.deleteMany({
				where: { waitingListId: validated.waitingListId },
			}),
			// Create new ticket types
			prisma.waitingListTicketType.createMany({
				data: validated.ticketTypes.map((tt) => ({
					waitingListId: validated.waitingListId,
					ticketTypeId: tt.ticketTypeId,
					requestedTickets: tt.requestedTickets,
				})),
			}),
		]);

		revalidatePath(`/veranstaltungen/${validated.eventId}`);

		return { success: true };
	} catch (error) {
		console.error("Error updating waiting list entry:", error);
		return { success: false, error: "Fehler beim Aktualisieren des Wartelisten-Eintrags" };
	}
};
