"use server";

import prisma from "@/lib/prisma";
import { Customer } from "@/prisma/generated";

export const createCustomerAction = async () => {
  try {
    await prisma.customer.create({
      data: {
        first_name: "Mert",
        last_name: "Lehmann",
        telephone: "+49-1387-24254744",
        emergency_contact: "+49-1387-24254744",
        mobility_aid: "none",
        is_member: true,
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
    const customers = await prisma.customer.findMany({
      include: {
        Event: true,
      },
    });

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
