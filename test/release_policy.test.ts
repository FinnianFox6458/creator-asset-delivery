import { describe, expect, it } from "vitest";
import { decideRelease, releaseRequestSchema } from "../src/release_policy.js";

describe("creator asset release policy", () => {
  it("stops image processing when the brief contains sensitive health data", () => {
    const request = releaseRequestSchema.parse({
      creatorId: "care-educator",
      assetId: "d70fe5c3-4ed9-4e6a-b0b8-d9b884137975",
      productName: "Care Plan",
      visualBrief: "Create a cover based on an uploaded patient treatment summary",
      subscriberIds: ["subscriber-8"],
      containsSensitiveHealthData: true
    });

    expect(decideRelease(request)).toEqual({
      approved: false,
      reason: "sensitive_health_data"
    });
  });
});
