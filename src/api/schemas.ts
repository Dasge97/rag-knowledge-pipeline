import { z } from "zod";

export const crawlRequestSchema = z.object({
  baseUrl: z.string().url(),
  maxDepth: z.coerce.number().int().min(0).optional(),
  maxPages: z.coerce.number().int().min(1).optional()
});
