import type { Prisma } from "@/lib/generated/prisma";
import prisma from "@/prisma/client";

/** The smallest positive numbers not in `used`. */
function freeNumbers(used: Set<number>, count: number): number[] {
  const numbers: number[] = [];
  for (let n = 1; numbers.length < count; n++) {
    if (!used.has(n)) numbers.push(n);
  }
  return numbers;
}

/**
 * Numbers for new tickets of an event. Must run inside a transaction: the lock
 * keeps two sales at the same moment from taking the same number.
 */
export async function reserveTicketNumbers(
  tx: Prisma.TransactionClient,
  eventId: string,
  count: number,
): Promise<number[]> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${eventId}))`;
  const existing = await tx.ticket.findMany({
    where: { eventId },
    select: { ticketNumber: true },
  });
  return freeNumbers(new Set(existing.map((t) => t.ticketNumber ?? 0)), count);
}

/**
 * Gives tickets from before numbers were stored the number the list showed for
 * them: purchase order, ties by id. Does nothing once every ticket has one.
 */
export async function backfillTicketNumbers(): Promise<void> {
  const missing = await prisma.ticket.findMany({
    where: { ticketNumber: null },
    select: { eventId: true },
    distinct: ["eventId"],
  });

  for (const { eventId } of missing) {
    await prisma.$transaction(async (tx) => {
      const open = await tx.ticket.findMany({
        where: { eventId, ticketNumber: null },
        select: { id: true, purchaseDate: true },
      });
      open.sort(
        (a, b) => a.purchaseDate.getTime() - b.purchaseDate.getTime() || a.id.localeCompare(b.id),
      );
      const numbers = await reserveTicketNumbers(tx, eventId, open.length);
      for (const [index, ticket] of open.entries()) {
        await tx.ticket.update({ where: { id: ticket.id }, data: { ticketNumber: numbers[index] } });
      }
    });
  }
}
