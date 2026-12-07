"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { getCurrentUserName, isAdmin } from "@/lib/auth";
import { busCategoryError } from "@/lib/bus-category-rule";
import { inactiveChildError } from "@/lib/inactive-child-rule";
import { reserveTicketNumbers } from "@/lib/ticket-numbers";
import prisma from "@/prisma/client";
import type { Prisma, payment_method } from "../generated/prisma";
import {
  createTicketSchema,
  editSoldTicketSchema,
  markAsPaidSchema,
  sellTicketSchema,
  updateTicketSchema,
} from "../schemas";

export const getAllTickets = async () => {
  const tickets = await prisma.ticket.findMany({
    where: { status: "active" },
    include: {
      customer: {
        select: { id: true, firstName: true, lastName: true, isMember: true },
      },
      event: {
        select: { id: true, title: true, date: true, bus: true },
      },
      ticketType: {
        select: { id: true, name: true },
      },
    },
    orderBy: { purchaseDate: "desc" },
  });

  return tickets.map((t) => ({
    id: t.id,
    quantity: t.quantity,
    totalPrice: t.totalPrice.valueOf(),
    status: t.status,
    paymentStatus: t.paymentStatus,
    paymentMethod: t.paymentMethod,
    paidAt: t.paidAt,
    paidBy: t.paidBy,
    purchaseDate: t.purchaseDate,
    soldBy: t.soldBy,
    notes: t.notes,
    customer: t.customer,
    event: t.event,
    ticketType: t.ticketType,
  }));
};

export const getTicketById = async (id: string) => {
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      customer: {
        select: { id: true, firstName: true, lastName: true, isMember: true },
      },
      event: {
        select: { id: true, title: true, date: true, bus: true },
      },
      ticketType: {
        select: { id: true, name: true },
      },
    },
  });
  return ticket;
};

