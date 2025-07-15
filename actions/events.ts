"use server";

import prisma from "@/lib/prisma";

export const creatEventAction = async ({
  title,
  created_by,
  place,
  time,
  date,
}: {
  title: string;
  created_by: string;
  place: string;
  time: string;
  date: Date;
}) => {
  await prisma.event.create({
    data: {
      title,
      created_by,
      place,
      time,
      date,
    },
  });
};

export const getAllEventsAction = async () => {
  try {
    const events = await prisma.event.findMany();
    return events;
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};

export const deleteEventAction = async (id: string) => {
  try {
    await prisma.event.delete({
      where: {
        id,
      },
      include: {
        tickets: true,
      },
    });
  } catch (error) {
    console.log(JSON.stringify(error, null, 2));
  }
};
