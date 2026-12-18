import type { LlmProvider, WhatsAppInteraction } from '../types/connectai';

interface TemplateSeed {
  intent: WhatsAppInteraction['intent'];
  urgency: WhatsAppInteraction['urgency'];
  sentiment: WhatsAppInteraction['sentiment'];
  leadScore: number;
  processId: string;
  webhookEvent: string;
  inbound: (name: string, ref: string) => string;
  outbound: (name: string, ref: string) => string;
  action: string;
  timeframe: string;
  plan: string;
}

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Lucas', 'Priya', 'Daniel', 'Sofia', 'Noah', 'Elena',
  'Rohan', 'Hannah', 'Mateo', 'Nadia', 'Liam', 'Chloe', 'Vikram', 'Zara',
  'Ethan', 'Ananya', 'Oliver', 'Claire', 'Kabir', 'Isabel', 'Julian', 'Meera',
];

const LAST_NAMES = [
  'Patel', 'Lindqvist', 'Morales', 'Sharma', 'Kim', 'Bennett', 'Alvarez', 'Nair',
  'Kowalski', 'Chen', 'Okafor', 'Fischer', 'Reyes', 'Kapoor', 'Mercer', 'Das',
];

const REGIONS = ['US-West', 'US-East', 'EU-Central', 'APAC-South', 'UK-London', 'LATAM'];

const TEMPLATES: TemplateSeed[] = [
  {
    intent: 'Lead Qualification',
    urgency: 'High',
    sentiment: 'Positive',
    leadScore: 91,
    processId: 'PROC-N8N-01',
    webhookEvent: 'lead.qualified.v1',
    inbound: (_name, ref) =>
      `Hi, we have 45 support reps and want to automate WhatsApp order updates. Can we get enterprise pricing for reference ${ref}?`,
    outbound: (name, ref) =>
      `Hi ${name}, thanks for reaching out. I have logged your 45-seat requirement (${ref}) and routed it to our solutions team for a tailored enterprise quote today.`,
    action: 'Generate Enterprise Proposal',
    timeframe: 'Today before 5:00 PM',
    plan: 'Enterprise Automation (45 seats)',
  },
  {
    intent: 'Order Support',
    urgency: 'Medium',
    sentiment: 'Urgent',
    leadScore: 42,
    processId: 'PROC-N8N-02',
    webhookEvent: 'whatsapp.message.inbound',
    inbound: (_name, ref) =>
      `Checking on shipment ${ref} — tracking has not updated since yesterday morning. Can you confirm dispatch status?`,
    outbound: (name, ref) =>
      `Hello ${name}, I checked dispatch ${ref}. Your parcel cleared carrier sorting this morning and is scheduled for delivery tomorrow by 2:00 PM.`,
    action: 'Verify Carrier Dispatch Status',
    timeframe: 'Within 24 hours',
    plan: 'Standard Fulfillment',
  },
  {
    intent: 'Appointment Booking',
    urgency: 'Medium',
    sentiment: 'Positive',
    leadScore: 78,
    processId: 'PROC-ZAP-02',
    webhookEvent: 'calendar.booking.confirmed',
    inbound: (_name, ref) =>
      `Can we reschedule our onboarding walkthrough (${ref}) to Thursday at 11:00 AM EST?`,
    outbound: (name, ref) =>
      `Done, ${name}. Your walkthrough (${ref}) is confirmed for Thursday at 11:00 AM EST and a calendar invite has been dispatched to your email.`,
    action: 'Reschedule Calendar Walkthrough',
    timeframe: 'Thursday 11:00 AM EST',
    plan: 'Growth Onboarding',
  },
  {
    intent: 'Billing Inquiry',
    urgency: 'High',
    sentiment: 'Neutral',
    leadScore: 64,
    processId: 'PROC-N8N-03',
    webhookEvent: 'billing.stripe.invoice_paid',
    inbound: (_name, ref) =>
      `We updated our corporate card on file. Could you re-run invoice ${ref} and send the PDF receipt here?`,
    outbound: (name, ref) =>
      `Hi ${name}, invoice ${ref} has been processed against your updated card. Your paid PDF receipt is synced to your billing contact and archived.`,
    action: 'Retry Card Charge & Issue Receipt',
    timeframe: 'Immediate',
    plan: 'Pro Monthly Plan',
  },
  {
    intent: 'Technical Escalation',
    urgency: 'Critical',
    sentiment: 'Frustrated',
    leadScore: 35,
    processId: 'PROC-ZAP-05',
    webhookEvent: 'support.ticket.escalated',
    inbound: (_name, ref) =>
      `Our outbound webhook endpoint returned 502 on payload ${ref}. Need an engineer to review retry logs ASAP.`,
    outbound: (name, ref) =>
      `Hi ${name}, I have escalated incident ${ref} as Priority 1 to our platform engineering queue. Automated retries are paused and an engineer will reply within 15 minutes.`,
    action: 'Escalate Webhook 502 Incident',
    timeframe: 'Within 15 minutes',
    plan: 'API Platform Tier',
  },
  {
    intent: 'Onboarding',
    urgency: 'Low',
    sentiment: 'Positive',
    leadScore: 84,
    processId: 'PROC-GAS-01',
    webhookEvent: 'apps_script.sheets.row_upsert',
    inbound: (_name, ref) =>
      `We verified our Meta Business ID (${ref}). What is the next step to connect Google Sheets lead sync?`,
    outbound: (name, ref) =>
      `Welcome aboard, ${name}. Your Meta Business ID (${ref}) is verified—our Apps Script connector is ready to map incoming WhatsApp leads directly into your Sheet.`,
    action: 'Provision Sheets Lead Connector',
    timeframe: 'This week',
    plan: 'Workspace Starter',
  },
];

