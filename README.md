# AI Presence Architect API

Production-ready Express API for Agent.ai custom tool marketplace listing.

## Features

- `POST /audit` with dual modes: `accelerator` and `shield`
- Firecrawl scraping + Groq Llama analysis
- Deterministic JSON audit output
- API key authentication for paid plans
- Monthly quota enforcement for Free/Pro/Enterprise tiers
- OpenAPI endpoint at `GET /spec.json` for Agent.ai integration
- Security baseline: Helmet, CORS, rate limiting, payload limits

## Quick start

1. Install dependencies:

```powershell
npm install
```

2. Configure environment variables in `.env`.

3. Run locally:

```powershell
npm run start
```

4. Verify:

- `GET http://localhost:3000/health`
- `GET http://localhost:3000/spec.json`
- `POST http://localhost:3000/audit`

## Request/Response

### POST /audit

Request body:

```json
{
  "url": "https://example.com",
  "mode": "accelerator"
}
```

Required header:

```text
x-api-key: your_customer_key
```

Response body:

```json
{
  "score": 74,
  "mode": "accelerator",
  "plan": "pro",
  "targetUrl": "https://example.com",
  "summary": "Short business summary",
  "criticalFaults": [
    "Fault 1",
    "Fault 2",
    "Fault 3"
  ],
  "fixSuggestion": "Most impactful next step",
  "generatedAt": "2026-03-30T12:00:00.000Z",
  "usage": {
    "month": "2026-03",
    "used": 9,
    "limit": 1000,
    "remaining": 991
  }
}
```

## Billing and quota setup

Set these variables in `.env`:

```text
REQUIRE_AUDIT_API_KEY=true
AUDIT_API_KEYS=free_demo_key:free,pro_demo_key:pro,ent_demo_key:enterprise
FREE_MONTHLY_LIMIT=50
PRO_MONTHLY_LIMIT=1000
ENTERPRISE_MONTHLY_LIMIT=100000
```

## Agent.ai setup

1. Deploy this API with HTTPS enabled (Cloudflare Tunnel or Nginx proxy).
2. Set `PUBLIC_BASE_URL` to your live HTTPS URL.
3. In Agent.ai Builder, open Custom Tools.
4. Paste your live `https://<domain>/spec.json` URL.
5. Test both modes and publish your marketplace listing.

## Deploy notes

- Keep `.env` private.
- Rotate leaked API keys before launch.
- Add external uptime monitoring and alerting before selling.

## Sales and deployment assets

- Marketplace listing pack: `agentai-marketplace-pack.md`
- Deployment guide: `deploy/DEPLOY.md`
- PM2 config: `deploy/ecosystem.config.cjs`
- Nginx reverse proxy template: `deploy/nginx.conf`
- Cloudflare Tunnel template: `deploy/cloudflared-config.yml`