export const createTicketTypeAction = async (data: {
  eventId: string;
  title: string;
  price: string;
  category: "adult" | "child";
}) => {
  if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung für diese Aktion." };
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
        category: validatedData.category,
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

export const updateTicketTypeOrderAction = async (
  ticketTypeUpdates: { id: string; order: number }[],
) => {
  if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung für diese Aktion." };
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
  if (!(await isAdmin()))
    return { success: false, error: "Keine Berechtigung zum Löschen." };
  try {
    // Check if any tickets have been sold with this ticket type
    const soldTicketsCount = await prisma.ticket.count({
      where: { ticketTypeId: id },
    });

    if (soldTicketsCount > 0) {
      return {
        success: false,
        error: `Dieser Ticket-Typ kann nicht gelöscht werden, da bereits ${soldTicketsCount} Ticket(s) verkauft wurden.`,
      };
    }

    // Check if any waiting list entries reference this ticket type
    const waitingListCount = await prisma.waitingListTicketType.count({
      where: { ticketTypeId: id },
    });

    if (waitingListCount > 0) {
      return {
        success: false,
        error: `Dieser Ticket-Typ kann nicht gelöscht werden, da er in ${waitingListCount} Wartelisten-Einträgen verwendet wird.`,
      };
    }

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
  category: "adult" | "child";
}) => {
  if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung für diese Aktion." };
  try {
    const validatedData = updateTicketSchema.parse(data);
    const updatedTicketType = await prisma.ticketType.update({
      where: { id: validatedData.id },
      data: {
        name: validatedData.title,
        price: Number(validatedData.price),
        category: validatedData.category,
      },
    });

    revalidatePath(`/veranstaltungen/${validatedData.eventId}`, "page");
    return { success: true, ticketType: updatedTicketType };
  } catch (error) {
    console.error("Error updating ticket type:", error);
    return {
      success: false,
      error: "Fehler beim Aktualisieren des Ticket-Typs.",
    };
  }
};

export const sellTicket = async (data: z.infer<typeof sellTicketSchema>) => {
  try {
    // 1. Validate input
    const validated = sellTicketSchema.parse(data);

    // 2. Fetch event to check bus and capacity
    const event = await prisma.event.findUnique({
      where: { id: validated.eventId },
      include: {
        ticketTypes: true,
        tickets: { select: { quantity: true, status: true } },
      },
    });

    if (!event) return { success: false, error: "Event nicht gefunden" };

    // 3. Get ticket type and calculate price
    const ticketType = event.ticketTypes.find(
      (t) => t.id === validated.ticketTypeId,
    );
    if (!ticketType)
      return { success: false, error: "Tickettyp nicht gefunden" };

    const buyer = await prisma.customer.findUnique({
      where: { id: validated.customerId },
      select: { parentId: true },
    });
    if (buyer?.parentId && validated.quantity > 1) {
      return { success: false, error: "Für ein Kind gibt es 1 Ticket" };
    }

    const inactiveError = await inactiveChildError(validated.customerId);
    if (inactiveError) return { success: false, error: inactiveError };

    const categoryError = await busCategoryError(validated.eventId, validated.customerId, [validated.ticketTypeId]);
    if (categoryError) return { success: false, error: categoryError };

    // 4. Business rule: Check if bus tour and customer already has ticket
    if (event.bus) {
      if (validated.quantity > 1) {
        return { success: false, error: "Bei Busfahrten gibt es nur 1 Ticket pro Person" };
      }
      // Any ticket counts, also one in return: it can become active again.
      const existingTicket = await prisma.ticket.findFirst({
        where: { eventId: validated.eventId, customerId: validated.customerId },
      });

      if (existingTicket) {
        return {
          success: false,
          error: "Dieser Kunde hat bereits ein Ticket für diese Busfahrt",
        };
      }
    }

    // 5. Check capacity (only count active tickets)
    const soldCount = event.tickets
      .filter((t) => t.status === "active")
      .reduce((sum, t) => sum + t.quantity, 0);
    if (soldCount + validated.quantity > event.maxTickets) {
      return {
        success: false,
        error: "Nicht genügend Tickets verfügbar",
      };
    }

    // 6. Create individual tickets (one database record per ticket)
    // soldBy is taken from the signed-in user, not the client, so it can't be spoofed.
    const soldBy = await getCurrentUserName();
    const purchaseDate = new Date();
    const tickets = await prisma.$transaction(async (tx) => {
      const numbers = await reserveTicketNumbers(tx, validated.eventId, validated.quantity);
      const created = [];
      for (const ticketNumber of numbers) {
        created.push(
          await tx.ticket.create({
            data: {
              ticketNumber,
              customerId: validated.customerId,
              eventId: validated.eventId,
              ticketTypeId: validated.ticketTypeId,
              quantity: 1, // Always 1 per ticket
              totalPrice: ticketType.price,
              status: "active",
              soldBy,
              notes: validated.notes?.trim() || null,
              purchaseDate: purchaseDate,
            },
          }),
        );
      }
      return created;
    });

    // 7. Revalidate page
    revalidatePath(`/veranstaltungen/${validated.eventId}`);

    return { success: true, tickets };
  } catch (error) {
    console.error("Error selling ticket:", error);
    return { success: false, error: "Fehler beim Verkauf des Tickets" };
  }
};

export const updateSoldTicketAction = async (data: {
  ticketId: string;
  eventId: string;
  customerId: string;
  ticketTypeId: string;
  notes?: string;
}) => {
  try {
    const validated = editSoldTicketSchema.parse(data);

    // Fetch new ticket type to get the price
    const ticketType = await prisma.ticketType.findUnique({
      where: { id: validated.ticketTypeId },
    });
    if (!ticketType)
      return { success: false, error: "Tickettyp nicht gefunden" };

    // Fetch event to check bus tour constraint
    const event = await prisma.event.findUnique({
      where: { id: validated.eventId },
      select: { bus: true },
    });
    if (!event) return { success: false, error: "Event nicht gefunden" };

    const holder = await prisma.ticket.findUnique({
      where: { id: validated.ticketId },
      select: { customerId: true },
    });
    if (holder?.customerId !== validated.customerId) {
      const inactiveError = await inactiveChildError(validated.customerId);
      if (inactiveError) return { success: false, error: inactiveError };
    }

    // Bus tour constraint: new customer must not already have a different active ticket
    if (event.bus) {
      const current = await prisma.ticket.findUnique({
        where: { id: validated.ticketId },
        select: { customerId: true },
      });
      const changed = await prisma.ticket.findFirst({
        where: { id: validated.ticketId, customerId: validated.customerId, ticketTypeId: validated.ticketTypeId },
      });
      const categoryError = changed
        ? null
        : await busCategoryError(validated.eventId, validated.customerId, [validated.ticketTypeId]);
      if (categoryError) return { success: false, error: categoryError };

      const existingTicket =
        current?.customerId === validated.customerId
          ? null
          : await prisma.ticket.findFirst({
              where: { eventId: validated.eventId, customerId: validated.customerId },
            });
      if (existingTicket) {
        return {
          success: false,
          error: "Dieser Kunde hat bereits ein Ticket für diese Busfahrt",
        };
      }
    }

    await prisma.ticket.update({
      where: { id: validated.ticketId },
      data: {
        customerId: validated.customerId,
        ticketTypeId: validated.ticketTypeId,
        totalPrice: ticketType.price,
        notes: validated.notes?.trim() || null,
      },
    });

    revalidatePath(`/veranstaltungen/${validated.eventId}`);
    return { success: true };
  } catch (error) {
    console.error("Error updating sold ticket:", error);
    return { success: false, error: "Fehler beim Bearbeiten des Tickets" };
  }
};

export const deleteTicketAction = async (ticketId: string, eventId: string) => {
  if (!(await isAdmin()))
    return { success: false, error: "Keine Berechtigung zum Löschen." };
  try {
    await prisma.ticket.delete({ where: { id: ticketId } });
    revalidatePath(`/veranstaltungen/${eventId}`);
    return { success: true };
  } catch (error) {
    console.error("Error deleting ticket:", error);
    return { success: false, error: "Fehler beim Löschen des Tickets" };
  }
};

export const deleteTicketsAction = async (
  ticketIds: string[],
  eventId: string,
) => {
  if (!(await isAdmin()))
    return { success: false, error: "Keine Berechtigung zum Löschen." };
  try {
    const { count } = await prisma.ticket.deleteMany({
      where: { id: { in: ticketIds }, eventId },
    });
    revalidatePath(`/veranstaltungen/${eventId}`);
    return { success: true, count };
  } catch (error) {
    console.error("Error deleting tickets:", error);
    return { success: false, error: "Fehler beim Löschen der Tickets" };
  }
};

export const markTicketsAsPaid = async (data: {
  ticketIds: string[];
  eventId: string;
  paymentMethod: payment_method;
}) => {
  try {
    const validated = markAsPaidSchema.parse(data);

    // paidBy is taken from the signed-in user, not the client, so it can't be spoofed.
    const paidBy = await getCurrentUserName();

    const { count } = await prisma.ticket.updateMany({
      where: { id: { in: validated.ticketIds }, eventId: validated.eventId },
      data: {
        paymentStatus: "PAID",
        paymentMethod: validated.paymentMethod,
        paidAt: new Date(),
        paidBy,
      },
    });

    revalidatePath(`/veranstaltungen/${validated.eventId}`);
    revalidatePath("/tickets");

    return { success: true, count };
  } catch (error) {
    console.error("Error marking tickets as paid:", error);
    return { success: false, error: "Fehler beim Markieren der Zahlung" };
  }
};

export const markTicketAsPaid = async (
  ticketId: string,
  eventId: string,
  paymentMethod: payment_method,
) => markTicketsAsPaid({ ticketIds: [ticketId], eventId, paymentMethod });

export const markTicketsAsUnpaid = async (
  ticketIds: string[],
  eventId: string,
) => {
  try {
    const { count } = await prisma.ticket.updateMany({
      where: { id: { in: ticketIds }, eventId },
      data: {
        paymentStatus: "RESERVED",
        paymentMethod: null,
        paidAt: null,
        paidBy: null,
      },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);
    revalidatePath("/tickets");

    return { success: true, count };
  } catch (error) {
    console.error("Error resetting tickets payment:", error);
    return { success: false, error: "Fehler beim Zurücksetzen der Zahlung" };
  }
};

export const markTicketAsUnpaid = async (ticketId: string, eventId: string) => {
  try {
    await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        paymentStatus: "RESERVED",
        paymentMethod: null,
        paidAt: null,
        paidBy: null,
      },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);
    revalidatePath("/tickets");

    return { success: true };
  } catch (error) {
    console.error("Error resetting ticket payment:", error);
    return { success: false, error: "Fehler beim Zurücksetzen der Zahlung" };
  }
};

