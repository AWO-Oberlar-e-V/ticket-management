import z from "zod";

export const createTicketSchema = z.object({
  eventId: z.string(),
  title: z.string(),
  price: z.coerce.number(),
});
