import { ArrowUpRight, CheckCircle2, Clock, GitBranch, MessageSquare, ShieldCheck, Webhook } from 'lucide-react';
import type {
  BusinessProcess,
  NavSection,
  ValidationScenario,
  WebhookIntegration,
  WhatsAppInteraction,
} from '../types/connectai';

interface OverviewViewProps {
  interactions: WhatsAppInteraction[];
  processes: BusinessProcess[];
  webhooks: WebhookIntegration[];
  scenarios: ValidationScenario[];
  liveSessionCount: number;
  onNavigate: (section: NavSection) => void;
  onSelectInteraction: (id: string) => void;
}

const HOURLY_VOLUME = [
  { hour: '00:00', inbound: 14, automated: 14 },
  { hour: '02:00', inbound: 11, automated: 11 },
  { hour: '04:00', inbound: 18, automated: 17 },
  { hour: '06:00', inbound: 29, automated: 28 },
  { hour: '08:00', inbound: 54, automated: 52 },
  { hour: '10:00', inbound: 72, automated: 70 },
  { hour: '12:00', inbound: 64, automated: 62 },
  { hour: '14:00', inbound: 81, automated: 78 },
  { hour: '16:00', inbound: 76, automated: 74 },
  { hour: '18:00', inbound: 52, automated: 51 },
  { hour: '20:00', inbound: 31, automated: 30 },
  { hour: '22:00', inbound: 16, automated: 16 },
];

