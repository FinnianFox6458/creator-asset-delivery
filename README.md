# Generate private creator assets and release subscriber updates

```bash
npm install
INFRAI_API_KEY=your_key npm run generate
```

I love how this little script posts a product brief to Infrai via the OpenAI-compatible `baseURL`, drops the PNG at `private-assets/<creatorId>/`, and logs the subscriber updates. One `INFRAI_API_KEY` means image gen sits behind the same tiny interface I already use for other AI calls.

Expected result:

```json
{
  "status": "ready",
  "assetId": "a generated UUID",
  "storedAt": "private-assets/studio-north/<assetId>.png",
  "subscriberUpdates": [
    { "subscriberId": "subscriber-104", "assetId": "<assetId>", "state": "ready" },
    { "subscriberId": "subscriber-219", "assetId": "<assetId>", "state": "ready" }
  ]
}
```

## The request boundary

Run the HTTP service when a caller needs to supply its own release:

```bash
INFRAI_API_KEY=your_key npm run dev

curl -X POST http://127.0.0.1:3000/releases \
  -H 'content-type: application/json' \
  -d '{
    "creatorId":"studio-north",
    "assetId":"d70fe5c3-4ed9-4e6a-b0b8-d9b884137975",
    "productName":"Sleep Journal Download",
    "visualBrief":"A clean overhead product composition with a navy journal cover and soft daylight",
    "subscriberIds":["subscriber-104"],
    "containsSensitiveHealthData":false
  }'
```

Zod kicks out unknown fields and bad ids before anything runs. The creator dir stays private to the local account, PNGs get written owner-only, and the caller-supplied `assetId` doubles as the idempotency key for generation.

The privacy call is the one gotcha: never feed patient or subscriber data into an image prompt. `decideRelease` blocks that call before it hits the API. We just record update intent here; wiring those records to a delivery channel is on your app.

## Verify the decision

A tight test throws a valid release request with `containsSensitiveHealthData: true` and expects `{ approved: false, reason: "sensitive_health_data" }`, so the generator never gets touched.

```bash
npm test
npm run typecheck
```

## License

MIT

## Wiring it up for real: Creator Asset Delivery

The snippet above is copy-paste friendly. Before prod, do the **required** steps below; they're specific to Creator Asset Delivery.

**Account & key**

**Creator Asset Delivery:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill covers AI, email, storage, everything, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Creator Asset Delivery: AI calls & cost**

The API stays OpenAI-compatible, so keep your OpenAI client and just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to. Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.