import type { BusinessProcess } from '../types/connectai';

export const INITIAL_PROCESSES: BusinessProcess[] = [
  // 6 n8n Workflows
  {
    id: 'PROC-N8N-01',
    name: 'WhatsApp Lead Enrichment & HubSpot Sync',
    platform: 'n8n',
    domain: 'Lead Management',
    triggerEvent: 'lead.qualified.v1',
    targetSystems: 'HubSpot CRM, Clearbit, Slack #sales-alerts',
    status: 'Active',
    runs30d: 1842,
    successRate: 99.6,
    avgDurationMs: 410,
    description:
      'Parses LLM-qualified WhatsApp lead JSON, enriches company domain attributes, upserts HubSpot deal stages, and posts owner assignments to Slack.',
    nodes: ['Webhook Trigger', 'JSON Schema Validator', 'Company Enrichment HTTP', 'HubSpot Upsert', 'Slack Notification'],
    codePreview: `{
  "workflow": "whatsapp_lead_enrichment_v2",
  "trigger": "POST /webhook/lead.qualified.v1",
  "nodes": [
    { "name": "ValidateLeadScore", "type": "n8n-nodes-base.if", "condition": "leadScore >= 70" },
    { "name": "HubSpotContactUpsert", "type": "n8n-nodes-base.hubspot", "operation": "upsert" },
    { "name": "NotifyAccountExec", "type": "n8n-nodes-base.slack", "channel": "#sales-alerts" }
  ]
}`,
  },
  {
    id: 'PROC-N8N-02',
    name: 'Multi-Step Order Exception Triage',
    platform: 'n8n',
    domain: 'Customer Support',
    triggerEvent: 'whatsapp.message.inbound',
    targetSystems: 'Shopify REST API, ShipStation, WhatsApp Cloud API',
    status: 'Active',
    runs30d: 2490,
    successRate: 99.2,
    avgDurationMs: 530,
    description:
      'Intercepts delayed-shipment inquiries from WhatsApp, queries carrier tracking milestones, and dispatches proactive ETA updates back to the thread.',
    nodes: ['WhatsApp Webhook', 'Order Ref Extractor', 'Carrier API Lookup', 'Branch Delay Logic', 'WhatsApp Template Reply'],
    codePreview: `{
  "workflow": "order_exception_triage",
  "retryPolicy": { "maxTries": 3, "waitBetweenTries": 2000 },
  "mapping": {
    "orderRef": "={{$json.entities.orderOrAccountRef}}",
    "carrierState": "={{$node['CarrierLookup'].json.status}}"
  }
}`,
  },
  {
    id: 'PROC-N8N-03',
    name: 'Invoice Overdue & Payment Retry Sequence',
    platform: 'n8n',
    domain: 'Notifications',
    triggerEvent: 'billing.stripe.invoice_paid',
    targetSystems: 'Stripe API, Xero Accounting, WhatsApp Business API',
    status: 'Active',
    runs30d: 764,
    successRate: 99.9,
    avgDurationMs: 365,
    description:
      'Triggers on invoice updates or payment failures, generates secure Stripe payment links, and logs signed PDF receipts into Xero.',
    nodes: ['Stripe Event Hook', 'Invoice State Check', 'PDF Receipt Fetch', 'WhatsApp Receipt Send', 'Xero Ledger Update'],
    codePreview: `{
  "workflow": "billing_invoice_sequence",
  "events": ["invoice.payment_failed", "invoice.paid"],
  "idempotencyKey": "={{$json.deliveryId}}"
}`,
  },
  {
    id: 'PROC-N8N-04',
    name: 'Support Sentiment Escalation Router',
    platform: 'n8n',
    domain: 'Customer Support',
    triggerEvent: 'support.ticket.escalated',
    targetSystems: 'PagerDuty, Linear, Zendesk',
    status: 'Active',
    runs30d: 618,
    successRate: 98.9,
    avgDurationMs: 295,
    description:
      'Evaluates LLM sentiment and urgency flags on inbound support chats; creates Linear bug tickets and pages on-call engineers for Critical threads.',
    nodes: ['Urgency Filter', 'Linear Issue Create', 'Zendesk Priority Sync', 'PagerDuty Alert'],
    codePreview: `{
  "workflow": "sentiment_escalation_router",
  "rule": "urgency === 'Critical' || sentiment === 'Frustrated'",
  "slaMinutes": 15
}`,
  },
  {
    id: 'PROC-N8N-05',
    name: 'Daily WhatsApp Funnel Digest to Operations',
    platform: 'n8n',
    domain: 'Notifications',
    triggerEvent: 'cron.daily.1800',
    targetSystems: 'PostgreSQL / Store, Slack #ops-metrics, Email',
    status: 'Active',
    runs30d: 310,
    successRate: 100.0,
    avgDurationMs: 620,
    description:
      'Aggregates daily WhatsApp volume, average LLM response latency, and lead conversion metrics into a single operational briefing.',
    nodes: ['Schedule Trigger', 'Aggregate Metrics Query', 'Format Summary Markdown', 'Slack Post'],
    codePreview: `{
  "workflow": "daily_ops_digest",
  "cron": "0 18 * * 1-5",
  "metrics": ["interactionsCount", "qualifiedLeads", "p95LatencyMs"]
}`,
  },
  {
    id: 'PROC-N8N-06',
    name: 'Abandoned Checkout Recovery Drip',
    platform: 'n8n',
    domain: 'Lead Management',
    triggerEvent: 'checkout.abandoned.v1',
    targetSystems: 'Shopify, WhatsApp Business Templates, CRM',
    status: 'Paused',
    runs30d: 492,
    successRate: 97.8,
    avgDurationMs: 440,
    description:
      'Waits 45 minutes after checkout abandonment, verifies opt-in status, and sends an approved WhatsApp recovery template with personalized cart summary.',
    nodes: ['Cart Abandoned Hook', 'Wait 45m Node', 'Opt-In Verification', 'WhatsApp Template Dispatch'],
    codePreview: `{
  "workflow": "abandoned_checkout_drip",
  "templateName": "cart_recovery_helpful_v1",
  "optInRequired": true
}`,
  },

  // 6 Zapier Zaps
  {
    id: 'PROC-ZAP-01',
    name: 'New Qualified Lead to Pipedrive & Gmail',
    platform: 'Zapier',
    domain: 'Lead Management',
    triggerEvent: 'lead.qualified.v1',
    targetSystems: 'Pipedrive CRM, Gmail, Slack',
    status: 'Active',
    runs30d: 1415,
    successRate: 99.4,
    avgDurationMs: 390,
    description:
      'Receives structured lead JSON via Catch Hook, creates a Pipedrive deal with leadScore metadata, and sends a personalized Gmail introduction.',
    nodes: ['Webhooks by Zapier (Catch Hook)', 'Filter: Score >= 75', 'Pipedrive Create Deal', 'Gmail Send Email'],
    codePreview: `{
  "zapId": "zap_pipedrive_lead_sync",
  "trigger": "Webhooks by Zapier -> Catch Hook",
  "steps": ["Formatter: Phone E.164", "Pipedrive: Find or Create Person", "Pipedrive: Create Deal", "Gmail: Send Thread"]
}`,
  },
  {
    id: 'PROC-ZAP-02',
    name: 'Calendly Booking to WhatsApp Reminder',
    platform: 'Zapier',
    domain: 'Notifications',
    triggerEvent: 'calendar.booking.confirmed',
    targetSystems: 'Calendly, WhatsApp Cloud API, Google Calendar',
    status: 'Active',
    runs30d: 1120,
    successRate: 99.7,
    avgDurationMs: 310,
    description:
      'Automatically dispatches a WhatsApp confirmation and 1-hour pre-meeting reminder whenever a prospect books or reschedules via Calendly.',
    nodes: ['Calendly Invitee Created', 'Delay Until 1h Before', 'WhatsApp Business Template', 'Calendar Note Append'],
    codePreview: `{
  "zapId": "zap_calendly_wa_reminder",
  "delay": "-1 hour before event_start_time",
  "payload": { "template": "meeting_reminder_en", "includeJoinUrl": true }
}`,
  },
  {
    id: 'PROC-ZAP-03',
    name: 'Typeform Discovery Submission to WhatsApp Welcome',
    platform: 'Zapier',
    domain: 'Lead Management',
    triggerEvent: 'form.submitted.v1',
    targetSystems: 'Typeform, Airtable, WhatsApp Business API',
    status: 'Active',
    runs30d: 890,
    successRate: 99.1,
    avgDurationMs: 355,
    description:
      'Normalizes Typeform survey fields into Airtable and initiates a contextual WhatsApp welcome message within 15 seconds of submission.',
    nodes: ['Typeform New Entry', 'Formatter JSON Normalize', 'Airtable Upsert Record', 'WhatsApp Outbound POST'],
    codePreview: `{
  "zapId": "zap_typeform_welcome",
  "airtableBase": "appConnectLeads2026",
  "slaTargetSeconds": 15
}`,
  },
  {
    id: 'PROC-ZAP-04',
    name: 'Stripe Subscription At-Risk Retention Alert',
    platform: 'Zapier',
    domain: 'Notifications',
    triggerEvent: 'billing.subscription.past_due',
    targetSystems: 'Stripe, Slack #cs-retention, Intercom',
    status: 'Active',
    runs30d: 284,
    successRate: 99.5,
    avgDurationMs: 280,
    description:
      'Notifies Customer Success in Slack and tags the account in Intercom when a high-value subscription enters past-due or cancellation intent.',
    nodes: ['Stripe Webhook', 'Lookup Account MRR', 'Intercom Tag At-Risk', 'Slack #cs-retention Post'],
    codePreview: `{
  "zapId": "zap_stripe_retention_alert",
  "mrrThresholdUsd": 500,
  "channels": ["slack", "intercom"]
}`,
  },
  {
    id: 'PROC-ZAP-05',
    name: 'Zendesk Priority Escalation Sync',
    platform: 'Zapier',
    domain: 'Customer Support',
    triggerEvent: 'support.ticket.escalated',
    targetSystems: 'Zendesk, Jira Service Management, WhatsApp',
    status: 'Active',
    runs30d: 540,
    successRate: 98.7,
    avgDurationMs: 425,
    description:
      'Creates linked engineering issues in Jira whenever a WhatsApp support thread is marked Urgent or Critical and mirrors status updates back to Zendesk.',
    nodes: ['Escalation Catch Hook', 'Zendesk Update Ticket', 'Jira Create Issue', 'WhatsApp Status Ack'],
    codePreview: `{
  "zapId": "zap_zendesk_jira_escalation",
  "priorityMap": { "Critical": "Highest", "High": "High" }
}`,
  },
  {
    id: 'PROC-ZAP-06',
    name: 'VIP Account Renewal Milestone Notifier',
    platform: 'Zapier',
    domain: 'Notifications',
    triggerEvent: 'crm.renewal.window_30d',
    targetSystems: 'Salesforce, Slack, Gmail',
    status: 'Active',
    runs30d: 196,
    successRate: 100.0,
    avgDurationMs: 330,
    description:
      'Alerts account owners 30 days ahead of annual contract renewal with recent WhatsApp CSAT summary and usage telemetry.',
    nodes: ['Salesforce Renewal Query', 'Code by Zapier Summary', 'Slack DM Owner', 'Gmail Draft Prep'],
    codePreview: `{
  "zapId": "zap_vip_renewal_notifier",
  "lookaheadDays": 30,
  "includeCsatSummary": true
}`,
  },

  // 6 Google Apps Script Automations
  {
    id: 'PROC-GAS-01',
    name: 'Google Sheets Lead Ledger Auto-Sync',
    platform: 'Google Apps Script',
    domain: 'Lead Management',
    triggerEvent: 'apps_script.sheets.row_upsert',
    targetSystems: 'Google Sheets, ConnectAI REST API',
    status: 'Active',
    runs30d: 3120,
    successRate: 99.8,
    avgDurationMs: 245,
    description:
      'doPost(e) web app endpoint that validates HMAC signatures, deduplicates phone numbers in Google Sheets, and appends structured LLM lead attributes.',
    nodes: ['doPost(e) Web App', 'HMAC Signature Check', 'Phone Deduplication', 'SpreadsheetApp.appendRow'],
    codePreview: `function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Leads');
  sheet.appendRow([
    new Date(), payload.customer.name, payload.customer.phone,
    payload.routing.intent, payload.routing.leadScore, payload.entities.productOrPlan
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`,
  },
  {
    id: 'PROC-GAS-02',
    name: 'Gmail Inbound Quote Request Parser',
    platform: 'Google Apps Script',
    domain: 'Lead Management',
    triggerEvent: 'gmail.label.quote_inbound',
    targetSystems: 'GmailApp, Gemini API Endpoint, Google Sheets',
    status: 'Active',
    runs30d: 685,
    successRate: 99.1,
    avgDurationMs: 490,
    description:
      'Scans labeled Gmail threads every 5 minutes, calls the ConnectAI extraction endpoint via UrlFetchApp, and triggers a WhatsApp confirmation if phone is present.',
    nodes: ['Time-Driven Trigger (5m)', 'GmailApp.search', 'UrlFetchApp JSON Extract', 'Sheets Log & WhatsApp Ping'],
    codePreview: `function processQuoteEmails() {
  const threads = GmailApp.search('label:quote-request is:unread');
  threads.forEach((thread) => {
    const body = thread.getMessages()[0].getPlainBody();
    UrlFetchApp.fetch('https://connectai.vercel.app/api/webhooks/dispatch', {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ eventName: 'quote.parsed.v1', payload: { subject: thread.getFirstMessageSubject(), body } })
    });
    thread.markRead();
  });
}`,
  },
  {
    id: 'PROC-GAS-03',
    name: 'Google Calendar Slot Confirmation & Sync',
    platform: 'Google Apps Script',
    domain: 'Customer Support',
    triggerEvent: 'calendar.booking.confirmed',
    targetSystems: 'CalendarApp, WhatsApp Cloud API',
    status: 'Active',
    runs30d: 940,
    successRate: 99.5,
    avgDurationMs: 270,
    description:
      'Books verified customer onboarding slots directly in Google Calendar from WhatsApp chat intents and returns the Meet link to the webhook pipeline.',
    nodes: ['Calendar Event Webhook', 'Conflict Check', 'CalendarApp.createEvent', 'Meet Link Return'],
    codePreview: `function createOnboardingSlot(req) {
  const cal = CalendarApp.getDefaultCalendar();
  const event = cal.createEvent(req.title, new Date(req.startIso), new Date(req.endIso), {
    guests: req.email, sendInvites: true
  });
  return { eventId: event.getId(), status: 'confirmed' };
}`,
  },
  {
    id: 'PROC-GAS-04',
    name: 'Daily Automation KPI Rollup Emailer',
    platform: 'Google Apps Script',
    domain: 'Notifications',
    triggerEvent: 'cron.daily.0800',
    targetSystems: 'Google Sheets, MailApp',
    status: 'Active',
    runs30d: 248,
    successRate: 100.0,
    avgDurationMs: 315,
    description:
      'Compiles daily interaction volume, escalated ticket counts, and Sheet conversion totals into an executive HTML briefing sent via MailApp.',
    nodes: ['Daily 8AM Trigger', 'Read Summary Ranges', 'Render HTML Digest', 'MailApp.sendEmail'],
    codePreview: `function sendDailyKpiRollup() {
  const summarySheet = SpreadsheetApp.getActive().getSheetByName('KPI_Summary');
  const metrics = summarySheet.getRange('A2:E2').getValues()[0];
  MailApp.sendEmail({ to: 'ops@connectai.io', subject: 'ConnectAI Daily Digest', body: metrics.join(' | ') });
}`,
  },
  {
    id: 'PROC-GAS-05',
    name: 'Google Drive Contract PDF Archiver',
    platform: 'Google Apps Script',
    domain: 'Customer Support',
    triggerEvent: 'contract.signed.v1',
    targetSystems: 'DriveApp, DocumentApp, Slack Webhook',
    status: 'Active',
    runs30d: 412,
    successRate: 99.3,
    avgDurationMs: 510,
    description:
      'Generates customer order confirmations from a Google Docs template, exports PDFs into customer-specific Drive folders, and posts share URLs.',
    nodes: ['Signed Webhook Ingest', 'Doc Template Clone', 'PDF Blob Export', 'Drive Folder Move'],
    codePreview: `function archiveContractPdf(customerName, refId) {
  const folder = DriveApp.getFoldersByName('ConnectAI_Contracts').next();
  const docCopy = DriveApp.getFileById(TEMPLATE_ID).makeCopy(refId + '_' + customerName, folder);
  const pdf = docCopy.getAs('application/pdf');
  return folder.createFile(pdf).getUrl();
}`,
  },
  {
    id: 'PROC-GAS-06',
    name: 'Sheet Row Edit Outbound Webhook Emitter',
    platform: 'Google Apps Script',
    domain: 'Notifications',
    triggerEvent: 'sheets.onEdit.status_changed',
    targetSystems: 'Google Sheets Installable Trigger, Vercel API',
    status: 'Active',
    runs30d: 1580,
    successRate: 98.8,
    avgDurationMs: 260,
    description:
      'Fires whenever an operations specialist updates a ticket status column in Google Sheets, pushing a signed JSON event to trigger a WhatsApp customer update.',
    nodes: ['onEdit Installable Trigger', 'Column Guard (Status)', 'Build JSON Payload', 'UrlFetchApp POST'],
    codePreview: `function onStatusColumnEdit(e) {
  if (e.range.getColumn() !== 6) return;
  const row = e.source.getActiveSheet().getRange(e.range.getRow(), 1, 1, 6).getValues()[0];
  UrlFetchApp.fetch('https://connectai.vercel.app/api/webhooks/dispatch', {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ eventName: 'sheet.status.updated', payload: { ref: row[0], status: row[5] } })
  });
}`,
  },
];
