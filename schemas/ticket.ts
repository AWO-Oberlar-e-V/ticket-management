import z from "zod";

export const createTicketSchema = z.object({
  type: z.string(),
  eventId: z.string(),
  price: z.coerce.number(),
});
