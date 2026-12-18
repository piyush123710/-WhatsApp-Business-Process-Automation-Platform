import { useState } from 'react';
import {
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquare,
  ShieldCheck,
  Webhook,
  X,
} from 'lucide-react';
import { InteractionsView } from './components/InteractionsView';
import { OverviewView } from './components/OverviewView';
import { ValidationView } from './components/ValidationView';
import { WebhooksView } from './components/WebhooksView';
import { WorkflowsView } from './components/WorkflowsView';
import { INITIAL_INTERACTIONS } from './data/interactions';
import { INITIAL_SCENARIOS } from './data/scenarios';
import { INITIAL_WEBHOOKS } from './data/webhooks';
import { INITIAL_PROCESSES } from './data/workflows';
import type {
  BusinessProcess,
  NavSection,
  ValidationScenario,
  WebhookDeliveryReceipt,
  WebhookIntegration,
  WhatsAppInteraction,
} from './types/connectai';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  interactions: 'WhatsApp AI Console',
  workflows: 'Business Processes',
  webhooks: 'Webhooks & JSON',
  validation: 'E2E Validation',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [interactions, setInteractions] = useState<WhatsAppInteraction[]>(INITIAL_INTERACTIONS);
  const [selectedInteractionId, setSelectedInteractionId] = useState<string>(
    INITIAL_INTERACTIONS[0].id
  );
  const [liveSessionCount, setLiveSessionCount] = useState(0);

  const [processes, setProcesses] = useState<BusinessProcess[]>(INITIAL_PROCESSES);
  const [selectedProcessId, setSelectedProcessId] = useState<string>(INITIAL_PROCESSES[0].id);

  const [webhooks, setWebhooks] = useState<WebhookIntegration[]>(INITIAL_WEBHOOKS);
  const [selectedWebhookEvent, setSelectedWebhookEvent] = useState<string>('');
  const [recentReceipts, setRecentReceipts] = useState<WebhookDeliveryReceipt[]>([]);

  const [scenarios, setScenarios] = useState<ValidationScenario[]>(INITIAL_SCENARIOS);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleAddLiveInteraction = (item: WhatsAppInteraction) => {
    setInteractions((prev) => [item, ...prev]);
    setLiveSessionCount((c) => c + 1);

    setWebhooks((prev) =>
      prev.map((w) =>
        w.eventName === item.webhookEvent ? { ...w, deliveries24h: w.deliveries24h + 1 } : w
      )
    );
    setProcesses((prev) =>
      prev.map((p) => (p.id === item.processId ? { ...p, runs30d: p.runs30d + 1 } : p))
    );
  };

  const handleToggleProcessStatus = (id: string) => {
    setProcesses((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: p.status === 'Active' ? 'Paused' : 'Active' } : p
      )
    );
  };

  const handleWebhookDelivery = (webhookId: string, receipt: WebhookDeliveryReceipt) => {
    setWebhooks((prev) =>
      prev.map((w) =>
        w.id === webhookId ? { ...w, deliveries24h: w.deliveries24h + 1 } : w
      )
    );
    setRecentReceipts((prev) => [receipt, ...prev]);
  };

  const navItems: {
    id: NavSection;
    label: string;
    count: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: 'overview', label: 'Overview', count: '', icon: LayoutDashboard },
    {
      id: 'interactions',
      label: 'WhatsApp AI',
      count: String(interactions.length),
      icon: MessageSquare,
    },
    {
      id: 'workflows',
      label: 'Business Processes',
      count: String(processes.length),
      icon: GitBranch,
    },
    {
      id: 'webhooks',
      label: 'Webhooks & JSON',
      count: String(webhooks.length),
      icon: Webhook,
    },
    {
      id: 'validation',
      label: 'E2E Validation',
      count: String(scenarios.length),
      icon: ShieldCheck,
    },
  ];

  const handleNavClick = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleNavClick('overview')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="24" height="24" rx="6" fill="#047857" />
                <path
                  d="M7 12.5C7 9.46243 9.46243 7 12.5 7C15.5376 7 18 9.46243 18 12.5C18 15.5376 15.5376 18 12.5 18H7.5L8.9 15.6C7.7 14.7 7 13.65 7 12.5Z"
                  stroke="#FFFFFF"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
                ConnectAI
              </span>
            </button>

            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.count && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-emerald-800 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Stack Reference List */}
          <div className="px-5 pt-4 mt-2 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-400 mb-2">
              Connected Stack
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center justify-between">
                <span>WhatsApp Business API</span>
                <span className="font-mono text-[11px] text-slate-500">v2.1</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Gemini &amp; Claude API</span>
                <span className="font-mono text-[11px] text-slate-500">LLM</span>
              </li>
              <li className="flex items-center justify-between">
                <span>n8n · Zapier · Apps Script</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">18</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Vercel Edge &amp; REST</span>
                <span className="font-mono text-[11px] text-slate-500">Prod</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Workspace Operator Footer */}
        <div className="p-4 border-t border-slate-200 flex items-center gap-3">
          {!avatarFailed ? (
            <img
              src="/src/assets/images/operator_profile_avatar_1797563799732.jpg"
              alt="Elena Vance, Automation Lead"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-md object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-md bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
              EV
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">Elena Vance</div>
            <div className="text-[11px] text-slate-500 truncate">Automation Architecture</div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 font-medium hidden sm:inline">ConnectAI</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('interactions')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              New WhatsApp Simulation
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewView
              interactions={interactions}
              processes={processes}
              webhooks={webhooks}
              scenarios={scenarios}
              liveSessionCount={liveSessionCount}
              onNavigate={setActiveSection}
              onSelectInteraction={(id) => setSelectedInteractionId(id)}
            />
          )}

          {activeSection === 'interactions' && (
            <InteractionsView
              interactions={interactions}
              selectedId={selectedInteractionId}
              onSelectId={setSelectedInteractionId}
              onAddLiveInteraction={handleAddLiveInteraction}
              onNavigateToProcess={(processId) => {
                setSelectedProcessId(processId);
                setActiveSection('workflows');
              }}
              onNavigateToWebhook={(eventName) => {
                setSelectedWebhookEvent(eventName);
                setActiveSection('webhooks');
              }}
            />
          )}

          {activeSection === 'workflows' && (
            <WorkflowsView
              processes={processes}
              selectedProcessId={selectedProcessId}
              onSelectProcessId={setSelectedProcessId}
              onToggleStatus={handleToggleProcessStatus}
            />
          )}

          {activeSection === 'webhooks' && (
            <WebhooksView
              webhooks={webhooks}
              selectedEventName={selectedWebhookEvent}
              onSelectWebhookId={() => {}}
              onDeliveryRecorded={handleWebhookDelivery}
              recentReceipts={recentReceipts}
            />
          )}

          {activeSection === 'validation' && (
            <ValidationView scenarios={scenarios} onUpdateScenarios={setScenarios} />
          )}
        </main>
      </div>
    </div>
  );
}
