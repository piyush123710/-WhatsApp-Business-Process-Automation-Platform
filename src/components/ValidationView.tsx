import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Play, Search } from 'lucide-react';
import type { ScenarioSuite, ValidationScenario } from '../types/connectai';

interface ValidationViewProps {
  scenarios: ValidationScenario[];
  onUpdateScenarios: React.Dispatch<React.SetStateAction<ValidationScenario[]>>;
}

export function ValidationView({ scenarios, onUpdateScenarios }: ValidationViewProps) {
  const [suiteFilter, setSuiteFilter] = useState<'All' | ScenarioSuite>('All');
  const [toolFilter, setToolFilter] = useState<'All' | 'Cursor' | 'Claude Code' | 'ChatGPT'>('All');
  const [search, setSearch] = useState('');
  const [isRunningAll, setIsRunningAll] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (suiteFilter !== 'All' && s.suite !== suiteFilter) return false;
      if (toolFilter !== 'All' && s.assistedBy !== toolFilter) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.expectedContract.toLowerCase().includes(q)
      );
    });
  }, [scenarios, suiteFilter, toolFilter, search]);

  const passedCount = scenarios.filter((s) => s.status === 'Passed').length;
  const totalAssertions = scenarios.reduce((sum, s) => sum + s.assertionCount, 0);
  const avgDuration = Math.round(
    scenarios.reduce((sum, s) => sum + s.durationMs, 0) / scenarios.length
  );

  const handleRunAll = async () => {
    if (isRunningAll) return;
    setIsRunningAll(true);

    onUpdateScenarios((prev) =>
      prev.map((s) => ({
        ...s,
        status: 'Queued',
      }))
    );

    const batchSize = 13;
    for (let offset = 0; offset < scenarios.length; offset += batchSize) {
      const batchIds = new Set(scenarios.slice(offset, offset + batchSize).map((s) => s.id));
      onUpdateScenarios((prev) =>
        prev.map((s) => (batchIds.has(s.id) ? { ...s, status: 'Running' } : s))
      );
      await new Promise((r) => setTimeout(r, 140));
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
      onUpdateScenarios((prev) =>
        prev.map((s) =>
          batchIds.has(s.id)
            ? {
                ...s,
                status: 'Passed',
                lastRunAt: nowStr,
              }
            : s
        )
      );
    }

    setIsRunningAll(false);
  };

  const handleRunSingle = async (id: string) => {
    onUpdateScenarios((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'Running' } : s))
    );
    await new Promise((r) => setTimeout(r, 220));
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    onUpdateScenarios((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: 'Passed',
              lastRunAt: nowStr,
            }
          : s
      )
    );
  };

  const suites: ('All' | ScenarioSuite)[] = [
    'All',
    'WhatsApp LLM',
    'n8n Flows',
    'Zapier Zaps',
    'Apps Script',
    'Webhooks & JSON',
    'Vercel REST API',
  ];

  return (
    <div className="space-y-6">
      {/* Top Validation Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-medium text-slate-500">E2E Scenarios Validated</span>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {passedCount} / {scenarios.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">Full automation regression matrix</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-medium text-slate-500">Verified Assertions</span>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totalAssertions}
          </div>
          <p className="mt-1 text-xs text-slate-500">JSON schema, HMAC &amp; REST checks</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-medium text-slate-500">Mean Scenario Duration</span>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {avgDuration} ms
          </div>
          <p className="mt-1 text-xs text-slate-500">Across Vercel Production &amp; Preview</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500">Tooling &amp; Deployment</span>
            <div className="mt-2 text-sm font-semibold text-slate-900">
              Cursor · Claude Code · ChatGPT
            </div>
          </div>
          <button
            type="button"
            disabled={isRunningAll}
            onClick={handleRunAll}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
          >
            {isRunningAll ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Validating 65 Scenarios...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Run All 65 Scenarios
              </>
            )}
          </button>
        </div>
      </section>

      {/* Filter Bar & Matrix Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
              {suites.map((suite) => (
                <button
                  key={suite}
                  type="button"
                  onClick={() => setSuiteFilter(suite)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    suiteFilter === suite
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {suite === 'All' ? `All (${scenarios.length})` : suite}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by development assistant"
                value={toolFilter}
                onChange={(e) =>
                  setToolFilter(
                    e.target.value as 'All' | 'Cursor' | 'Claude Code' | 'ChatGPT'
                  )
                }
                className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700"
              >
                <option value="All">All Authoring Tools</option>
                <option value="Cursor">Cursor</option>
                <option value="Claude Code">Claude Code</option>
                <option value="ChatGPT">ChatGPT</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 65 E2E scenarios..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-700 w-56"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">Scenario</th>
                <th className="py-2.5 px-4">Suite &amp; Contract</th>
                <th className="py-2.5 px-4">Assisted By</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4 text-right">Assertions</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 px-6 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-slate-500 tabular-nums shrink-0">
                        {item.code}
                      </span>
                      <span className="font-medium text-slate-900">{item.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-800 font-medium">{item.suite}</div>
                    <div className="text-[11px] text-slate-500">{item.expectedContract}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{item.assistedBy}</td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{item.environment}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-800 tabular-nums">
                    {item.assertionCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                    {item.durationMs} ms
                  </td>
                  <td className="py-3 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                        {item.status === 'Running' ? (
                          <Loader2 className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                        ) : item.status === 'Queued' ? (
                          <span className="w-3.5 h-3.5 inline-block text-slate-400 font-mono">
                            ...
                          </span>
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        {item.status}
                      </span>
                      <button
                        type="button"
                        disabled={item.status === 'Running' || isRunningAll}
                        onClick={() => handleRunSingle(item.id)}
                        className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-sm"
                      >
                        Re-run
                      </button>
                    </div>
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
