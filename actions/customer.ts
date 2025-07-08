"use server";

import prisma from "@/lib/prisma";

export const createCustomerAction = async () => {
  try {
    const customer = await prisma.customer.create({
      data: {
        first_name: "Mert",
        last_name: "Lehmann",
        telephone: "+49-1387-24254744",
        emergency_contact: "+49-1387-24254744",
        mobility_aid: "none",
        is_member: true,
      },
    });
    console.log(customer);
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

    console.log(customer);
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
