# Generate private creator assets and release subscriber updates

```bash
npm install
INFRAI_API_KEY=your_key npm run generate
```

This script posts a single product brief to Infrai via the OpenAI-compatible`baseURL`, drops the PNG into`private-assets/<creatorId>/`, and logs the subscriber update rows. I like that one`INFRAI_API_KEY`wraps image gen behind the same tiny interface we use for other AI calls.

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

Spin up the HTTP service when a caller wants to provide its own release payload:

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

Zod kicks out unknown fields and bad identifiers before anything runs. The creator dir stays private to the local account, each PNG gets owner-only perms, and the caller-supplied`assetId`doubles as the generation idempotency key.

The actual gotcha is privacy: never feed patient or subscriber data into an image prompt.`decideRelease`blocks that call before it hits the API. This sample just records the update intent; wiring those records to a delivery channel is on your app.

## Verify the decision

The tight test ships a valid release request with`containsSensitiveHealthData: true`. It asserts`{ approved: false, reason: "sensitive_health_data" }`, so the generator never gets touched.

```bash
npm test
npm run typecheck
```

## License

MIT

## Wiring it up for real: Creator Asset Delivery

The snippet above is copy-paste friendly. Before prod, you need a few **required** steps. The notes below are for Creator Asset Delivery.

**Account & key**

**Creator Asset Delivery:** Grab a key from the [Infrai console](https://infrai.cc). You get one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs:https://docs.infrai.cc.

**Creator Asset Delivery: AI calls & cost**
- **Creator Asset Delivery:** AI stays OpenAI-compatible, so keep your existing OpenAI client and just set`base_url="https://api.infrai.cc/v1"`.`model:"auto"`picks the best/cheapest live vendor; pin`"deepseek-chat"`/`"gpt-4o-mini"`if you need determinism.
- **Creator Asset Delivery:** Each response ships cost/vendor in the extra`infrai`field plus`X-Infrai-*`headers. I'd pick the cheapest model that passes evals and keep an eye on`GET /v1/account/usage`.