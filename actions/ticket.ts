"use server";

import prisma from "@/lib/prisma";

export const createTicketTypeAction = async ({
  eventId,
  title,
  price,
}: {
  eventId: string;
  title: string;
  price: number;
}) => {
  try {
    // Get the current highest order for this event
    const existingTypes = await prisma.ticketType.findMany({
      where: { eventId },
      orderBy: { order: "desc" },
      take: 1,
    });

    const nextOrder = existingTypes.length > 0 ? existingTypes[0].order + 1 : 0;

    const ticket = await prisma.ticketType.create({
      data: {
        title,
        eventId,
        price,
        order: nextOrder,
      },
    });
    return ticket;
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const updateTicketTypeOrderAction = async (
  ticketTypeUpdates: { id: string; order: number }[],
) => {
  try {
    console.log("Updating ticket type orders:", ticketTypeUpdates);

    const result = await prisma.$transaction(
      ticketTypeUpdates.map(({ id, order }) =>
        prisma.ticketType.update({
          where: { id },
          data: { order },
        }),
      ),
    );

    console.log("Update successful:", result);
    return { success: true };
  } catch (error) {
    console.error("Error updating ticket type orders:", error);
    return { success: false, error };
  }
};
