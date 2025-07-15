import z from "zod";

export const createEventSchema = z.object({
  title: z.string().min(3).max(100),
  created_by: z.string(),
  place: z.string(),
  time: z.string(),
  date: z.date(),
});
