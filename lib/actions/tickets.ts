"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/prisma/client";
import { createTicketSchema, updateTicketSchema } from "../schemas";

export const createTicketTypeAction = async (data: { eventId: string; title: string; price: string }) => {
	try {
		const validatedData = createTicketSchema.parse(data);

		const maxOrder = await prisma.ticketType.aggregate({
			where: { eventId: validatedData.eventId },
			_max: { order: true },
		});

		const newTicketType = await prisma.ticketType.create({
			data: {
				eventId: validatedData.eventId,
				name: validatedData.title,
				price: Number(validatedData.price),
				order: (maxOrder._max.order ?? -1) + 1,
			},
		});

		revalidatePath(`/veranstaltungen/${validatedData.eventId}`, "page");
		return { success: true, ticketType: newTicketType };
	} catch (error) {
		console.error("Error creating ticket type:", error);
		return { success: false, error: "Failed to create ticket type." };
	}
};

export const updateTicketTypeOrderAction = async (ticketTypeUpdates: { id: string; order: number }[]) => {
	try {
		await prisma.$transaction(
			ticketTypeUpdates.map(({ id, order }) =>
				prisma.ticketType.update({
					where: { id },
					data: { order },
				}),
			),
		);

		revalidatePath("/veranstaltungen/[id]", "page");
		return { success: true };
	} catch (error) {
		console.error("Error updating ticket type orders:", error);
		return { success: false, error };
	}
};

export const deleteTicketTypeAction = async (id: string, eventId: string) => {
	try {
		await prisma.ticketType.delete({
			where: { id },
		});

		revalidatePath(`/veranstaltungen/${eventId}`, "page");
		return { success: true };
	} catch (error) {
		console.error("Error deleting ticket type:", error);
		return { success: false, error: "Fehler beim Löschen des Ticket-Typs." };
	}
};

export const updateTicketTypeAction = async (data: {
	id: string;
	eventId: string;
	title: string;
	price: string;
}) => {
	try {
		const validatedData = updateTicketSchema.parse(data);
		const updatedTicketType = await prisma.ticketType.update({
			where: { id: validatedData.id },
			data: {
				name: validatedData.title,
				price: Number(validatedData.price),
			},
		});

		revalidatePath(`/veranstaltungen/${validatedData.eventId}`, "page");
		return { success: true, ticketType: updatedTicketType };
	} catch (error) {
		console.error("Error updating ticket type:", error);
		return { success: false, error: "Fehler beim Aktualisieren des Ticket-Typs." };
	}
};
