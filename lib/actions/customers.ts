"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { isGrownUp } from "@/lib/age";
import type { mobility_aid } from "@/lib/generated/prisma";
import { childSchema, createCustomerSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";
import { isAdmin } from "@/lib/auth";

export const getCustomers = async () => {
	const customers = await prisma.customer.findMany({
		include: { children: { orderBy: { birthDate: "asc" } }, parent: true },
	});
	return customers;
};

export const getCustomersForCombobox = async () => {
	const customers = await prisma.customer.findMany({
		select: {
			id: true,
			firstName: true,
			lastName: true,
			phone: true,
			isMember: true,
			parentId: true,
			birthDate: true,
			parent: { select: { firstName: true, lastName: true } },
		},
		orderBy: { lastName: "asc" },
	});

	return customers;
};

export const getCustomerById = async (customerId: string) => {
	const customer = await prisma.customer.findUnique({
		where: { id: customerId },
		include: {
			parent: true,
			children: { orderBy: { birthDate: "asc" } },
			tickets: {
				include: {
					event: true,
					ticketType: true,
				},
			},
			refundedTickets: {
				include: {
					event: true,
					ticketType: true,
				},
				orderBy: {
					refundDate: "desc",
				},
			},
		},
	});
	return customer;
};

type ChildInput = z.infer<typeof childSchema>;
type AdultData = {
	phone: string;
	emergencyContact: string;
	mobilityAid: mobility_aid;
	isMember: boolean;
};

/** What a child takes over from the adult. */
const fromAdult = (adult: AdultData) => ({
	phone: adult.phone,
	emergencyContact: adult.emergencyContact,
	mobilityAid: adult.mobilityAid,
	isMember: adult.isMember,
});

const childData = (child: ChildInput) => ({
	firstName: child.firstName,
	lastName: child.lastName,
	birthDate: new Date(child.birthDate),
});

/** First name, last name and birth date identify a child. */
const childConflict = async (children: ChildInput[]): Promise<string | null> => {
	const seen = new Set<string>();
	for (const child of children) {
		// An existing child may have grown up; only new or changed dates are checked.
		const stored = child.childId
			? await prisma.customer.findUnique({ where: { id: child.childId }, select: { birthDate: true } })
			: null;
		if (stored?.birthDate?.toISOString().slice(0, 10) !== child.birthDate) {
			if (new Date(child.birthDate) > new Date()) {
				return "Das Geburtsdatum liegt in der Zukunft.";
			}
			if (isGrownUp(child.birthDate)) {
				return `${child.firstName} ${child.lastName} ist schon 18 und kann nicht als Kind angelegt werden.`;
			}
		}
		const key = `${child.firstName.toLowerCase()}|${child.lastName.toLowerCase()}|${child.birthDate}`;
		const other = await prisma.customer.findFirst({
			where: {
				parentId: { not: null },
				firstName: { equals: child.firstName, mode: "insensitive" },
				lastName: { equals: child.lastName, mode: "insensitive" },
				birthDate: new Date(child.birthDate),
				...(child.childId ? { id: { not: child.childId } } : {}),
			},
		});
		if (other || seen.has(key)) {
			return `Das Kind ${child.firstName} ${child.lastName} mit diesem Geburtsdatum gibt es schon.`;
		}
		seen.add(key);
	}
	return null;
};

export const createCustomer = async (data: z.infer<typeof createCustomerSchema>) => {
	try {
		const { children, ...adult } = createCustomerSchema.parse(data);
		const conflict = await childConflict(children);
		if (conflict) return { success: false, error: conflict };

		const newCustomer = await prisma.customer.create({
			data: {
				...adult,
				email: adult.email || null,
				children: { create: children.map((child) => ({ ...childData(child), ...fromAdult(adult) })) },
			},
		});
		revalidatePath("/kunden");
		return { success: true, customer: newCustomer };
	} catch (error) {
		console.error("Error creating customer:", error);
		return { success: false, error: "Failed to create customer." };
	}
};

export const updateCustomer = async (customerId: string, data: z.infer<typeof createCustomerSchema>) => {
	try {
		const { children, ...adult } = createCustomerSchema.parse(data);
		const conflict = await childConflict(children);
		if (conflict) return { success: false, error: conflict };

		const existing = await prisma.customer.findMany({
			where: { parentId: customerId },
			include: { _count: { select: { tickets: true, waitingLists: true, refundedTickets: true } } },
		});
		const kept = new Set(children.map((c) => c.childId).filter(Boolean));
		const removed = existing.filter((c) => !kept.has(c.id));
		const inUse = removed.find((c) => c._count.tickets + c._count.waitingLists + c._count.refundedTickets > 0);
		if (inUse) {
			return {
				success: false,
				error: `${inUse.firstName} ${inUse.lastName} hat Tickets oder Einträge und kann nicht entfernt werden.`,
			};
		}

		const updatedCustomer = await prisma.$transaction(async (tx) => {
			const updated = await tx.customer.update({
				where: { id: customerId },
				data: { ...adult, email: adult.email || null },
			});
			await tx.customer.deleteMany({ where: { id: { in: removed.map((c) => c.id) } } });
			for (const child of children) {
				const values = { ...childData(child), ...fromAdult(adult) };
				if (child.childId) {
					// parentId in the filter: only own children can be changed here.
					await tx.customer.updateMany({ where: { id: child.childId, parentId: customerId }, data: values });
				} else {
					await tx.customer.create({ data: { ...values, parentId: customerId } });
				}
			}
			return updated;
		});
		revalidatePath("/kunden");
		return { success: true, customer: updatedCustomer };
	} catch (error) {
		console.error("Error updating customer:", error);
		return { success: false, error: "Failed to update customer." };
	}
};

/** A grown-up child becomes a customer of its own; tickets stay with the person. */
export const makeIndependentCustomer = async (childId: string) => {
	try {
		const child = await prisma.customer.findUnique({
			where: { id: childId },
			select: { parentId: true, birthDate: true },
		});
		if (!child?.parentId || !child.birthDate || !isGrownUp(child.birthDate)) {
			return { success: false, error: "Das geht erst ab 18 Jahren." };
		}
		await prisma.customer.update({ where: { id: childId }, data: { parentId: null } });
		revalidatePath("/kunden", "layout");
		return { success: true };
	} catch (error) {
		console.error("Error making child independent:", error);
		return { success: false, error: "Fehler beim Anlegen des eigenständigen Kunden." };
	}
};

/** A child's own data: name and birth date. */
export const updateChild = async (childId: string, data: ChildInput) => {
	try {
		const child = { ...childSchema.parse(data), childId };
		const conflict = await childConflict([child]);
		if (conflict) return { success: false, error: conflict };
		await prisma.customer.updateMany({
			where: { id: childId, parentId: { not: null } },
			data: childData(child),
		});
		revalidatePath("/kunden");
		return { success: true };
	} catch (error) {
		console.error("Error updating child:", error);
		return { success: false, error: "Fehler beim Speichern des Kindes." };
	}
};

export const deleteCustomer = async (customerId: string) => {
	if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung zum Löschen." };
	try {
		await prisma.customer.delete({
			where: { id: customerId },
		});
		revalidatePath("/kunden");
		return { success: true };
	} catch (error) {
		console.error("Error deleting customer:", error);
		return { success: false, error: "Failed to delete customer." };
	}
};

export const deleteSelectedCustomers = async (customerIds: string[]) => {
	if (!(await isAdmin())) return { success: false, error: "Keine Berechtigung zum Löschen." };
	try {
		await prisma.customer.deleteMany({
			where: { id: { in: customerIds } },
		});
		revalidatePath("/kunden");
		return { success: true };
	} catch (error) {
		console.error("Error deleting selected customers:", error);
		return { success: false, error: "Failed to delete selected customers." };
	}
};
