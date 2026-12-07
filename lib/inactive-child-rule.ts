import { isInactive } from "@/lib/age";
import prisma from "@/prisma/client";

/** Server side: a child who is 18 can no longer be chosen. */
export const inactiveChildError = async (customerId: string): Promise<string | null> => {
	const customer = await prisma.customer.findUnique({
		where: { id: customerId },
		select: { firstName: true, lastName: true, parentId: true, birthDate: true },
	});
	return customer && isInactive(customer)
		? `${customer.firstName} ${customer.lastName} ist 18 und als Kind nicht mehr auswählbar`
		: null;
};
