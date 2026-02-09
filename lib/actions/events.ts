"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { buyTicketSchema, createEventSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";

export const getEventById = async (eventId: string) => {
	const event = await prisma.event.findUnique({
		where: { id: eventId },
		include: {
			ticketTypes: true,
		},
	});
	if (!event) {
		return null;
	}
	return {
		...event,
		ticketTypes: event.ticketTypes.map((ticketType) => ({
			id: ticketType.id,
			name: ticketType.name,
			price: ticketType.price.valueOf(),
			eventId: ticketType.eventId,
			order: ticketType.order,
		})),
	};
};

export const getEvents = async () => {
	const events = await prisma.event.findMany({
		include: {
			ticketTypes: true,
			tickets: {
				select: {
					quantity: true,
				},
			},
		},
	});
	return events.map((event) => ({
		...event,
		soldTickets: event.tickets.reduce((sum, ticket) => sum + ticket.quantity, 0),
		ticketTypes: event.ticketTypes.map((ticketType) => ({
			id: ticketType.id,
			name: ticketType.name,
			price: ticketType.price.valueOf(),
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
				bus: validatedData.bus,
				location: validatedData.location,
				maxTickets: Number(validatedData.maxTickets),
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

export const getEventTickets = async (eventId: string) => {
	const tickets = await prisma.ticket.findMany({
		where: { eventId },
		include: {
			customer: true,
			ticketType: true,
		},
		orderBy: { purchaseDate: "desc" },
	});
	return tickets.map((ticket) => ({
		id: ticket.id,
		quantity: ticket.quantity,
		totalPrice: ticket.totalPrice.valueOf(),
		status: ticket.status,
		purchaseDate: ticket.purchaseDate,
		customer: {
			id: ticket.customer.id,
			firstName: ticket.customer.firstName,
			lastName: ticket.customer.lastName,
		},
		ticketType: {
			id: ticket.ticketType.id,
			name: ticket.ticketType.name,
			price: ticket.ticketType.price,
		},
	}));
};

export const buyTicket = async (data: z.infer<typeof buyTicketSchema>) => {
	try {
		const validatedData = buyTicketSchema.parse(data);
		const quantity = Number(validatedData.quantity);

		const ticketType = await prisma.ticketType.findUnique({
			where: { id: validatedData.ticketTypeId },
		});

		if (!ticketType) {
			return { success: false, error: "Tickettyp nicht gefunden." };
		}

		const totalPrice = ticketType.price * quantity;

		const newTicket = await prisma.ticket.create({
			data: {
				customerId: validatedData.customerId,
				eventId: validatedData.eventId,
				ticketTypeId: validatedData.ticketTypeId,
				quantity,
				totalPrice,
			},
		});

		revalidatePath(`/veranstaltungen/${validatedData.eventId}`);
		return { success: true, ticket: newTicket };
	} catch (error) {
		console.error("Error buying ticket:", error);
		return { success: false, error: "Ticket konnte nicht erstellt werden." };
	}
};