function buildSimulatedInteractions(count: number): WhatsAppInteraction[] {
  const records: WhatsAppInteraction[] = [];
  const baseEpoch = Date.UTC(2026, 11, 17, 18, 45, 0);

  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 5 + 3) % LAST_NAMES.length];
    const customerName = `${first} ${last}`;
    const tpl = TEMPLATES[i % TEMPLATES.length];
    const refNum = 4100 + i;
    const ref = `CAI-${refNum}`;
    const areaCode = 210 + ((i * 17) % 680);
    const mid = 310 + ((i * 29) % 640);
    const tail = String(1000 + ((i * 73) % 8999));
    const phone = `+1 (${areaCode}) ${mid}-${tail}`;
    const modelUsed: LlmProvider = i % 3 === 0 ? 'Claude API' : 'Gemini API';
    const latencyMs = 310 + ((i * 37) % 420);
    const status: WhatsAppInteraction['status'] =
      tpl.urgency === 'Critical' ? 'Escalated' : i % 4 === 0 ? 'Synced' : 'Delivered';

    const dt = new Date(baseEpoch - i * 195_000);
    const hh = String(dt.getUTCHours()).padStart(2, '0');
    const mm = String(dt.getUTCMinutes()).padStart(2, '0');
    const ss = String(dt.getUTCSeconds()).padStart(2, '0');

    records.push({
      id: `WA-${String(count - i).padStart(4, '0')}`,
      customerName,
      phone,
      region: REGIONS[i % REGIONS.length],
      intent: tpl.intent,
      urgency: tpl.urgency,
      sentiment: tpl.sentiment,
      leadScore: Math.min(99, Math.max(18, tpl.leadScore + ((i % 7) - 3) * 2)),
      modelUsed,
      status,
      latencyMs,
      inboundMessage: tpl.inbound(first, ref),
      outboundReply: tpl.outbound(first, ref),
      timestamp: `${dt.toISOString().slice(0, 10)} ${hh}:${mm}:${ss}`,
      processId: tpl.processId,
      webhookEvent: tpl.webhookEvent,
      extractedJson: {
        orderOrAccountRef: ref,
        requestedAction: tpl.action,
        preferredTimeframe: tpl.timeframe,
        productOrPlan: tpl.plan,
      },
    });
  }

  return records;
}

export const INITIAL_INTERACTIONS: WhatsAppInteraction[] = buildSimulatedInteractions(518);
