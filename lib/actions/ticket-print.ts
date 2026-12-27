"use server";

import { getSession } from "@/lib/auth";
import { readableCode, verifyUrl } from "@/lib/ticket-signature";
import prisma from "@/prisma/client";

export type TicketPrintData = {
  id: string;
  ticketNumber: number;
  customerName: string;
  isChild: boolean;
  ticketTypeName: string;
  price: number;
  eventId: string;
  hasImage: boolean;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  bus: boolean;
  url: string;
  code: string;
};

/** Data for printing. Only paid, active tickets can be printed. */
export async function getTicketPrintData(
  ticketIds: string[],
): Promise<
  | { success: true; tickets: TicketPrintData[]; isTest: boolean }
  | { success: false; error: string }
> {
  const session = await getSession();
  if (!session || session.user.banned) {
    return { success: false, error: "Nicht angemeldet" };
  }
  if (ticketIds.length === 0 || ticketIds.length > 200) {
    return { success: false, error: "Keine Tickets ausgewählt" };
  }

  const tickets = await prisma.ticket.findMany({
    where: { id: { in: ticketIds } },
    include: {
      customer: true,
      ticketType: true,
      event: { include: { image: { select: { eventId: true } } } },
    },
  });

  const notPrintable = tickets.filter(
    (t) =>
      t.paymentStatus !== "PAID" || t.status !== "active" || !t.ticketNumber,
  );
  if (tickets.length !== new Set(ticketIds).size || notPrintable.length > 0) {
    return {
      success: false,
      error: "Nur bezahlte Tickets ohne Rückgabe können gedruckt werden",
    };
  }

  tickets.sort(
    (a, b) =>
      a.event.date.getTime() - b.event.date.getTime() ||
      (a.ticketNumber ?? 0) - (b.ticketNumber ?? 0),
  );

  return {
    success: true,
    isTest: process.env.APP_ENVIRONMENT === "test",
    tickets: tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber as number,
      customerName: `${t.customer.firstName} ${t.customer.lastName}`.trim(),
      isChild: Boolean(t.customer.parentId),
      ticketTypeName: t.ticketType.name,
      price: t.ticketType.price,
      eventId: t.eventId,
      hasImage: t.event.image !== null,
      eventTitle: t.event.title,
      eventDate: t.event.date.toISOString(),
      eventTime: t.event.time,
      eventLocation: t.event.location,
      bus: t.event.bus,
      url: verifyUrl(t),
      code: readableCode(t),
    })),
  };
}
