"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { isAdmin } from "@/lib/auth";
import { createEventSchema, updateEventSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";

export const getEventById = async (eventId: string) => {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      image: { select: { updatedAt: true } },
      ticketTypes: true,
      tickets: {
        include: {
          customer: {
            select: {
              parentId: true,
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              isMember: true,
              mobilityAid: true,
              emergencyContact: true,
            },
          },
          ticketType: { select: { id: true, name: true, price: true, category: true } },
        },
        orderBy: { purchaseDate: "desc" },
      },
      waitingLists: {
        include: {
          customer: {
            select: {
              parentId: true,
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              isMember: true,
            },
          },
          waitingListTicketTypes: {
            include: {
              ticketType: {
                select: { id: true, name: true, price: true },
              },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      refundedTickets: {
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              isMember: true,
            },
          },
          ticketType: {
            select: { id: true, name: true, price: true },
          },
        },
        orderBy: { refundDate: "desc" },
      },
    },
  });
  if (!event) {
    return null;
  }

  const soldTicketsCount = event.tickets.reduce(
    (sum, t) => sum + t.quantity,
    0,
  );
  const remainingCapacity = event.maxTickets - soldTicketsCount;

  return {
    ...event,
    soldTicketsCount,
    remainingCapacity,
    ticketTypes: event.ticketTypes.map((ticketType) => ({
      id: ticketType.id,
      name: ticketType.name,
      price: ticketType.price.valueOf(),
      category: ticketType.category,
      eventId: ticketType.eventId,
      order: ticketType.order,
    })),
    tickets: event.tickets.map((t) => ({
      ...t,
      totalPrice: t.totalPrice.valueOf(),
    })),
    waitingLists: event.waitingLists,
    refundedTickets: event.refundedTickets.map((r) => ({
      ...r,
      totalPrice: r.totalPrice.valueOf(),
    })),
  };
};

export const getEvents = async () => {
  const events = await prisma.event.findMany({
    include: {
      ticketTypes: true,
      tickets: {
        where: { status: "active" },
        select: { quantity: true },
      },
    },
  });
  return events.map((event) => ({
    ...event,
    ticketTypes: event.ticketTypes.map((ticketType) => ({
      id: ticketType.id,
      name: ticketType.name,
      price: ticketType.price.valueOf(),
    })),
    soldTickets: event.tickets.reduce((sum, t) => sum + t.quantity, 0),
  }));
};

export const createEvent = async (data: z.infer<typeof createEventSchema>) => {
  if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung für diese Aktion." };
  try {
    const validatedData = createEventSchema.parse(data);

    const newEvent = await prisma.event.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        date: new Date(validatedData.date),
        time: validatedData.time,
        location: validatedData.location,
        maxTickets: Number(validatedData.maxTickets),
        bus: validatedData.bus,
        ticketTypes: {
          create: validatedData.ticketTypes.map((ticketType) => ({
            name: ticketType.name,
            price: Number(ticketType.price),
            category: ticketType.category,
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
  if (!(await isAdmin()))
    return { success: false, error: "Keine Berechtigung zum Löschen." };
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
  if (!(await isAdmin()))
    return { success: false, error: "Keine Berechtigung zum Löschen." };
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

export const updateEvent = async (
  eventId: string,
  data: z.infer<typeof updateEventSchema>,
) => {
  if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung für diese Aktion." };
  try {
    const validatedData = updateEventSchema.parse(data);

    const existing = await prisma.event.findUnique({
      where: { id: eventId },
      select: { bus: true },
    });
    if (existing && !existing.bus && validatedData.bus) {
      const perCustomer = await prisma.ticket.groupBy({
        by: ["customerId"],
        where: { eventId },
        _sum: { quantity: true },
      });
      if (perCustomer.some((c) => (c._sum.quantity ?? 0) > 1)) {
        return {
          success: false,
          error: "Bustour nicht möglich: Mindestens ein Kunde hat mehrere Karten.",
        };
      }
    }

    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: {
        title: validatedData.title,
        description: validatedData.description,
        date: new Date(validatedData.date),
        time: validatedData.time,
        location: validatedData.location,
        maxTickets: Number(validatedData.maxTickets),
        bus: validatedData.bus,
      },
    });

    revalidatePath("/veranstaltungen");
    revalidatePath(`/veranstaltungen/${eventId}`);
    return { success: true, event: updatedEvent };
  } catch (error) {
    console.error("Error updating event:", error);
    return { success: false, error: "Failed to update event." };
  }
};

/**
 * Upcoming events for the dashboard: sold tickets (status active), tickets in
 * return (status rückgabe) and the total capacity.
 */
export const getUpcomingEventsOverview = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const events = await prisma.event.findMany({
    where: { date: { gte: today } },
    orderBy: { date: "asc" },
    select: {
      id: true,
      title: true,
      date: true,
      time: true,
      location: true,
      bus: true,
      maxTickets: true,
      tickets: {
        where: { status: { in: ["active", "rückgabe"] } },
        select: { quantity: true, status: true },
      },
    },
  });

  return events.map((event) => ({
    id: event.id,
    title: event.title,
    date: event.date.toISOString(),
    time: event.time,
    location: event.location,
    bus: event.bus,
    maxTickets: event.maxTickets,
    soldTickets: event.tickets
      .filter((t) => t.status === "active")
      .reduce((sum, t) => sum + t.quantity, 0),
    returnedTickets: event.tickets
      .filter((t) => t.status === "rückgabe")
      .reduce((sum, t) => sum + t.quantity, 0),
  }));
};
