import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import type { WebhookDeliveryReceipt, WebhookIntegration } from '../types/connectai';

interface WebhooksViewProps {
  webhooks: WebhookIntegration[];
  selectedEventName: string;
  onSelectWebhookId: (id: string) => void;
  onDeliveryRecorded: (webhookId: string, receipt: WebhookDeliveryReceipt) => void;
  recentReceipts: WebhookDeliveryReceipt[];
}

export function WebhooksView({
  webhooks,
  selectedEventName,
  onDeliveryRecorded,
  recentReceipts,
}: WebhooksViewProps) {
  const [selectedId, setSelectedId] = useState<string>(webhooks[0].id);
  const [directionFilter, setDirectionFilter] = useState<'All' | 'Inbound' | 'Outbound'>('All');
  const [payloadText, setPayloadText] = useState<string>(
    JSON.stringify(webhooks[0].samplePayload, null, 2)
  );
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [latestReceipt, setLatestReceipt] = useState<WebhookDeliveryReceipt | null>(null);

  useEffect(() => {
    if (!selectedEventName) return;
    const match = webhooks.find((w) => w.eventName === selectedEventName);
    if (match) {
      setSelectedId(match.id);
      setPayloadText(JSON.stringify(match.samplePayload, null, 2));
      setDispatchError(null);
    }
  }, [selectedEventName, webhooks]);

  const filtered = useMemo(() => {
    return webhooks.filter((w) =>
      directionFilter === 'All' ? true : w.direction === directionFilter
    );
  }, [webhooks, directionFilter]);

  const selectedWebhook = useMemo(
    () => webhooks.find((w) => w.id === selectedId) || webhooks[0],
    [webhooks, selectedId]
  );

  const handleSelect = (hook: WebhookIntegration) => {
    setSelectedId(hook.id);
    setPayloadText(JSON.stringify(hook.samplePayload, null, 2));
    setDispatchError(null);
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchError(null);

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(payloadText);
    } catch {
      setDispatchError('Payload is not valid JSON. Fix syntax before dispatching.');
      return;
    }

    setIsDispatching(true);
    try {
      const res = await fetch('/api/webhooks/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookId: selectedWebhook.id,
          eventName: selectedWebhook.eventName,
          targetUrl: selectedWebhook.endpointUrl,
          payload: parsedPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDispatchError(data.error || 'Webhook dispatch failed.');
        return;
      }
      const receipt = data as WebhookDeliveryReceipt;
      setLatestReceipt(receipt);
      onDeliveryRecorded(selectedWebhook.id, receipt);
    } catch (err: unknown) {
      setDispatchError(err instanceof Error ? err.message : 'Network error dispatching webhook.');
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 12 Webhook Integrations List */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Configured Webhook Integrations ({webhooks.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Event-driven JSON channels with HMAC verification and schema versioning
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(['All', 'Inbound', 'Outbound'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirectionFilter(dir)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    directionFilter === dir
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((hook) => {
              const isSelected = hook.id === selectedWebhook.id;
              return (
                <div
                  key={hook.id}
                  onClick={() => handleSelect(hook)}
                  className={`px-5 py-3.5 cursor-pointer transition-colors flex items-center justify-between gap-4 ${
                    isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{hook.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hook.direction}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{hook.schemaVersion}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hook.authMethod}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                      {hook.name}
                    </h3>
                    <div className="text-xs font-mono text-emerald-700 mt-0.5 truncate">
                      {hook.eventName}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-mono font-medium text-slate-900">
                      {hook.deliveries24h.toLocaleString()} / 24h
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {hook.avgLatencyMs} ms avg
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Interactive Webhook Payload Tester & JSON Normalizer */}
        <div className="xl:col-span-6 space-y-6">
          <form
            onSubmit={handleDispatch}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-mono text-slate-500">
                {selectedWebhook.id} · {selectedWebhook.direction} · {selectedWebhook.authMethod}
              </div>
              <h2 className="text-base font-semibold text-slate-900 mt-1">
                {selectedWebhook.name}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{selectedWebhook.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">Source -&gt; Destination</span>
                <span className="font-medium text-slate-900 mt-0.5 block">
                  {selectedWebhook.sourceSystem} -&gt; {selectedWebhook.destinationSystem}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-slate-500 block">Target Endpoint</span>
                <span className="font-mono text-slate-900 mt-0.5 block truncate">
                  {selectedWebhook.endpointUrl}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="webhook-json" className="text-xs font-semibold text-slate-800">
                  Editable Event JSON Payload
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPayloadText(JSON.stringify(selectedWebhook.samplePayload, null, 2))
                  }
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Reset Sample
                </button>
              </div>
              <textarea
                id="webhook-json"
                rows={8}
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                className="w-full p-3.5 text-xs font-mono bg-slate-900 text-slate-100 border border-slate-800 rounded-md focus:outline-none focus:border-emerald-600"
              />
            </div>

            {dispatchError && (
              <div
                role="alert"
                className="p-3 rounded-md border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{dispatchError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500 font-mono">
                Event: {selectedWebhook.eventName}
              </span>
              <button
                type="submit"
                disabled={isDispatching}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0"
              >
                {isDispatching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Signing &amp; Dispatching...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Dispatch Signed Event
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Latest Signed Receipt */}
          {latestReceipt && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  HTTP {latestReceipt.httpStatus} Delivered · {latestReceipt.deliveryId}
                </span>
                <span className="text-xs font-mono text-slate-600 tabular-nums">
                  {latestReceipt.payloadBytes} bytes · {latestReceipt.latencyMs} ms
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 break-all bg-slate-50 border border-slate-200 rounded-md p-2.5">
                X-ConnectAI-Signature: {latestReceipt.signature}
              </div>
              <pre className="bg-slate-900 text-slate-100 rounded-md p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {JSON.stringify(latestReceipt.normalizedPayload, null, 2)}
              </pre>
            </div>
          )}

          {/* Session Delivery Log */}
          {recentReceipts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Session Webhook Delivery Log ({recentReceipts.length})
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {recentReceipts.slice(0, 5).map((rec) => (
                  <div
                    key={rec.deliveryId}
                    className="px-5 py-2.5 flex items-center justify-between gap-4 tabular-nums"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-medium text-slate-900">{rec.deliveryId}</span>
                      <span className="text-slate-400 mx-2">·</span>
                      <span className="font-mono text-slate-600">{rec.eventName}</span>
                    </div>
                    <span className="font-mono text-emerald-700 shrink-0">
                      {rec.httpStatus} OK · {rec.latencyMs} ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
