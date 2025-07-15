"use server";

import prisma from "@/lib/prisma";
import { Customer } from "@/prisma/generated";
import { createCustomerSchema } from "@/schemas/customer";
import z from "zod";

export const createCustomerAction = async ({
  first_name,
  last_name,
  telephone,
  emergency_contact,
  mobility_aid,
  is_member,
}: z.infer<typeof createCustomerSchema>) => {
  try {
    await prisma.customer.create({
      data: {
        first_name,
        last_name,
        telephone,
        emergency_contact,
        mobility_aid,
        is_member,
      },
    });
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const getSingleCustomerAction = async (id: string) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: {
        id,
      },
      include: {
        Event: true,
      },
    });

    return customer;
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const getAllCustomersAction = async () => {
  try {
    const customers = await prisma.customer.findMany();

    return customers;
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const updateCustomerAction = async (id: string, data: Customer) => {
  try {
    await prisma.customer.update({
      where: {
        id,
      },
      data,
    });
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const deleteCustomerAction = async (id: string) => {
  try {
    await prisma.customer.delete({
      where: {
        id,
      },
    });
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};
