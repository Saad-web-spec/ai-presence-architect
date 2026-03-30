# Deployment Steps (EC2 + HTTPS)

## 0) EC2 prerequisites

- Create Ubuntu EC2 instance (22.04 or newer).
- In Security Group, allow inbound ports: 22, 80, 443.
- Point your domain DNS A record to the EC2 public IP.

## 1) Install runtime dependencies on server

```bash
sudo apt update
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo apt install -y nginx
sudo npm install -g pm2
```

## 2) Copy project and set env

- Copy this project to server.
- Create production .env in project root.
- Set PUBLIC_BASE_URL to your live HTTPS domain.
- Add API keys and customer plan keys in .env.

Required .env fields:

```text
PORT=3000
FIRECRAWL_API_KEY=your_firecrawl_key
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
PUBLIC_BASE_URL=https://YOUR_DOMAIN
REQUIRE_AUDIT_API_KEY=true
AUDIT_API_KEYS=free_demo_key:free,pro_demo_key:pro,ent_demo_key:enterprise
FREE_MONTHLY_LIMIT=50
PRO_MONTHLY_LIMIT=1000
ENTERPRISE_MONTHLY_LIMIT=100000
```

## 3) Start app with PM2

```bash
cd /path/to/ai-agent
mkdir -p logs
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```

## 4) Reverse proxy with Nginx

- Copy deploy/nginx.conf into your site config.
- Replace YOUR_DOMAIN with your domain.
- Enable config and reload nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 5) Add HTTPS

Option A: Cloudflare Tunnel
- Use deploy/cloudflared-config.yml and set your tunnel ID and hostname.

Option B: Certbot on Nginx

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d YOUR_DOMAIN
```

## 6) Agent.ai integration

- Confirm https://YOUR_DOMAIN/health is reachable.
- Confirm https://YOUR_DOMAIN/spec.json is reachable.
- In Agent.ai Custom Tools, import https://YOUR_DOMAIN/spec.json.

## 7) Smoke tests

```bash
curl https://YOUR_DOMAIN/health
curl https://YOUR_DOMAIN/spec.json
curl -X POST https://YOUR_DOMAIN/audit \
  -H "x-api-key: free_demo_key" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","mode":"accelerator"}'
```
