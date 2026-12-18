import type { ScenarioSuite, ValidationScenario } from '../types/connectai';

const SUITES: {
  suite: ScenarioSuite;
  count: number;
  titles: string[];
  contract: string;
}[] = [
  {
    suite: 'WhatsApp LLM',
    count: 14,
    titles: [
      'Inbound WhatsApp text triggers Gemini JSON intent extraction',
      'Lead qualification score >= 80 routes to Enterprise workflow',
      'Frustrated sentiment flags Critical escalation within 500ms',
      'Multi-turn WhatsApp reply preserves customer account reference',
      'Claude API fallback route adheres to identical JSON output schema',
      'Phone number normalizes to E.164 prior to CRM upsert',
      'Order tracking query extracts orderRef without hallucination',
      'Appointment reschedule parses Thursday 11:00 AM EST slot',
      'Billing inquiry extracts invoice ID and payment intent',
      'Long customer message > 1500 chars truncates cleanly without error',
      'Non-English greeting receives localized WhatsApp Business reply',
      'Empty message payload rejects cleanly with HTTP 400 validation',
      'Opt-out keyword STOP suppresses automated drip sequences',
      '500+ simulated interactions batch maintains p95 latency under 850ms',
    ],
    contract: 'HTTP 200 · Validated JSON schema · Reply <= 65 words',
  },
  {
    suite: 'n8n Flows',
    count: 11,
    titles: [
      'PROC-N8N-01 enriches qualified lead and upserts HubSpot contact',
      'PROC-N8N-02 queries carrier API on delayed shipment reference',
      'PROC-N8N-03 retries Stripe invoice and dispatches PDF receipt',
      'PROC-N8N-04 opens Linear issue + PagerDuty alert on 502 error',
      'PROC-N8N-05 compiles daily 18:00 UTC funnel digest to Slack',
      'PROC-N8N-06 respects opt-in flag before sending recovery template',
      'n8n retry policy handles transient 503 with exponential backoff',
      'Duplicate webhook deliveryId short-circuits via idempotency key',
      'Slack notification block formats leadScore and owner link',
      'Branch node routes Critical urgency separately from Low priority',
      'n8n completion callback logs execution duration to audit store',
    ],
    contract: 'All workflow nodes completed · Idempotent executionId logged',
  },
  {
    suite: 'Zapier Zaps',
    count: 10,
    titles: [
      'PROC-ZAP-01 creates Pipedrive deal when leadScore >= 75',
      'PROC-ZAP-02 schedules 1-hour pre-call WhatsApp reminder',
      'PROC-ZAP-03 syncs Typeform entry to Airtable within 15s SLA',
      'PROC-ZAP-04 tags Intercom account on Stripe past_due event',
      'PROC-ZAP-05 mirrors Zendesk urgency into Jira Service Management',
      'PROC-ZAP-06 alerts VIP account owner 30 days pre-renewal',
      'Zapier Catch Hook rejects unsigned malformed JSON payloads',
      'Zapier Formatter normalizes international phone country codes',
      'Calendly cancellation cancels pending delay queue reminder',
      'Gmail follow-up step attaches thread reference ID accurately',
    ],
    contract: 'Catch Hook 200 OK · Downstream CRM record verified',
  },
  {
    suite: 'Apps Script',
    count: 10,
    titles: [
      'PROC-GAS-01 doPost(e) appends deduplicated lead row to Sheets',
      'PROC-GAS-02 scans unread Gmail quote requests every 5 minutes',
      'PROC-GAS-03 books Google Calendar event and returns Meet URL',
      'PROC-GAS-04 emails daily KPI rollup table via MailApp',
      'PROC-GAS-05 clones Docs template and archives PDF in Drive',
      'PROC-GAS-06 onEdit trigger emits status webhook on column 6 change',
      'Apps Script rejects requests missing Apps Script Secret header',
      'Spreadsheet lock service prevents race conditions under burst load',
      'UrlFetchApp handles 429 rate-limit response cleanly',
      'Drive folder permission check confirms private archive access',
    ],
    contract: 'ContentService JSON { ok: true } · Sheet row verified',
  },
  {
    suite: 'Webhooks & JSON',
    count: 10,
    titles: [
      'WH-01 verifies Meta X-Hub-Signature-256 HMAC digest',
      'WH-02 records WhatsApp read receipt timestamp accurately',
      'WH-03 dispatches lead.qualified.v1 with strict schemaVersion v1.4',
      'WH-04 batches HubSpot v3 contact upsert without field loss',
      'WH-07 validates Apps Script payload byte limit under 50KB',
      'WH-08 confirms Stripe invoice currency & cents integer precision',
      'WH-10 enqueues PagerDuty v2 payload with 15m SLA metadata',
      'WH-11 streams Vercel Edge audit log with deploymentId tag',
      'WH-12 rejects JSON missing required extractedEntities object',
      'Outbound webhook dispatcher attaches unique dlv_ UUID receipt',
    ],
    contract: 'HMAC-SHA256 verified · Schema conformance 100%',
  },
  {
    suite: 'Vercel REST API',
    count: 10,
    titles: [
      'GET /api/health returns service status and key readiness flag',
      'POST /api/whatsapp/simulate executes server-side Gemini call',
      'POST /api/webhooks/dispatch signs and normalizes custom JSON',
      'POST /api/workflows/execute traces node timings deterministically',
      'Vercel serverless cold start stays below 450ms threshold',
      'Static SPA fallback serves index.html cleanly on nested routes',
      'Environment secrets remain strictly server-side outside client bundle',
      'TypeScript strict compilation passes with zero errors (tsc --noEmit)',
      'Production Vite build outputs clean assets and hashed chunks',
      'CORS and JSON body limit (1MB) enforce safe REST boundaries',
    ],
    contract: 'Vercel deployment healthy · Zero TypeScript or bundle errors',
  },
];

const TOOLS: ValidationScenario['assistedBy'][] = ['Cursor', 'Claude Code', 'ChatGPT'];

function buildScenarios(): ValidationScenario[] {
  const list: ValidationScenario[] = [];
  let counter = 1;

  for (const group of SUITES) {
    for (let i = 0; i < group.count; i++) {
      const code = `E2E-${String(counter).padStart(2, '0')}`;
      const assistedBy = TOOLS[(counter - 1) % TOOLS.length];
      const environment = counter % 5 === 0 ? 'Vercel Preview' : 'Vercel Production';
      const durationMs = 110 + ((counter * 43) % 390);
      const assertionCount = 3 + (counter % 5);

      list.push({
        id: `scen-${counter}`,
        code,
        title: group.titles[i],
        suite: group.suite,
        assistedBy,
        environment,
        status: 'Passed',
        durationMs,
        assertionCount,
        expectedContract: group.contract,
        lastRunAt: '2026-12-17 19:10 UTC',
      });
      counter++;
    }
  }

  return list;
}

export const INITIAL_SCENARIOS: ValidationScenario[] = buildScenarios();
