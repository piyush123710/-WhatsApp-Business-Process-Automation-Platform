import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  Send,
} from 'lucide-react';
import type { NavSection, WhatsAppInteraction } from '../types/connectai';

interface InteractionsViewProps {
  interactions: WhatsAppInteraction[];
  selectedId: string;
  onSelectId: (id: string) => void;
  onAddLiveInteraction: (item: WhatsAppInteraction) => void;
  onNavigateToProcess: (processId: string) => void;
  onNavigateToWebhook: (eventName: string) => void;
  onNavigate?: (section: NavSection) => void;
}

const PRESET_SCENARIOS = [
  {
    label: 'Enterprise Lead',
    customerName: 'Elena Rostova',
    phone: '+1 (415) 742-9901',
    context: 'Lead Qualification',
    message:
      'Hi ConnectAI team, we run 60 support agents across North America and want to automate WhatsApp order updates into HubSpot. Can we schedule an enterprise demo this Thursday?',
  },
  {
    label: 'Order Delay Lookup',
    customerName: 'Marcus Vance',
    phone: '+1 (312) 488-2219',
    context: 'Customer Support',
    message:
      'Order CAI-8842 has been stuck in carrier sorting for 36 hours. Can you confirm the delivery ETA and send an update?',
  },
  {
    label: 'Webhook 502 Incident',
    customerName: 'Priya Nair',
    phone: '+1 (650) 901-3340',
    context: 'Technical Escalation',
    message:
      'Urgent: our n8n webhook endpoint just returned HTTP 502 on lead.qualified.v1 payloads. We need engineering triage immediately.',
  },
  {
    label: 'Billing Invoice Receipt',
    customerName: 'David Chen',
    phone: '+1 (212) 619-7743',
    context: 'Billing Inquiry',
    message:
      'We updated our corporate Visa for invoice CAI-9104. Please re-process the charge and send the PDF receipt to our finance team.',
  },
];

const PAGE_SIZE = 20;