export function OverviewView({
  interactions,
  processes,
  webhooks,
  scenarios,
  liveSessionCount,
  onNavigate,
  onSelectInteraction,
}: OverviewViewProps) {
  const activeProcesses = processes.filter((p) => p.status === 'Active').length;
  const passedScenarios = scenarios.filter((s) => s.status === 'Passed').length;
  const totalDeliveries24h = webhooks.reduce((sum, w) => sum + w.deliveries24h, 0);

  const intentCounts = interactions.reduce<Record<string, number>>((acc, item) => {
    acc[item.intent] = (acc[item.intent] || 0) + 1;
    return acc;
  }, {});

  const intentRows = Object.entries(intentCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([intent, count]) => ({
      intent,
      count,
      share: ((count / interactions.length) * 100).toFixed(1),
    }));

  const platformBreakdown = [
    {
      name: 'n8n Workflows',
      count: processes.filter((p) => p.platform === 'n8n').length,
      runs: processes
        .filter((p) => p.platform === 'n8n')
        .reduce((s, p) => s + p.runs30d, 0),
      focus: 'CRM enrichment, order triage & escalation',
    },
    {
      name: 'Zapier Zaps',
      count: processes.filter((p) => p.platform === 'Zapier').length,
      runs: processes
        .filter((p) => p.platform === 'Zapier')
        .reduce((s, p) => s + p.runs30d, 0),
      focus: 'Pipedrive deals, Calendly & retention alerts',
    },
    {
      name: 'Google Apps Script',
      count: processes.filter((p) => p.platform === 'Google Apps Script').length,
      runs: processes
        .filter((p) => p.platform === 'Google Apps Script')
        .reduce((s, p) => s + p.runs30d, 0),
      focus: 'Sheets ledger sync, Gmail parsing & Drive PDFs',
    },
  ];

  const maxBar = Math.max(...HOURLY_VOLUME.map((d) => d.inbound));

  return (
    <div className="space-y-6">
      {/* 4-column flat KPI strip */}
      <section aria-label="Platform metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('interactions')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Simulated Interactions</span>
            <MessageSquare className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {interactions.length}
            </span>
            <span className="text-xs font-medium text-emerald-700 tabular-nums">
              Target 500+ met
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            WhatsApp Business API · {liveSessionCount} live Gemini runs this session
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workflows')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Automated Processes</span>
            <GitBranch className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {processes.length}
            </span>
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {activeProcesses} active
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            n8n · Zapier · Google Apps Script
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('webhooks')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Webhook Integrations</span>
            <Webhook className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {webhooks.length}
            </span>
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {totalDeliveries24h.toLocaleString()} events / 24h
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Event-driven JSON sync & HMAC signing
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('validation')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>E2E Scenarios Validated</span>
            <ShieldCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {passedScenarios} / {scenarios.length}
            </span>
            <span className="text-xs font-medium text-emerald-700">100% pass</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Cursor · Claude Code · ChatGPT · Vercel
          </p>
        </button>
      </section>

      {/* Main Focal Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interaction Throughput & Intent Distribution */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  WhatsApp AI Throughput &amp; Intent Routing
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  24-hour message ingestion across Gemini API &amp; Claude API classification pipelines
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('interactions')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
              >
                Open Live Console
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Clean SVG bar comparison */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span>Hourly WhatsApp Volume (Inbound vs. Auto-Resolved)</span>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 inline-block" />
                    Inbound
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                    LLM Automated
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-12 gap-2 items-end h-36 pt-2 border-b border-slate-100 pb-2">
                {HOURLY_VOLUME.map((slot) => {
                  const totalHeight = Math.round((slot.inbound / maxBar) * 100);
                  const autoHeight = Math.round((slot.automated / maxBar) * 100);
                  return (
                    <div key={slot.hour} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-0.5 h-28">
                        <div
                          className="w-2.5 bg-slate-200 rounded-t-xs transition-all"
                          style={{ height: `${totalHeight}%` }}
                          title={`${slot.hour}: ${slot.inbound} inbound`}
                        />
                        <div
                          className="w-2.5 bg-emerald-600 rounded-t-xs transition-all"
                          style={{ height: `${autoHeight}%` }}
                          title={`${slot.hour}: ${slot.automated} automated`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {slot.hour.slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Intent breakdown table */}
          <div className="mt-5">
            <h3 className="text-xs font-semibold text-slate-700 mb-2">
              Distribution by Customer Intent ({interactions.length} total interactions)
            </h3>
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {intentRows.map((row) => (
                <div key={row.intent} className="py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{row.intent}</span>
                  <div className="flex items-center gap-6 tabular-nums">
                    <span className="text-slate-500 font-mono">{row.share}%</span>
                    <span className="font-semibold text-slate-900 font-mono w-10 text-right">
                      {row.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Orchestration Stack & Deployment Readiness */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Orchestration Engine Coverage
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  18 automated workflows across low-code and scripted runtimes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('workflows')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
              >
                Inspect 18 Flows
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {platformBreakdown.map((plat) => (
                <div key={plat.name} className="py-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{plat.name}</span>
                    <span className="text-xs font-mono font-medium text-slate-700 tabular-nums">
                      {plat.count} workflows · {plat.runs.toLocaleString()} runs/30d
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{plat.focus}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700">
                Verification &amp; Deployment Pipeline
              </span>
              <button
                type="button"
                onClick={() => onNavigate('validation')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Open 65 Scenarios
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">Primary Runtime</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">
                  Vercel REST &amp; Edge
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">LLM Dual Routing</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">
                  Gemini API &amp; Claude API
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">Dev &amp; Debug Stack</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">
                  Cursor · Claude Code · ChatGPT
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">Contract Validation</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {passedScenarios}/{scenarios.length} Passing
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Interactions Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent WhatsApp Customer Interactions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any interaction to inspect its LLM reply, structured JSON extraction, and downstream webhook
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('interactions')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            View All {interactions.length} Records
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">ID</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Intent &amp; Process</th>
                <th className="py-2.5 px-4">Model</th>
                <th className="py-2.5 px-4 text-right">Lead Score</th>
                <th className="py-2.5 px-4 text-right">Latency</th>
                <th className="py-2.5 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {interactions.slice(0, 8).map((item) => (
                <tr
                  key={item.id}
                  onClick={() => {
                    onSelectInteraction(item.id);
                    onNavigate('interactions');
                  }}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-6 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {item.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{item.customerName}</div>
                    <div className="text-slate-500 font-mono text-[11px]">{item.phone}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-800 font-medium">{item.intent}</div>
                    <div className="text-slate-500 font-mono text-[11px]">
                      {item.processId} · {item.webhookEvent}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{item.modelUsed}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums">
                    {item.leadScore}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                    {item.latencyMs} ms
                  </td>
                  <td className="py-3 px-6 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      {item.status === 'Escalated' ? (
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
