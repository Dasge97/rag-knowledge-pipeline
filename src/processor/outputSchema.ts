import { z } from "zod";

export const extractedRuleSchema = z.object({
  condition: z.string().min(1),
  action: z.string().min(1),
  full_text: z.string().min(1)
});

export const extractedRulesArraySchema = z.array(extractedRuleSchema);