export function InteractionsView({
  interactions,
  selectedId,
  onSelectId,
  onAddLiveInteraction,
  onNavigateToProcess,
  onNavigateToWebhook,
}: InteractionsViewProps) {
  const [customerName, setCustomerName] = useState(PRESET_SCENARIOS[0].customerName);
  const [phone, setPhone] = useState(PRESET_SCENARIOS[0].phone);
  const [channelContext, setChannelContext] = useState(PRESET_SCENARIOS[0].context);
  const [messageInput, setMessageInput] = useState(PRESET_SCENARIOS[0].message);
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastSignature, setLastSignature] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [intentFilter, setIntentFilter] = useState<string>('All');
  const [modelFilter, setModelFilter] = useState<'All' | 'Gemini API' | 'Claude API'>('All');
  const [page, setPage] = useState(1);

  const selectedInteraction = useMemo(
    () => interactions.find((item) => item.id === selectedId) || interactions[0],
    [interactions, selectedId]
  );

  const filteredInteractions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return interactions.filter((item) => {
      if (intentFilter !== 'All' && item.intent !== intentFilter) return false;
      if (modelFilter !== 'All' && item.modelUsed !== modelFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.inboundMessage.toLowerCase().includes(q) ||
        item.processId.toLowerCase().includes(q)
      );
    });
  }, [interactions, searchQuery, intentFilter, modelFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInteractions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredInteractions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || isSending) return;

    setIsSending(true);
    setErrorBanner(null);

    try {
      const response = await fetch('/api/whatsapp/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          channelContext,
          message: messageInput,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorBanner(data.error || 'Failed to execute live Gemini WhatsApp interaction.');
        return;
      }

      const structured = data.structured;
      const now = new Date();
      const timestamp = `${now.toISOString().slice(0, 10)} ${now
        .toISOString()
        .slice(11, 19)}`;

      const nextId = `WA-${String(interactions.length + 1).padStart(4, '0')}`;
      const newRecord: WhatsAppInteraction = {
        id: nextId,
        customerName: customerName.trim() || 'Inbound Customer',
        phone: phone.trim() || '+1 (415) 890-4412',
        region: 'US-West',
        intent: structured.intent || 'Lead Qualification',
        urgency: structured.urgency || 'Medium',
        sentiment: structured.sentiment || 'Neutral',
        leadScore: Number(structured.leadScore) || 75,
        modelUsed: 'Gemini API',
        status: structured.urgency === 'Critical' ? 'Escalated' : 'Synced',
        latencyMs: data.latencyMs || 420,
        inboundMessage: messageInput.trim(),
        outboundReply: data.replyText,
        timestamp,
        processId: structured.recommendedProcessId || 'PROC-N8N-01',
        webhookEvent: structured.webhookEventName || 'whatsapp.message.inbound',
        isLive: true,
        extractedJson: structured.extractedEntities || {
          orderOrAccountRef: 'LIVE-SESSION',
          requestedAction: structured.summary || 'Automated follow-up',
          preferredTimeframe: 'Immediate',
          productOrPlan: 'ConnectAI Platform',
        },
      };

      onAddLiveInteraction(newRecord);
      onSelectId(newRecord.id);
      setLastSignature(data.webhookDispatch?.signature || null);
      setPage(1);
    } catch (err: unknown) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Network error calling /api/whatsapp/simulate.'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Gemini WhatsApp Simulator + Inspector */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Live Composer */}
        <form
          onSubmit={handleSimulate}
          className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Live WhatsApp Business &amp; Gemini Simulator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calls server-side Gemini Interactions API to generate a WhatsApp reply, structured JSON, and signed webhook
                </p>
              </div>
            </div>

            {/* Preset quick fills */}
            <div className="mt-4">
              <span className="text-xs font-medium text-slate-500 block mb-2">
                Load test scenario:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SCENARIOS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCustomerName(preset.customerName);
                      setPhone(preset.phone);
                      setChannelContext(preset.context);
                      setMessageInput(preset.message);
                      setErrorBanner(null);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="wa-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Customer Name
                </label>
                <input
                  id="wa-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="wa-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  WhatsApp E.164
                </label>
                <input
                  id="wa-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="wa-ctx" className="block text-xs font-medium text-slate-700 mb-1">
                  Routing Context
                </label>
                <select
                  id="wa-ctx"
                  value={channelContext}
                  onChange={(e) => setChannelContext(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
                >
                  <option value="Lead Qualification">Lead Qualification</option>
                  <option value="Customer Support">Customer Support</option>
                  <option value="Technical Escalation">Technical Escalation</option>
                  <option value="Billing Inquiry">Billing Inquiry</option>
                  <option value="Appointment Booking">Appointment Booking</option>
                </select>
              </div>
            </div>

            <div className="mt-3">
              <label htmlFor="wa-msg" className="block text-xs font-medium text-slate-700 mb-1">
                Inbound WhatsApp Message
              </label>
              <textarea
                id="wa-msg"
                rows={4}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Enter an inbound customer WhatsApp message..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700 resize-y"
              />
            </div>

            {errorBanner && (
              <div
                role="alert"
                className="mt-3 p-3 rounded-md border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorBanner}</span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Engine: Gemini API (gemini-4-hydrogen) · Store disabled
            </span>
            <button
              type="submit"
              disabled={isSending || !messageInput.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Processing LLM &amp; Webhook...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send &amp; Trigger Automation
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right: Selected Interaction & Structured JSON Inspector */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Interaction Inspector · {selectedInteraction.id}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedInteraction.customerName} · {selectedInteraction.phone} ·{' '}
                  {selectedInteraction.timestamp}
                </p>
              </div>
              <div className="text-xs font-mono text-slate-600 tabular-nums">
                {selectedInteraction.modelUsed} · {selectedInteraction.latencyMs} ms
              </div>
            </div>

            {/* Two-sided WhatsApp Thread */}
            <div className="mt-4 space-y-3 bg-slate-50 border border-slate-200 rounded-md p-4">
              <div className="max-w-[88%]">
                <div className="text-[11px] font-medium text-slate-500 mb-1">
                  Customer Inbound · WhatsApp Business API
                </div>
                <div className="bg-white border border-slate-200 rounded-md px-3.5 py-2.5 text-xs text-slate-800 leading-relaxed">
                  {selectedInteraction.inboundMessage}
                </div>
              </div>

              <div className="max-w-[88%] ml-auto text-right">
                <div className="text-[11px] font-medium text-emerald-700 mb-1">
                  ConnectAI Reply ({selectedInteraction.modelUsed})
                </div>
                <div className="bg-emerald-700 text-white rounded-md px-3.5 py-2.5 text-xs text-left leading-relaxed">
                  {selectedInteraction.outboundReply}
                </div>
              </div>
            </div>

            {/* Structured JSON Output */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Extracted JSON Payload &amp; Routing Contract
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Score {selectedInteraction.leadScore} · {selectedInteraction.urgency} Urgency
                </span>
              </div>
              <pre className="bg-slate-900 text-slate-100 rounded-md p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {JSON.stringify(
                  {
                    interactionId: selectedInteraction.id,
                    intent: selectedInteraction.intent,
                    urgency: selectedInteraction.urgency,
                    sentiment: selectedInteraction.sentiment,
                    leadScore: selectedInteraction.leadScore,
                    recommendedProcess: selectedInteraction.processId,
                    webhookEvent: selectedInteraction.webhookEvent,
                    entities: selectedInteraction.extractedJson,
                  },
                  null,
                  2
                )}
              </pre>
              {lastSignature && selectedInteraction.isLive && (
                <p className="mt-2 text-[11px] font-mono text-emerald-700 truncate">
                  HMAC Signature: {lastSignature}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigateToProcess(selectedInteraction.processId)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-emerald-700 transition-colors"
            >
              Inspect {selectedInteraction.processId}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateToWebhook(selectedInteraction.webhookEvent)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              Test Webhook {selectedInteraction.webhookEvent}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 518+ Interactions Directory */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Customer Interaction Ledger ({filteredInteractions.length} of {interactions.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Search and inspect all simulated and live WhatsApp Business API conversations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search customer, phone, ID..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700 w-56"
              />
            </div>

            <select
              aria-label="Filter by intent"
              value={intentFilter}
              onChange={(e) => {
                setIntentFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
            >
              <option value="All">All Intents</option>
              <option value="Lead Qualification">Lead Qualification</option>
              <option value="Order Support">Order Support</option>
              <option value="Appointment Booking">Appointment Booking</option>
              <option value="Billing Inquiry">Billing Inquiry</option>
              <option value="Technical Escalation">Technical Escalation</option>
              <option value="Onboarding">Onboarding</option>
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(['All', 'Gemini API', 'Claude API'] as const).map((model) => (
                <button
                  key={model}
                  type="button"
                  onClick={() => {
                    setModelFilter(model);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    modelFilter === model
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {model}
                </button>
              ))}
            </div>
          </div>
        </div>

        {pagedRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800">No matching interactions found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search filter or send a new simulated WhatsApp message above.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIntentFilter('All');
                setModelFilter('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6">ID</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Inbound Snippet</th>
                  <th className="py-2.5 px-4">Intent &amp; Target</th>
                  <th className="py-2.5 px-4">LLM</th>
                  <th className="py-2.5 px-4 text-right">Score</th>
                  <th className="py-2.5 px-4 text-right">Latency</th>
                  <th className="py-2.5 px-6 text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pagedRows.map((row) => {
                  const isSelected = row.id === selectedInteraction.id;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelectId(row.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-6 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {row.id}
                        {row.isLive ? ' (Live)' : ''}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{row.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">{row.phone}</div>
                      </td>
                      <td className="py-2.5 px-4 max-w-xs truncate text-slate-600">
                        {row.inboundMessage}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{row.intent}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {row.processId} · {row.urgency}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                        {row.modelUsed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-900 tabular-nums">
                        {row.leadScore}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                        {row.latencyMs} ms
                      </td>
                      <td className="py-2.5 px-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Page {safePage} of {totalPages} · Showing {pagedRows.length} interactions
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
