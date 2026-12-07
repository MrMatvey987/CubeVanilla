# CubeVanilla Millida API

This Cloudflare Worker keeps the Millida API key and webhook secret on the server.

## Routes

- POST /api/create-invoice — creates an invoice from Millida catalogue product IDs.
- GET /api/invoice/:id — retrieves the invoice status directly from Millida.
- POST /webhook — verifies the HMAC-SHA256 signature from Millida.

## Required Worker secrets

Set these with `wrangler secret put`:

- `MILLIDA_API_KEY` — Millida key with the `payments` scope (add `read` if you want to query products).
- `MILLIDA_WEBHOOK_SECRET` — webhook secret shown when configuring the webhook for the key.

Never commit either secret to Git.

## Important

The checkout endpoint accepts Millida catalogue product IDs, not prices from the browser. Millida calculates the invoice total. The webhook currently verifies and acknowledges events; Minecraft command delivery is not enabled until the server ID and delivery commands are configured.
