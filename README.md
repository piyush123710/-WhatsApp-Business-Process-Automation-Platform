# ConnectAI — WhatsApp & Business Process Automation Platform

ConnectAI is a full-stack AI-powered customer communication and workflow orchestration console built around WhatsApp Business API interactions, structured JSON extraction, event-driven webhooks, and multi-platform process automation.

## Core Capabilities

- **WhatsApp AI Console (518+ Interactions)**: Searchable ledger of simulated WhatsApp Business API customer conversations paired with a live interactive simulator powered by the server-side Gemini Interactions API (`gemini-4-hydrogen`) for natural reply generation, intent/urgency scoring, and structured JSON entity extraction.
- **18 Automated Business Processes**: Full catalog of workflows across **n8n** (6), **Zapier** (6), and **Google Apps Script** (6) covering lead management, notifications, and customer support, with live step-by-step execution traces and code/JSON blueprint inspection.
- **12 Event-Driven Webhook Integrations**: Inbound and outbound webhook registry (`HMAC-SHA256`, `Bearer Token`, `Apps Script Secret`) with an interactive JSON payload tester, schema validation, and cryptographic signature receipt logging.
- **65 End-to-End Validation Scenarios**: Regression test matrix across 6 suites (*WhatsApp LLM*, *n8n Flows*, *Zapier Zaps*, *Apps Script*, *Webhooks & JSON*, and *Vercel REST API*) with single-scenario and full-suite execution runners.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Express (`server.ts`), Node.js `crypto` (HMAC-SHA256 webhook signing), `@google/genai` SDK (`ai.interactions.create`)
- **Automation & Integration Targets**: WhatsApp Business API, Gemini API, Claude API routing specs, n8n, Zapier, Google Apps Script, REST APIs, JSON, Vercel

## Project Structure

```text
├── server.ts                  # Express server, Vite middleware, Gemini & webhook REST APIs
├── index.html                 # HTML shell and font configuration
├── package.json               # Scripts and dependencies
├── .env.example               # Required environment variable template
└── src/
    ├── App.tsx                # Workspace shell, sidebar navigation, and state orchestration
    ├── index.css              # Tailwind CSS v4 setup and typography tokens
    ├── types/
    │   └── connectai.ts       # Shared TypeScript interfaces
    ├── data/
    │   ├── interactions.ts    # 518 deterministic WhatsApp Business API interactions
    │   ├── workflows.ts       # 18 automated processes (n8n, Zapier, Google Apps Script)
    │   ├── webhooks.ts        # 12 webhook definitions and sample JSON payloads
    │   └── scenarios.ts       # 65 E2E validation scenarios
    └── components/
        ├── OverviewView.tsx       # KPI strip, hourly throughput chart, and stack summary
        ├── InteractionsView.tsx   # Live Gemini simulator, JSON inspector, and ledger
        ├── WorkflowsView.tsx      # 18-process manager and execution trace viewer
        ├── WebhooksView.tsx       # 12-webhook registry and signed JSON dispatcher
        └── ValidationView.tsx     # 65-scenario E2E test suite runner
```

## API Endpoints

- `GET /api/health` — Returns service health and whether `GEMINI_API_KEY` is configured.
- `POST /api/whatsapp/simulate` — Calls `@google/genai` (`ai.interactions.create` with `gemini-4-hydrogen` and strict JSON `response_format`) to produce a WhatsApp reply, structured routing metadata, and a signed webhook dispatch envelope.
- `POST /api/webhooks/dispatch` — Validates JSON payloads, normalizes the event envelope, computes an `X-ConnectAI-Signature` (`sha256=...`) digest, and returns a delivery receipt.
- `POST /api/workflows/execute` — Runs a step-by-step node execution trace for any of the 18 configured automation processes.

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your keys:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   The Express + Vite server listens on `http://localhost:3000`.

4. **Type-check and build for production**:
   ```bash
   npm run lint
   npm run build
   ```
