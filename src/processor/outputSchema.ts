import { z } from "zod";

const nullableString = z.union([z.string(), z.null()]);

export const rawExtractedRuleSchema = z.object({
  rule_type: z.string().optional(),
  scope: z.string().optional(),
  product_name: nullableString.optional(),
  category: nullableString.optional(),
  condition: z.string().optional(),
  action: z.string().optional(),
  intent: z.string().optional(),
  context: z.string().optional(),
  reason: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  full_text: z.string().optional(),
  source_url: z.string().optional()
});

export const extractedRuleSchema = z
  .object({
    rule_type: z.enum(["safety", "operation", "transport", "recommendation", "restriction"]),
    scope: z.enum(["product", "category", "general"]),
    product_name: z.string().nullable(),
    category: z.string().nullable(),
    condition: z.string().min(5),
    action: z.string().min(5),
    intent: z.string().min(8),
    context: z.string().min(8),
    reason: z.string().min(8),
    keywords: z.array(z.string().min(2)).min(2),
    full_text: z.string().min(12),
    source_url: z.string().url(),
    schema_version: z.string().min(1),
    confidence: z.number().min(0).max(1),
    applicability: z.string().min(8),
    evidence_text: z.string().min(8)
  })
  .superRefine((value, ctx) => {
    if (value.scope === "product" && (!value.product_name || value.product_name.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "product_name is required when scope is product",
        path: ["product_name"]
      });
    }

    if (value.scope === "category" && (!value.category || value.category.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "category is required when scope is category",
        path: ["category"]
      });
    }

    if (value.scope === "general" && (value.product_name || value.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "product_name/category must be null when scope is general"
      });
    }
  });

export const extractedRulesArraySchema = z.array(rawExtractedRuleSchema);

export type RawExtractedRule = z.infer<typeof rawExtractedRuleSchema>;
export type EnrichedExtractedRule = z.infer<typeof extractedRuleSchema>;
