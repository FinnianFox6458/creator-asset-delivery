import { createServer } from "node:http";
import { InfraiImageGenerator, releaseAsset } from "./asset_release.js";
import { releaseRequestSchema } from "./release_policy.js";

const apiKey = process.env.INFRAI_API_KEY;
if (!apiKey) throw new Error("INFRAI_API_KEY is required");

const generator = new InfraiImageGenerator(apiKey);
const assetRoot = process.env.ASSET_ROOT ?? "./private-assets";

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/releases") {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "not_found" }));
    return;
  }

  try {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const parsed = releaseRequestSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    if (!parsed.success) {
      response.writeHead(400, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "invalid_request", details: parsed.error.flatten() }));
      return;
    }

    const result = await releaseAsset(parsed.data, generator, assetRoot);
    response.writeHead(result.status === "rejected" ? 422 : 201, { "content-type": "application/json" });
    response.end(JSON.stringify(result));
  } catch (error) {
    console.error(error);
    response.writeHead(500, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "request_failed" }));
  }
});

server.listen(3000, "127.0.0.1", () => {
  console.log("Creator asset service listening on http://127.0.0.1:3000");
});
