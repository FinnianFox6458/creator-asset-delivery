import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import OpenAI from "openai";
import type { ReleaseRequest } from "./release_policy.js";
import { decideRelease } from "./release_policy.js";

export type ReleaseResult =
  | { status: "rejected"; reason: "sensitive_health_data" }
  | {
      status: "ready";
      assetId: string;
      storedAt: string;
      subscriberUpdates: Array<{ subscriberId: string; assetId: string; state: "ready" }>;
    };

export interface ImageGenerator {
  generate(prompt: string, assetId: string): Promise<string>;
}

export class InfraiImageGenerator implements ImageGenerator {
  private readonly client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({
      apiKey,
      baseURL: "https://api.infrai.cc/v1",
      maxRetries: 4
    });
  }

  async generate(prompt: string, assetId: string): Promise<string> {
    const response = await this.client.images.generate(
      {
        model: "auto",
        prompt,
        size: "1024x1024",
        response_format: "b64_json"
      },
      { headers: { "Idempotency-Key": assetId } }
    );
    const encoded = response.data?.[0]?.b64_json;
    if (!encoded) throw new Error("Image response did not contain encoded image data");
    return encoded;
  }
}

export async function releaseAsset(
  input: ReleaseRequest,
  generator: ImageGenerator,
  assetRoot: string
): Promise<ReleaseResult> {
  const decision = decideRelease(input);
  if (decision.approved === false) return { status: "rejected", reason: decision.reason };

  const creatorRoot = join(assetRoot, input.creatorId);
  await mkdir(creatorRoot, { recursive: true, mode: 0o700 });
  const storedAt = join(creatorRoot, `${input.assetId}.png`);
  const encoded = await generator.generate(decision.prompt, input.assetId);
  await writeFile(storedAt, Buffer.from(encoded, "base64"), { mode: 0o600 });

  return {
    status: "ready",
    assetId: input.assetId,
    storedAt,
    subscriberUpdates: input.subscriberIds.map((subscriberId) => ({
      subscriberId,
      assetId: input.assetId,
      state: "ready"
    }))
  };
}
