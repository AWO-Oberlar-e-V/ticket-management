import { z } from "zod";

export const createCustomerSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  telephone: z.string(),
  emergency_contact: z.string(),
  is_member: z.boolean(),
  mobility_aid: z.enum(["wheelchair", "walker", "none"]),
});
