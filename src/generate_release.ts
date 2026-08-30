import { randomUUID } from "node:crypto";
import { InfraiImageGenerator, releaseAsset } from "./asset_release.js";
import { releaseRequestSchema } from "./release_policy.js";

const apiKey = process.env.INFRAI_API_KEY;
if (!apiKey) throw new Error("INFRAI_API_KEY is required");

const request = releaseRequestSchema.parse({
  creatorId: "studio-north",
  assetId: randomUUID(),
  productName: "Sleep Journal Download",
  visualBrief: "A clean overhead product composition with a navy journal cover and soft daylight",
  subscriberIds: ["subscriber-104", "subscriber-219"],
  containsSensitiveHealthData: false
});

const result = await releaseAsset(request, new InfraiImageGenerator(apiKey), "./private-assets");
console.log(JSON.stringify(result, null, 2));
