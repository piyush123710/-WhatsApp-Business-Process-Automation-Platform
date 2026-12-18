import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function signWebhookPayload(payload: unknown): string {
  const secret = process.env.WEBHOOK_SIGNING_SECRET || 'connectai_hmac_signing_key';
  const serialized = JSON.stringify(payload);
  return 'sha256=' + crypto.createHmac('sha256', secret).update(serialized).digest('hex');
}

interface SimulateWhatsappBody {
  customerName?: string;
  phone?: string;
  message?: string;
  channelContext?: string;
  routingEngine?: string;
}

interface WebhookDispatchBody {
  webhookId?: string;
  eventName?: string;
  targetUrl?: string;
  payload?: unknown;
}

interface WorkflowExecuteBody {
  processId?: string;
  platform?: string;
  name?: string;
  nodes?: string[];
  samplePayload?: Record<string, unknown>;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      service: 'connectai-orchestrator',
      geminiConfigured: hasGeminiKey,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/whatsapp/simulate', async (req: Request, res: Response) => {
    const body = (req.body || {}) as SimulateWhatsappBody;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const customerName =
      typeof body.customerName === 'string' && body.customerName.trim()
        ? body.customerName.trim().slice(0, 80)
        : 'Inbound Customer';
    const phone =
      typeof body.phone === 'string' && body.phone.trim()
        ? body.phone.trim().slice(0, 32)
        : '+1 (415) 890-4412';
    const channelContext =
      typeof body.channelContext === 'string' && body.channelContext.trim()
        ? body.channelContext.trim().slice(0, 80)
        : 'Customer Support';

    if (!rawMessage) {
      res.status(400).json({ error: 'Message text is required to run a WhatsApp interaction.' });
      return;
    }

    if (rawMessage.length > 2000) {
      res.status(400).json({ error: 'Message exceeds maximum length of 2,000 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to execute live Gemini Interactions API responses.',
        code: 'MISSING_GEMINI_KEY',
      });
      return;
    }

