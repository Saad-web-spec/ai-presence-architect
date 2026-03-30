const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const axios = require("axios");
const dotenv = require("dotenv");
const FirecrawlApp = require("@mendable/firecrawl-js").default;

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`;
const REQUIRE_AUDIT_API_KEY =
  String(process.env.REQUIRE_AUDIT_API_KEY || "true").toLowerCase() !== "false";

const PLAN_LIMITS = {
  free: Number(process.env.FREE_MONTHLY_LIMIT || 50),
  pro: Number(process.env.PRO_MONTHLY_LIMIT || 1000),
  enterprise: Number(process.env.ENTERPRISE_MONTHLY_LIMIT || 100000),
};

const usageStore = new Map();

if (!FIRECRAWL_API_KEY || !GROQ_API_KEY) {
  // Fail fast so deployment issues are obvious.
  throw new Error("Missing FIRECRAWL_API_KEY or GROQ_API_KEY in environment");
}

const firecrawl = new FirecrawlApp({ apiKey: FIRECRAWL_API_KEY });

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON body",
    });
  }

  return next(err);
});

const OPENAPI_SPEC = {
  openapi: "3.0.3",
  info: {
    title: "AI Presence Architect API",
    version: "1.0.0",
    description:
      "Dual-mode AI presence audit API for Agent.ai marketplace integration",
  },
  servers: [{ url: PUBLIC_BASE_URL }],
  paths: {
    "/health": {
      get: {
        summary: "Health check",
        responses: {
          "200": {
            description: "Service health",
          },
        },
      },
    },
    "/audit": {
      post: {
        summary: "Run AI presence audit",
        operationId: "runAudit",
        security: [{ ApiKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["url", "mode"],
                properties: {
                  url: {
                    type: "string",
                    format: "uri",
                    example: "https://example.com",
                  },
                  mode: {
                    type: "string",
                    enum: ["accelerator", "shield"],
                    example: "accelerator",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Audit report",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    score: { type: "integer", minimum: 0, maximum: 100 },
                    mode: { type: "string" },
                    targetUrl: { type: "string" },
                    summary: { type: "string" },
                    criticalFaults: {
                      type: "array",
                      minItems: 3,
                      maxItems: 3,
                      items: { type: "string" },
                    },
                    fixSuggestion: { type: "string" },
                    generatedAt: { type: "string", format: "date-time" },
                    plan: { type: "string", enum: ["free", "pro", "enterprise"] },
                    usage: {
                      type: "object",
                      properties: {
                        month: { type: "string", example: "2026-03" },
                        used: { type: "integer", minimum: 0 },
                        limit: { type: "integer", minimum: 1 },
                        remaining: { type: "integer", minimum: 0 },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { description: "Validation error" },
          "401": { description: "Missing or invalid API key" },
          "402": { description: "Monthly quota exceeded" },
          "500": { description: "Processing error" },
        },
      },
    },
    "/spec.json": {
      get: {
        summary: "OpenAPI spec for Agent.ai",
        responses: {
          "200": {
            description: "OpenAPI JSON",
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "x-api-key",
      },
    },
  },
};

function parseApiKeyConfig(raw) {
  const map = new Map();
  const source = String(raw || "").trim();

  if (!source) {
    return map;
  }

  source
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .forEach((entry) => {
      const [apiKey, planRaw] = entry.split(":").map((x) => (x || "").trim());
      const plan = String(planRaw || "").toLowerCase();
      if (apiKey && PLAN_LIMITS[plan]) {
        map.set(apiKey, plan);
      }
    });

  return map;
}

const API_KEY_PLAN_MAP = parseApiKeyConfig(process.env.AUDIT_API_KEYS);

function normalizeMode(mode) {
  return String(mode || "")
    .trim()
    .toLowerCase();
}

function validateHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_err) {
    return false;
  }
}

function buildSystemPrompt(mode) {
  if (mode === "accelerator") {
    return [
      "You are an expert in B2A SEO (Brand-to-AI optimization).",
      "Audit the provided web content for AI-answer discoverability quality.",
      "Focus on citations, factual density, schema usefulness, structured trust signals, and answerability.",
      "Output strictly valid JSON only.",
    ].join(" ");
  }

  return [
    "You are an expert in AI-crawler privacy hardening.",
    "Audit the provided web content for privacy leakage and crawler blocking posture.",
    "Focus on sensitive data exposure, crawler directives, content minimization, and bot-control effectiveness.",
    "Output strictly valid JSON only.",
  ].join(" ");
}

function buildUserPrompt(mode, targetUrl, content) {
  const rubric =
    mode === "accelerator"
      ? "Score from 0-100 where higher is better for ranking and citation in ChatGPT/Perplexity."
      : "Score from 0-100 where higher is better for staying invisible to AI crawlers and protecting sensitive exposure.";

  return [
    `Mode: ${mode}`,
    `Target URL: ${targetUrl}`,
    rubric,
    "Respond with this exact JSON schema:",
    '{"score": number, "summary": string, "criticalFaults": [string, string, string], "fixSuggestion": string}',
    "Keep summary concise and business-friendly.",
    "Website content:",
    content.slice(0, 18000),
  ].join("\n\n");
}

function coerceAuditJson(rawText) {
  try {
    return JSON.parse(rawText);
  } catch (_err) {
    const fenced = rawText.match(/```json\s*([\s\S]*?)\s*```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1]);
    }

    const objectMatch = rawText.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }

    throw new Error("Model response is not valid JSON");
  }
}

function normalizeReport(parsed, mode, targetUrl) {
  const score = Math.max(0, Math.min(100, Number(parsed.score || 0)));
  const criticalFaults = Array.isArray(parsed.criticalFaults)
    ? parsed.criticalFaults.map((x) => String(x).trim()).filter(Boolean)
    : [];

  while (criticalFaults.length < 3) {
    criticalFaults.push("No additional critical fault returned by model");
  }

  return {
    score,
    mode,
    targetUrl,
    summary: String(parsed.summary || "No summary returned"),
    criticalFaults: criticalFaults.slice(0, 3),
    fixSuggestion: String(parsed.fixSuggestion || "No fix suggestion returned"),
    generatedAt: new Date().toISOString(),
  };
}

function getMonthBucket(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function getUsageRecord(apiKey, plan) {
  const month = getMonthBucket();
  const usageKey = `${apiKey}:${month}`;
  const current = usageStore.get(usageKey) || { used: 0 };
  const limit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const remaining = Math.max(0, limit - current.used);
  return {
    usageKey,
    month,
    used: current.used,
    limit,
    remaining,
  };
}

function incrementUsage(usageKey) {
  const current = usageStore.get(usageKey) || { used: 0 };
  const updated = { used: current.used + 1 };
  usageStore.set(usageKey, updated);
  return updated.used;
}

function resolveApiKeyFromRequest(req) {
  const direct = String(req.headers["x-api-key"] || "").trim();
  if (direct) {
    return direct;
  }

  const authHeader = String(req.headers.authorization || "").trim();
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  return bearerMatch ? String(bearerMatch[1]).trim() : "";
}

async function scrapeContent(targetUrl) {
  const result = await firecrawl.v1.scrapeUrl(targetUrl, {
    formats: ["markdown", "html"],
    onlyMainContent: true,
  });

  const parts = [
    result?.markdown,
    result?.content,
    result?.html,
    result?.data?.markdown,
    result?.data?.content,
    result?.data?.html,
  ]
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error("No page content returned from Firecrawl");
  }

  return parts.join("\n\n");
}

async function runGroqAudit({ mode, targetUrl, content }) {
  const response = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model: GROQ_MODEL,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(mode) },
        { role: "user", content: buildUserPrompt(mode, targetUrl, content) },
      ],
    },
    {
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 45000,
    }
  );

  const raw = response?.data?.choices?.[0]?.message?.content;
  if (!raw) {
    throw new Error("Groq returned an empty response");
  }

  const parsed = coerceAuditJson(raw);
  return normalizeReport(parsed, mode, targetUrl);
}

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "ai-presence-architect" });
});

app.get("/spec.json", (_req, res) => {
  res.status(200).json(OPENAPI_SPEC);
});

app.post("/audit", async (req, res) => {
  const { url, mode } = req.body || {};
  const normalizedMode = normalizeMode(mode);
  const requestApiKey = resolveApiKeyFromRequest(req);
  const requestPlan = API_KEY_PLAN_MAP.get(requestApiKey);

  if (REQUIRE_AUDIT_API_KEY) {
    if (!requestApiKey) {
      return res.status(401).json({
        error: "Missing API key. Provide x-api-key header.",
      });
    }

    if (!requestPlan) {
      return res.status(401).json({
        error: "Invalid API key",
      });
    }
  }

  const activePlan = requestPlan || "free";
  const usage = getUsageRecord(requestApiKey || "anonymous", activePlan);

  if (usage.remaining <= 0) {
    return res.status(402).json({
      error: "Monthly quota exceeded",
      plan: activePlan,
      usage: {
        month: usage.month,
        used: usage.used,
        limit: usage.limit,
        remaining: usage.remaining,
      },
    });
  }

  if (!validateHttpUrl(url)) {
    return res.status(400).json({
      error: "Invalid 'url'. Provide a valid http(s) URL.",
    });
  }

  if (!["accelerator", "shield"].includes(normalizedMode)) {
    return res.status(400).json({
      error: "Invalid 'mode'. Use 'accelerator' or 'shield'.",
    });
  }

  try {
    const content = await scrapeContent(url);
    const report = await runGroqAudit({
      mode: normalizedMode,
      targetUrl: url,
      content,
    });

    const usedAfterIncrement = incrementUsage(usage.usageKey);
    const limit = usage.limit;

    return res.status(200).json({
      ...report,
      plan: activePlan,
      usage: {
        month: usage.month,
        used: usedAfterIncrement,
        limit,
        remaining: Math.max(0, limit - usedAfterIncrement),
      },
    });
  } catch (error) {
    const message = error?.message || "Unexpected error";
    return res.status(500).json({
      error: "Audit processing failed",
      detail: message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI Presence Architect API listening on port ${PORT}`);
});