export const markTicketForReturn = async (
  ticketId: string,
  eventId: string,
) => {
  try {
    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: "rückgabe" },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);

    return { success: true, ticket };
  } catch (error) {
    console.error("Error marking ticket for return:", error);
    return { success: false, error: "Fehler beim Markieren des Tickets" };
  }
};

/** Undoes a return: tickets with status rückgabe become active again. */
export const cancelTicketReturns = async (
  ticketIds: string[],
  eventId: string,
) => {
  try {
    const { count } = await prisma.ticket.updateMany({
      where: { id: { in: ticketIds }, eventId, status: "rückgabe" },
      data: { status: "active" },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);

    return { success: true, count };
  } catch (error) {
    console.error("Error cancelling ticket returns:", error);
    return { success: false, error: "Fehler beim Abbrechen der Rückgabe" };
  }
};

export const markTicketsForReturn = async (
  ticketIds: string[],
  eventId: string,
) => {
  try {
    await prisma.ticket.updateMany({
      where: { id: { in: ticketIds } },
      data: { status: "rückgabe" },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);

    return { success: true };
  } catch (error) {
    console.error("Error marking tickets for return:", error);
    return { success: false, error: "Fehler beim Markieren der Tickets" };
  }
};

export const completeTicketRefund = async (data: {
  ticketId: string;
  eventId: string;
  waitingListCustomerId: string;
}) => {
  try {
    // Get the original ticket
    const originalTicket = await prisma.ticket.findUnique({
      where: { id: data.ticketId },
      include: { ticketType: true },
    });

    if (!originalTicket) {
      return { success: false, error: "Ticket nicht gefunden" };
    }

    if (originalTicket.status !== "rückgabe") {
      return {
        success: false,
        error: "Ticket ist nicht als Rückgabe markiert",
      };
    }

    // Get waiting list entry with all ticket types
    const waitingListEntry = await prisma.waitingList.findUnique({
      where: {
        customerId_eventId: {
          customerId: data.waitingListCustomerId,
          eventId: data.eventId,
        },
      },
      include: {
        waitingListTicketTypes: {
          orderBy: { requestedTickets: "desc" },
        },
      },
    });

    if (!waitingListEntry) {
      return {
        success: false,
        error: "Kunde nicht auf der Warteliste gefunden",
      };
    }

    // Bus tours: one ticket per person.
    const eventInfo = await prisma.event.findUnique({
      where: { id: data.eventId },
      select: { bus: true },
    });
    if (eventInfo?.bus) {
      const held = await prisma.ticket.findFirst({
        where: { eventId: data.eventId, customerId: data.waitingListCustomerId },
      });
      if (held) {
        return { success: false, error: "Dieser Kunde hat bereits ein Ticket für diese Busfahrt" };
      }
    }

    // Calculate total requested tickets across all types
    const totalRequested = waitingListEntry.waitingListTicketTypes.reduce(
      (sum, wltt) => sum + wltt.requestedTickets,
      0,
    );

    // Intelligent type matching: Try to find a match with the original ticket type first
    let ticketTypeToAssign = waitingListEntry.waitingListTicketTypes.find(
      (wltt) =>
        wltt.ticketTypeId === originalTicket.ticketTypeId &&
        wltt.requestedTickets > 0,
    );

    // If no match found, fall back to first available ticket type
    if (!ticketTypeToAssign) {
      ticketTypeToAssign = waitingListEntry.waitingListTicketTypes.find(
        (wltt) => wltt.requestedTickets > 0,
      );
    }

    if (!ticketTypeToAssign) {
      return {
        success: false,
        error: "Keine Tickettypen in der Warteliste gefunden",
      };
    }

    // Get the ticket type details for price
    const newTicketType = await prisma.ticketType.findUnique({
      where: { id: ticketTypeToAssign.ticketTypeId },
    });

    if (!newTicketType) {
      return { success: false, error: "Tickettyp nicht gefunden" };
    }

    const inactiveError = await inactiveChildError(data.waitingListCustomerId);
    if (inactiveError) return { success: false, error: inactiveError };

    const categoryError = await busCategoryError(data.eventId, data.waitingListCustomerId, [newTicketType.id]);
    if (categoryError) return { success: false, error: categoryError };

    // refundedBy is taken from the signed-in user, not the client, so it can't be spoofed.
    const refundedBy = await getCurrentUserName();

    // Transaction: Create refund record, transfer ticket to new customer with new type, update/remove from waiting list
    const operations: Prisma.PrismaPromise<unknown>[] = [
      // Create refunded ticket record for original customer's history
      prisma.refundedTicket.create({
        data: {
          customerId: originalTicket.customerId,
          eventId: data.eventId,
          ticketTypeId: originalTicket.ticketTypeId,
          totalPrice: originalTicket.totalPrice.valueOf(),
          // Keep how the original customer paid, so the payout can use the same route.
          paymentMethod: originalTicket.paymentMethod,
          originalPurchaseDate: originalTicket.purchaseDate,
          ticketNumber: originalTicket.ticketNumber,
          refundDate: new Date(),
          refundedBy,
        },
      }),
      // Transfer ticket to waiting list customer and change to requested ticket type.
      // The new owner hasn't paid yet, so the payment is reset along with it.
      prisma.ticket.update({
        where: { id: data.ticketId },
        data: {
          customerId: data.waitingListCustomerId,
          ticketTypeId: newTicketType.id,
          totalPrice: newTicketType.price,
          status: "active",
          paymentStatus: "RESERVED",
          paymentMethod: null,
          paidAt: null,
          paidBy: null,
        },
      }),
    ];

    // Handle partial fulfillment: reduce total by 1 ticket
    // On a bus tour one ticket satisfies the entry.
    if (totalRequested > 1 && !eventInfo?.bus) {
      // Reduce the assigned ticket type
      if (ticketTypeToAssign.requestedTickets > 1) {
        // Reduce quantity by 1
        operations.push(
          prisma.waitingListTicketType.update({
            where: { id: ticketTypeToAssign.id },
            data: {
              requestedTickets: ticketTypeToAssign.requestedTickets - 1,
            },
          }),
        );
      } else {
        // Remove this ticket type (quantity is 1)
        operations.push(
          prisma.waitingListTicketType.delete({
            where: { id: ticketTypeToAssign.id },
          }),
        );
      }
    } else {
      // Fully satisfied - remove entire waiting list entry with all ticket types
      operations.push(
        prisma.waitingList.delete({
          where: { id: waitingListEntry.id },
        }),
      );
    }

    await prisma.$transaction(operations);

    revalidatePath(`/veranstaltungen/${data.eventId}`);

    return { success: true };
  } catch (error) {
    console.error("Error completing refund:", error);
    return {
      success: false,
      error: "Fehler beim Abschließen der Rückerstattung",
    };
  }
};

export const completeTicketRefunds = async (data: {
  ticketIds: string[];
  eventId: string;
  waitingListCustomerIds: string[];
}) => {
  try {
    // Get all tickets being refunded and sort by purchase date to maintain ticket number order
    const tickets = await prisma.ticket.findMany({
      where: { id: { in: data.ticketIds } },
      include: { ticketType: true },
      orderBy: { purchaseDate: "asc" },
    });

    // Validate all tickets are marked for return
    const invalidTickets = tickets.filter((t) => t.status !== "rückgabe");
    if (invalidTickets.length > 0) {
      return {
        success: false,
        error: "Alle Tickets müssen als Rückgabe markiert sein",
      };
    }

    // Get waiting list entries for selected customers with all ticket types
    const waitingListEntries = await prisma.waitingList.findMany({
      where: {
        customerId: { in: data.waitingListCustomerIds },
        eventId: data.eventId,
      },
      include: {
        waitingListTicketTypes: {
          orderBy: { requestedTickets: "desc" },
        },
      },
    });

    // Bus tours: one ticket per person, and none for someone who already has one.
    const eventInfo = await prisma.event.findUnique({
      where: { id: data.eventId },
      select: { bus: true },
    });
    const holders = new Set<string>();
    if (eventInfo?.bus) {
      const held = await prisma.ticket.findMany({
        where: { eventId: data.eventId, customerId: { in: data.waitingListCustomerIds } },
        select: { customerId: true },
      });
      for (const ticket of held) holders.add(ticket.customerId);
    }

    const misfits = new Set<string>();
    for (const entry of waitingListEntries) {
      const requested = entry.waitingListTicketTypes.map((wltt) => wltt.ticketTypeId);
      const blocked =
        (await inactiveChildError(entry.customerId)) ??
        (await busCategoryError(data.eventId, entry.customerId, requested));
      if (blocked) misfits.add(entry.customerId);
    }

    // Calculate total requested tickets across all types for each entry
    const entriesWithTotals = waitingListEntries
      .filter((entry) => !holders.has(entry.customerId) && !misfits.has(entry.customerId))
      .map((entry) => ({
        ...entry,
        totalRequested: eventInfo?.bus
          ? 1
          : entry.waitingListTicketTypes.reduce((sum, wltt) => sum + wltt.requestedTickets, 0),
      }));

    if (entriesWithTotals.length === 0) {
      return { success: false, error: "Keiner der ausgewählten Kunden kann ein Ticket erhalten" };
    }

    // Calculate grand total requested
    const totalRequested = entriesWithTotals.reduce(
      (sum, entry) => sum + entry.totalRequested,
      0,
    );

    // Fetch all ticket types to get prices
    const ticketTypesMap = new Map();
    const allTicketTypeIds = entriesWithTotals.flatMap((e) =>
      e.waitingListTicketTypes.map((wltt) => wltt.ticketTypeId),
    );
    const ticketTypesData = await prisma.ticketType.findMany({
      where: { id: { in: allTicketTypeIds } },
    });
    for (const tt of ticketTypesData) {
      ticketTypesMap.set(tt.id, tt);
    }

    // Distribute tickets to customers based on their total requested amounts
    // Supports partial fulfillment: if customer wants 2 but only 1 available, give 1 and update waiting list
    const refundRecords: any[] = [];
    const ticketTransfers: any[] = [];
    const ticketTypeUpdates: any[] = [];
    const ticketTypeDeletes: string[] = [];
    const fulfilledCustomerIds: string[] = [];
    let ticketIndex = 0;

    // refundedBy is taken from the signed-in user, not the client, so it can't be spoofed.
    const refundedBy = await getCurrentUserName();

    for (const entry of entriesWithTotals) {
      const ticketsToGive = Math.min(
        entry.totalRequested,
        tickets.length - ticketIndex,
      );

      // Track remaining quantities for each ticket type during this entry's processing
      const remainingQuantities = new Map(
        entry.waitingListTicketTypes.map((wltt) => [
          wltt.ticketTypeId,
          wltt.requestedTickets,
        ]),
      );

      let ticketsGivenForEntry = 0;

      while (
        ticketsGivenForEntry < ticketsToGive &&
        ticketIndex < tickets.length
      ) {
        const originalTicket = tickets[ticketIndex];

        // Intelligent type matching: Try to find a match with the original ticket type first
        let selectedWltt = entry.waitingListTicketTypes.find((wltt) => {
          const qty = remainingQuantities.get(wltt.ticketTypeId) ?? 0;
          return wltt.ticketTypeId === originalTicket.ticketTypeId && qty > 0;
        });

        // If no match found, fall back to first available ticket type with remaining quantity
        if (!selectedWltt) {
          selectedWltt = entry.waitingListTicketTypes.find((wltt) => {
            const qty = remainingQuantities.get(wltt.ticketTypeId) ?? 0;
            return qty > 0;
          });
        }

        if (!selectedWltt) break;

        // Reduce the remaining quantity for this ticket type
        const currentRemaining =
          remainingQuantities.get(selectedWltt.ticketTypeId) ?? 0;
        remainingQuantities.set(
          selectedWltt.ticketTypeId,
          currentRemaining - 1,
        );

        // Get the ticket type for this assignment
        const newTicketType = ticketTypesMap.get(selectedWltt.ticketTypeId);
        if (!newTicketType) {
          ticketIndex++;
          continue;
        }

        // Create refund record for original customer
        refundRecords.push({
          customerId: originalTicket.customerId,
          eventId: data.eventId,
          ticketTypeId: originalTicket.ticketTypeId,
          totalPrice: originalTicket.totalPrice.valueOf(),
          // Keep how the original customer paid, so the payout can use the same route.
          paymentMethod: originalTicket.paymentMethod,
          originalPurchaseDate: originalTicket.purchaseDate,
          ticketNumber: originalTicket.ticketNumber,
          refundDate: new Date(),
          refundedBy,
        });

        // Transfer ticket to new customer with new ticket type.
        // The new owner hasn't paid yet, so the payment is reset along with it.
        ticketTransfers.push(
          prisma.ticket.update({
            where: { id: originalTicket.id },
            data: {
              customerId: entry.customerId,
              ticketTypeId: newTicketType.id,
              totalPrice: newTicketType.price,
              status: "active",
              paymentStatus: "RESERVED",
              paymentMethod: null,
              paidAt: null,
              paidBy: null,
            },
          }),
        );

        ticketsGivenForEntry++;
        ticketIndex++;
      }

      // Update or remove from waiting list based on fulfillment
      if (ticketsToGive >= entry.totalRequested) {
        // Fully satisfied - mark for removal from waiting list
        fulfilledCustomerIds.push(entry.customerId);
      } else {
        // Partially satisfied - reduce ticket type quantities based on what was actually used
        for (const wltt of entry.waitingListTicketTypes) {
          const originalRequested = wltt.requestedTickets;
          const remaining = remainingQuantities.get(wltt.ticketTypeId) || 0;
          const consumed = originalRequested - remaining;

          if (consumed <= 0) continue;

          if (remaining <= 0) {
            // Delete this ticket type entirely (all consumed)
            ticketTypeDeletes.push(wltt.id);
          } else {
            // Reduce quantity to remaining amount
            ticketTypeUpdates.push(
              prisma.waitingListTicketType.update({
                where: { id: wltt.id },
                data: {
                  requestedTickets: remaining,
                },
              }),
            );
          }
        }
      }

      if (ticketIndex >= tickets.length) break;
    }

    // Process refunds in a transaction
    await prisma.$transaction([
      // Create refund records for original customers' history
      ...refundRecords.map((refundData) =>
        prisma.refundedTicket.create({ data: refundData }),
      ),
      // Transfer tickets to new customers
      ...ticketTransfers,
      // Update ticket type quantities for partially fulfilled requests
      ...ticketTypeUpdates,
      // Delete fully consumed ticket types
      ...(ticketTypeDeletes.length > 0
        ? [
            prisma.waitingListTicketType.deleteMany({
              where: {
                id: { in: ticketTypeDeletes },
              },
            }),
          ]
        : []),
      // Remove fully fulfilled customers from waiting list
      ...(fulfilledCustomerIds.length > 0
        ? [
            prisma.waitingList.deleteMany({
              where: {
                customerId: { in: fulfilledCustomerIds },
                eventId: data.eventId,
              },
            }),
          ]
        : []),
    ]);

    revalidatePath(`/veranstaltungen/${data.eventId}`);

    return { success: true };
  } catch (error) {
    console.error("Error completing batch refund:", error);
    return {
      success: false,
      error: "Fehler beim Abschließen der Rückerstattungen",
    };
  }
};

export const updateRefundStatus = async (
  refundedTicketId: string,
  eventId: string,
  status: "pending" | "completed" | "benachrichtigt",
) => {
  try {
    await prisma.refundedTicket.update({
      where: { id: refundedTicketId },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);

    return { success: true };
  } catch (error) {
    console.error("Error updating refund status:", error);
    return {
      success: false,
      error: "Fehler beim Aktualisieren des Rückerstattungsstatus",
    };
  }
};

export const updateRefundStatuses = async (
  refundedTicketIds: string[],
  eventId: string,
  status: "pending" | "completed" | "benachrichtigt",
) => {
  try {
    await prisma.refundedTicket.updateMany({
      where: { id: { in: refundedTicketIds } },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
    });

    revalidatePath(`/veranstaltungen/${eventId}`);

    return { success: true };
  } catch (error) {
    console.error("Error updating refund statuses:", error);
    return {
      success: false,
      error: "Fehler beim Aktualisieren der Rückerstattungsstatus",
    };
  }
};
