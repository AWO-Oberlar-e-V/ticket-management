import { categoryRuleMessage, typesFor } from "@/lib/ticket-category";
import prisma from "@/prisma/client";

/** Server side of the bus rule: null if every ticket type fits the person. */
export const busCategoryError = async (
	eventId: string,
	customerId: string,
	ticketTypeIds: string[],
): Promise<string | null> => {
	const event = await prisma.event.findUnique({ where: { id: eventId }, select: { bus: true } });
	if (!event?.bus) return null;
	const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { parentId: true } });
	if (!customer) return null;
	const types = await prisma.ticketType.findMany({ where: { id: { in: ticketTypeIds } } });
	return typesFor(true, customer, types).length === types.length ? null : categoryRuleMessage(customer);
};
