"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { createEventSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";

export const getEvents = async () => {
	const events = await prisma.event.findMany({
		include: {
			ticketTypes: true,
		},
	});
	return events.map((event) => ({
		...event,
		ticketTypes: event.ticketTypes.map((ticketType) => ({
			id: ticketType.id,
			name: ticketType.name,
			price: ticketType.price.toNumber(),
		})),
	}));
};

export const createEvent = async (data: z.infer<typeof createEventSchema>) => {
	try {
		const validatedData = createEventSchema.parse(data);

		const newEvent = await prisma.event.create({
			data: {
				title: validatedData.title,
				description: validatedData.description,
				date: new Date(validatedData.date),
				time: validatedData.time,
				location: validatedData.location,
				totalTickets: Number(validatedData.totalTickets),
				ticketTypes: {
					create: validatedData.ticketTypes.map((ticketType) => ({
						name: ticketType.name,
						price: Number(ticketType.price),
					})),
				},
			},
		});

		revalidatePath("/veranstaltungen");
		return { success: true, event: newEvent };
	} catch (error) {
		console.error("Error creating event:", error);
		return { success: false, error: "Failed to create event." };
	}
};

export const deleteEvent = async (eventId: string) => {
	try {
		await prisma.event.delete({
			where: { id: eventId },
		});
		revalidatePath("/veranstaltungen");
		return { success: true };
	} catch (error) {
		console.error("Error deleting event:", error);
		return { success: false, error: "Failed to delete event." };
	}
};

export const deleteSelectedEvents = async (eventIds: string[]) => {
	try {
		await prisma.event.deleteMany({
			where: { id: { in: eventIds } },
		});
		revalidatePath("/veranstaltungen");
		return { success: true };
	} catch (error) {
		console.error("Error deleting selected events:", error);
		return { success: false, error: "Failed to delete selected events." };
	}
};
