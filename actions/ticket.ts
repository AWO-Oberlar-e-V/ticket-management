"use server";

import prisma from "@/lib/prisma";

export const createTicketAction = async ({
  eventId,
  price,
  type,
}: {
  eventId: string;
  price: number;
  type: string;
}) => {
  try {
    await prisma.ticket.create({
      data: {
        type,
        eventId,
        price,
      },
    });
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};
