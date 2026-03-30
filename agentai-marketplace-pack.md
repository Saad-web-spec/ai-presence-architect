# Agent.ai Marketplace Pack

## Product Positioning

Name: AI Presence Architect

Tagline: Dual-mode AI audit for growth or protection.

One-liner: Analyze any public website for AI discoverability (Accelerator) or AI crawler exposure risk (Shield), then return a decision-ready report with score, 3 critical faults, and a highest-impact fix.

## What The Agent Can Do

- Run AI presence audits on any valid public URL.
- Switch between two business outcomes:
  - Accelerator: improve AI answer discoverability and citation readiness.
  - Shield: reduce sensitive exposure and improve crawler hardening posture.
- Return consistent structured output:
  - score (0 to 100)
  - summary
  - 3 critical faults
  - fix suggestion
- Integrate directly into Agent.ai using OpenAPI spec URL.

## Marketplace Listing Copy

### Title
AI Presence Architect: Accelerator + Shield Audits

### Short Description
Audit any website for AI discoverability or AI crawler exposure, then get a score, critical faults, and prioritized fix path.

### Long Description
AI Presence Architect is a dual-mode website intelligence agent for modern AI search and privacy posture.

Use Accelerator mode to evaluate if your website is ready to be cited by AI assistants such as ChatGPT and Perplexity.
Use Shield mode to evaluate whether your public footprint leaks unnecessary signals to AI crawlers.

Each run returns a clear score, a concise executive summary, 3 critical faults, and a highest-impact fix suggestion so teams can act quickly.

Built for founders, growth teams, agencies, legal practices, and research organizations.

### Category Suggestions
- Marketing
- SEO
- Cybersecurity
- Operations

### Keywords
ai seo, ai visibility, llm discoverability, crawler privacy, website audit, perplexity seo, chatgpt citations

## Suggested Pricing

- Free: 1 light audit per day, summary only.
- Pro: full report with score + 3 faults + fix suggestion.
- Team: monthly credits + reporting and trend tracking.
- Enterprise: custom limits, priority support, private deployment consultation.

## FAQ Copy

Q: What is the difference between Accelerator and Shield?
A: Accelerator optimizes for AI discoverability and citation; Shield optimizes for minimizing AI crawler exposure and privacy leakage risk.

Q: Does this change my website automatically?
A: No. It gives a prioritized action plan your team can implement.

Q: Is this legal advice?
A: No. This is a technical audit and recommendation tool.

Q: What input is required?
A: A public URL and mode (accelerator or shield).

## Demo Script (60-90 seconds)

1. Show entering URL and selecting Accelerator mode.
2. Run audit and highlight score + 3 critical faults.
3. Show fix suggestion and explain business impact.
4. Repeat quickly with Shield mode.
5. End with call to action: "Start with one audit and prioritize your highest-impact fix."

## Agent Behavior Guidance

- Ask one clarifying question before tool call: "Do you want growth (Accelerator) or protection (Shield)?"
- Keep outputs concise and executive-friendly.
- Always include one immediate next step in plain language.

## Publish Checklist

- API deployed on HTTPS.
- PUBLIC_BASE_URL set to deployed domain.
- Agent.ai custom tool imported from /spec.json.
- Accelerator and Shield tested with at least 5 domains each.
- Marketplace listing includes demo video and 2 sample reports.
