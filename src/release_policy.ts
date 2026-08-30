import { z } from "zod";

export const releaseRequestSchema = z.object({
  creatorId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  assetId: z.string().uuid(),
  productName: z.string().min(1).max(120),
  visualBrief: z.string().min(10).max(1000),
  subscriberIds: z.array(z.string().min(1).max(80)).max(500).default([]),
  containsSensitiveHealthData: z.boolean().default(false)
}).strict();

export type ReleaseRequest = z.infer<typeof releaseRequestSchema>;

export type ReleaseDecision =
  | { approved: true; prompt: string }
  | { approved: false; reason: "sensitive_health_data" };

export function decideRelease(input: ReleaseRequest): ReleaseDecision {
  if (input.containsSensitiveHealthData) {
    return { approved: false, reason: "sensitive_health_data" };
  }

  return {
    approved: true,
    prompt: `Creator-commerce product image for ${input.productName}. ${input.visualBrief}. No people, patient records, names, or identifying text.`
  };
}