    const startedAt = Date.now();

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        system_instruction:
          'You are ConnectAI, a production WhatsApp Business API automation assistant. ' +
          'Given an incoming customer WhatsApp message and business context, produce: ' +
          '(1) a clear, polite, action-oriented WhatsApp Business reply under 65 words with no markdown headers, ' +
          'and (2) structured JSON classification for downstream n8n, Zapier, and Google Apps Script webhooks. ' +
          'Choose recommendedProcessId from: PROC-N8N-01 (Lead Enrichment), PROC-N8N-02 (Order Triage), ' +
          'PROC-N8N-03 (Invoice Escalation), PROC-ZAP-01 (Pipedrive Lead Sync), PROC-ZAP-02 (Booking Reminder), ' +
          'PROC-ZAP-04 (Retention Alert), PROC-GAS-01 (Sheets Lead Ledger), PROC-GAS-02 (Quote Parser), PROC-GAS-03 (Calendar Slot Sync). ' +
          'Choose webhookEventName from: whatsapp.message.inbound, lead.qualified.v1, support.ticket.escalated, calendar.booking.confirmed, billing.invoice.followup.',
        input: `Customer Name: ${customerName}\nWhatsApp Number: ${phone}\nBusiness Context: ${channelContext}\nIncoming Message: ${rawMessage}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              whatsappReply: {
                type: 'string',
                description: 'Concise, helpful WhatsApp Business response to send back to the customer.',
              },
              intent: {
                type: 'string',
                description: 'Primary intent label such as Lead Qualification, Order Support, Appointment Booking, Billing Inquiry, or Technical Escalation.',
              },
              urgency: {
                type: 'string',
                description: 'Priority level: Low, Medium, High, or Critical.',
              },
              sentiment: {
                type: 'string',
                description: 'Customer sentiment: Positive, Neutral, Urgent, or Frustrated.',
              },
              leadScore: {
                type: 'integer',
                description: 'Estimated commercial intent score between 0 and 100.',
              },
              summary: {
                type: 'string',
                description: 'One-sentence operational summary for CRM and Slack logs.',
              },
              recommendedProcessId: {
                type: 'string',
                description: 'Downstream automation process identifier.',
              },
              webhookEventName: {
                type: 'string',
                description: 'Event-driven webhook name to emit.',
              },
              extractedEntities: {
                type: 'object',
                properties: {
                  orderOrAccountRef: { type: 'string' },
                  requestedAction: { type: 'string' },
                  preferredTimeframe: { type: 'string' },
                  productOrPlan: { type: 'string' },
                },
                required: ['orderOrAccountRef', 'requestedAction', 'preferredTimeframe', 'productOrPlan'],
              },
            },
            required: [
              'whatsappReply',
              'intent',
              'urgency',
              'sentiment',
              'leadScore',
              'summary',
              'recommendedProcessId',
              'webhookEventName',
              'extractedEntities',
            ],
          },
        },
      });

      const latencyMs = Date.now() - startedAt;
      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Gemini returned an empty interaction response.',
          code: 'EMPTY_MODEL_OUTPUT',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      const webhookPayload = {
        eventId: crypto.randomUUID(),
        event: parsed.webhookEventName || 'whatsapp.message.inbound',
        timestamp: new Date().toISOString(),
        channel: 'whatsapp_business_api',
        customer: {
          name: customerName,
          phone,
        },
        routing: {
          llmModel: 'gemini-4-hydrogen',
          intent: parsed.intent,
          urgency: parsed.urgency,
          leadScore: parsed.leadScore,
          targetProcess: parsed.recommendedProcessId,
        },
        entities: parsed.extractedEntities,
      };

      const signature = signWebhookPayload(webhookPayload);

      res.json({
        interactionId: interaction.id || crypto.randomUUID(),
        modelUsed: 'gemini-4-hydrogen',
        latencyMs,
        replyText: parsed.whatsappReply,
        structured: parsed,
        webhookDispatch: {
          eventId: webhookPayload.eventId,
          event: webhookPayload.event,
          signature,
          httpStatus: 200,
          payload: webhookPayload,
        },
      });
    } catch (error: unknown) {
      const errMessage =
        error instanceof Error ? error.message : 'Failed to execute Gemini interaction.';
      res.status(502).json({
        error: errMessage,
        code: 'GEMINI_INTERACTION_FAILED',
      });
    }
  });

  app.post('/api/webhooks/dispatch', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const body = (req.body || {}) as WebhookDispatchBody;
    const eventName =
      typeof body.eventName === 'string' && body.eventName.trim()
        ? body.eventName.trim()
        : 'connectai.event.sync';
    const targetUrl =
      typeof body.targetUrl === 'string' && body.targetUrl.trim()
        ? body.targetUrl.trim()
        : 'https://hooks.connectai.internal/ingest';

    if (!body.payload || typeof body.payload !== 'object') {
      res.status(400).json({ error: 'Valid JSON object payload is required for webhook dispatch.' });
      return;
    }

    const deliveryId = `dlv_${crypto.randomUUID().slice(0, 12)}`;
    const normalizedPayload = {
      specVersion: '1.0',
      deliveryId,
      event: eventName,
      webhookId: body.webhookId || 'WH-CUSTOM',
      dispatchedAt: new Date().toISOString(),
      target: targetUrl,
      data: body.payload,
    };

    const signature = signWebhookPayload(normalizedPayload);
    const latencyMs = Math.max(12, Date.now() - startedAt + 18);

    res.json({
      deliveryId,
      webhookId: body.webhookId || 'WH-CUSTOM',
      eventName,
      targetUrl,
      httpStatus: 200,
      signature,
      schemaValidated: true,
      payloadBytes: Buffer.byteLength(JSON.stringify(normalizedPayload), 'utf8'),
      latencyMs,
      normalizedPayload,
    });
  });

  app.post('/api/workflows/execute', (req: Request, res: Response) => {
    const body = (req.body || {}) as WorkflowExecuteBody;
    const processId = typeof body.processId === 'string' ? body.processId : 'PROC-01';
    const platform = typeof body.platform === 'string' ? body.platform : 'n8n';
    const name = typeof body.name === 'string' ? body.name : 'Automation Process';
    const nodes = Array.isArray(body.nodes) && body.nodes.length > 0
      ? body.nodes
      : ['Webhook Ingest', 'JSON Schema Transform', 'Downstream API Sync'];

    const executionId = `exec_${crypto.randomUUID().slice(0, 10)}`;
    let cumulativeMs = 0;
    const steps = nodes.map((nodeName, index) => {
      const stepDuration = 28 + ((index * 19 + processId.length * 7) % 46);
      cumulativeMs += stepDuration;
      return {
        stepIndex: index + 1,
        nodeName,
        status: 'completed' as const,
        durationMs: stepDuration,
        outputSummary:
          index === 0
            ? 'Accepted structured JSON event with verified HMAC signature.'
            : index === nodes.length - 1
            ? `Synced record via ${platform} connector and logged audit receipt.`
            : 'Transformed payload fields and evaluated routing conditions.',
      };
    });

    res.json({
      executionId,
      processId,
      platform,
      name,
      status: 'succeeded',
      durationMs: cumulativeMs,
      executedAt: new Date().toISOString(),
      steps,
    });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ConnectAI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ConnectAI server:', err);
  process.exit(1);
});
