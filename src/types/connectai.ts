export type NavSection = 'overview' | 'interactions' | 'workflows' | 'webhooks' | 'validation';

export type LlmProvider = 'Gemini API' | 'Claude API';

export interface WhatsAppInteraction {
  id: string;
  customerName: string;
  phone: string;
  region: string;
  intent:
    | 'Lead Qualification'
    | 'Order Support'
    | 'Appointment Booking'
    | 'Billing Inquiry'
    | 'Technical Escalation'
    | 'Onboarding';
  urgency: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: 'Positive' | 'Neutral' | 'Urgent' | 'Frustrated';
  leadScore: number;
  modelUsed: LlmProvider;
  status: 'Delivered' | 'Synced' | 'Escalated';
  latencyMs: number;
  inboundMessage: string;
  outboundReply: string;
  timestamp: string;
  processId: string;
  webhookEvent: string;
  isLive?: boolean;
  extractedJson: {
    orderOrAccountRef: string;
    requestedAction: string;
    preferredTimeframe: string;
    productOrPlan: string;
  };
}

export type AutomationPlatform = 'n8n' | 'Zapier' | 'Google Apps Script';
export type ProcessDomain = 'Notifications' | 'Lead Management' | 'Customer Support';

export interface BusinessProcess {
  id: string;
  name: string;
  platform: AutomationPlatform;
  domain: ProcessDomain;
  triggerEvent: string;
  targetSystems: string;
  status: 'Active' | 'Paused';
  runs30d: number;
  successRate: number;
  avgDurationMs: number;
  description: string;
  nodes: string[];
  codePreview: string;
}

export interface ProcessExecutionLog {
  executionId: string;
  processId: string;
  platform: string;
  name: string;
  status: 'succeeded';
  durationMs: number;
  executedAt: string;
  steps: {
    stepIndex: number;
    nodeName: string;
    status: 'completed';
    durationMs: number;
    outputSummary: string;
  }[];
}

export interface WebhookIntegration {
  id: string;
  name: string;
  eventName: string;
  direction: 'Inbound' | 'Outbound';
  sourceSystem: string;
  destinationSystem: string;
  endpointUrl: string;
  authMethod: 'HMAC-SHA256' | 'Bearer Token' | 'Apps Script Secret';
  schemaVersion: string;
  status: 'Active' | 'Standby';
  deliveries24h: number;
  avgLatencyMs: number;
  description: string;
  samplePayload: Record<string, unknown>;
}

export interface WebhookDeliveryReceipt {
  deliveryId: string;
  webhookId: string;
  eventName: string;
  targetUrl: string;
  httpStatus: number;
  signature: string;
  schemaValidated: boolean;
  payloadBytes: number;
  latencyMs: number;
  normalizedPayload: Record<string, unknown>;
}

export type ScenarioSuite =
  | 'WhatsApp LLM'
  | 'n8n Flows'
  | 'Zapier Zaps'
  | 'Apps Script'
  | 'Webhooks & JSON'
  | 'Vercel REST API';

export interface ValidationScenario {
  id: string;
  code: string;
  title: string;
  suite: ScenarioSuite;
  assistedBy: 'Cursor' | 'Claude Code' | 'ChatGPT';
  environment: 'Vercel Production' | 'Vercel Preview';
  status: 'Passed' | 'Running' | 'Queued';
  durationMs: number;
  assertionCount: number;
  expectedContract: string;
  lastRunAt: string;
}
