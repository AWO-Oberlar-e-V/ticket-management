"use server";

import { revalidatePath } from "next/cache";
import type * as z from "zod";
import { createCustomerSchema } from "@/lib/schemas";
import prisma from "@/prisma/client";

export const getCustomers = async () => {
	const customers = await prisma.customer.findMany();
	return customers;
};

export const createCustomer = async (data: z.infer<typeof createCustomerSchema>) => {
	console.log("Creating customer with data:", data);
	try {
		const validatedData = createCustomerSchema.parse(data);
		const newCustomer = await prisma.customer.create({
			data: validatedData,
		});
		revalidatePath("/kunden");
		return { success: true, customer: newCustomer };
	} catch (error) {
		console.error("Error creating customer:", error);
		return { success: false, error: "Failed to create customer." };
	}
};

export const deleteCustomer = async (customerId: string) => {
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
