import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, PauseCircle, Play, Search } from 'lucide-react';
import type {
  AutomationPlatform,
  BusinessProcess,
  ProcessDomain,
  ProcessExecutionLog,
} from '../types/connectai';

interface WorkflowsViewProps {
  processes: BusinessProcess[];
  selectedProcessId: string;
  onSelectProcessId: (id: string) => void;
  onToggleStatus: (id: string) => void;
}

export function WorkflowsView({
  processes,
  selectedProcessId,
  onSelectProcessId,
  onToggleStatus,
}: WorkflowsViewProps) {
  const [platformFilter, setPlatformFilter] = useState<'All' | AutomationPlatform>('All');
  const [domainFilter, setDomainFilter] = useState<'All' | ProcessDomain>('All');
  const [search, setSearch] = useState('');
  const [runningId, setRunningId] = useState<string | null>(null);
  const [executionLogs, setExecutionLogs] = useState<Record<string, ProcessExecutionLog>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return processes.filter((p) => {
      if (platformFilter !== 'All' && p.platform !== platformFilter) return false;
      if (domainFilter !== 'All' && p.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.triggerEvent.toLowerCase().includes(q) ||
        p.targetSystems.toLowerCase().includes(q)
      );
    });
  }, [processes, platformFilter, domainFilter, search]);

  const selected = useMemo(
    () => processes.find((p) => p.id === selectedProcessId) || filtered[0] || processes[0],
    [processes, filtered, selectedProcessId]
  );

  const handleExecuteProcess = async (proc: BusinessProcess) => {
    setRunningId(proc.id);
    onSelectProcessId(proc.id);
    try {
      const res = await fetch('/api/workflows/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          processId: proc.id,
          platform: proc.platform,
          name: proc.name,
          nodes: proc.nodes,
        }),
      });
      if (res.ok) {
        const log = (await res.json()) as ProcessExecutionLog;
        setExecutionLogs((prev) => ({ ...prev, [proc.id]: log }));
      }
    } finally {
      setRunningId(null);
    }
  };

  const latestLog = selected ? executionLogs[selected.id] : undefined;

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { label: `All (${processes.length})`, value: 'All' },
                {
                  label: `n8n (${processes.filter((p) => p.platform === 'n8n').length})`,
                  value: 'n8n',
                },
                {
                  label: `Zapier (${processes.filter((p) => p.platform === 'Zapier').length})`,
                  value: 'Zapier',
                },
                {
                  label: `Apps Script (${
                    processes.filter((p) => p.platform === 'Google Apps Script').length
                  })`,
                  value: 'Google Apps Script',
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setPlatformFilter(tab.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  platformFilter === tab.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by business domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'All' | ProcessDomain)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
          >
            <option value="All">All Domains</option>
            <option value="Lead Management">Lead Management</option>
            <option value="Customer Support">Customer Support</option>
            <option value="Notifications">Notifications</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter 18 processes..."
            className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700 w-full sm:w-64"
          />
        </div>
      </section>

      {/* Master-Detail Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 18 Processes Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Automated Business Processes ({filtered.length})
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {processes.filter((p) => p.status === 'Active').length} active
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-800">No processes match your filter</p>
              <button
                type="button"
                onClick={() => {
                  setPlatformFilter('All');
                  setDomainFilter('All');
                  setSearch('');
                }}
                className="mt-3 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
              >
                Show All 18 Processes
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((proc) => {
                const isSelected = selected?.id === proc.id;
                const isRunning = runningId === proc.id;
                return (
                  <div
                    key={proc.id}
                    onClick={() => onSelectProcessId(proc.id)}
                    className={`px-5 py-3.5 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                      isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono text-slate-700">{proc.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">{proc.platform}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proc.domain}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                        {proc.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        Trigger: <span className="font-mono">{proc.triggerEvent}</span> ·{' '}
                        {proc.targetSystems}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs tabular-nums mr-1">
                        <div className="font-mono font-medium text-slate-900">
                          {proc.runs30d.toLocaleString()} runs
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {proc.successRate}% ok
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStatus(proc.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 rounded-md text-slate-700 whitespace-nowrap shrink-0"
                        title="Toggle workflow state"
                      >
                        {proc.status === 'Active' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Active
                          </>
                        ) : (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                            Paused
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExecuteProcess(proc);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0"
                      >
                        {isRunning ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        Run
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Process Blueprint & Execution Trace */}
        {selected && (
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selected.id} · {selected.platform} · {selected.domain}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-1">{selected.name}</h2>
              </div>
              <button
                type="button"
                disabled={runningId === selected.id}
                onClick={() => handleExecuteProcess(selected)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0"
              >
                {runningId === selected.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Execute Test Run
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{selected.description}</p>

            {/* Node sequence */}
            <div>
              <h3 className="text-xs font-semibold text-slate-800 mb-2">
                Pipeline Nodes ({selected.nodes.length})
              </h3>
              <ol className="space-y-1.5">
                {selected.nodes.map((node, idx) => (
                  <li
                    key={node}
                    className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs"
                  >
                    <span className="font-medium text-slate-800">
                      <span className="font-mono text-slate-400 mr-2 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {node}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Ready</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Live Execution Trace if triggered */}
            {latestLog && (
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Execution Trace · {latestLog.executionId}
                  </span>
                  <span className="text-xs font-mono text-slate-600 tabular-nums">
                    {latestLog.durationMs} ms total
                  </span>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                  {latestLog.steps.map((step) => (
                    <div key={step.stepIndex} className="px-3 py-2 text-xs">
                      <div className="flex items-center justify-between font-medium text-slate-800">
                        <span>
                          {step.stepIndex}. {step.nodeName}
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {step.durationMs} ms
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{step.outputSummary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Blueprint / Script Definition */}
            <div>
              <h3 className="text-xs font-semibold text-slate-800 mb-2">
                {selected.platform === 'Google Apps Script'
                  ? 'Apps Script Handler'
                  : 'Workflow JSON Definition'}
              </h3>
              <pre className="bg-slate-900 text-slate-100 rounded-md p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {selected.codePreview}
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
