"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { createCustomerSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";
import { isAdmin } from "@/lib/auth";

export const getCustomers = async () => {
	const customers = await prisma.customer.findMany();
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
		},
		orderBy: { lastName: "asc" },
	});

	return customers;
};

export const getCustomerById = async (customerId: string) => {
	const customer = await prisma.customer.findUnique({
		where: { id: customerId },
		include: {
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

export const createCustomer = async (data: z.infer<typeof createCustomerSchema>) => {
	try {
		const validatedData = createCustomerSchema.parse(data);
		const newCustomer = await prisma.customer.create({
			data: { ...validatedData, email: validatedData.email || null },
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
		const validatedData = createCustomerSchema.parse(data);
		const updatedCustomer = await prisma.customer.update({
			where: { id: customerId },
			data: { ...validatedData, email: validatedData.email || null },
		});
		revalidatePath("/kunden");
		return { success: true, customer: updatedCustomer };
	} catch (error) {
		console.error("Error updating customer:", error);
		return { success: false, error: "Failed to update customer." };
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
