import { useState } from 'react';
import { Bot, Check, Loader2, Play, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAdminContext } from '../../components/admin/AdminLayout';

export function AgentsSection() {
  const { overview, refresh } = useAdminContext();
  const [selectedReportId, setSelectedReportId] = useState<number>(overview.reports[0]?.id || 0);
  const [running, setRunning] = useState(false);
  const [decidingId, setDecidingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRunWorkflow = async () => {
    if (!selectedReportId) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/coordinate/${selectedReportId}`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run multi-agent workflow.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Coordination workflow failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleDecision = async (planId: number, decision: 'approved' | 'rejected') => {
    setDecidingId(planId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/plans/${planId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Decision failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed.');
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Trigger Multi-Agent Workflow Panel */}
      <section className="bg-[#0B1628] text-white rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Bot className="w-4 h-4" />
              <span>Multi-Agent AI Control Centre</span>
            </div>
            <h2 className="text-xl font-bold mt-1">Autonomous Relief Coordination Pipeline</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Coordinates Situation, Inventory, Supplier, Route, Dispatch, and Orchestrator agents. AI proposals never dispatch real resources without Admin approval.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <select
            value={selectedReportId}
            onChange={(e) => setSelectedReportId(Number(e.target.value))}
            disabled={overview.reports.length === 0}
            className="flex-1 rounded-xl bg-slate-900 border border-slate-700 text-white px-3.5 py-2.5 text-sm"
          >
            {overview.reports.length === 0 ? (
              <option value={0}>No emergency reports available yet</option>
            ) : (
              overview.reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.reference_code} — {r.emergency_type} in {r.area_name} ({r.severity})
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            disabled={!selectedReportId || running}
            onClick={() => void handleRunWorkflow()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 text-slate-950 font-bold text-sm cursor-pointer"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{running ? 'Coordinating Agents…' : 'Run Coordination Agents'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          {error}
        </div>
      )}

      {/* Coordination Plans List */}
      {overview.coordinationPlans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No coordination runs recorded yet. Submit a report on / or trigger a run above.
        </div>
      ) : (
        <div className="space-y-4">
          {overview.coordinationPlans.map((plan) => {
            const isPending = plan.approval_status === 'pending_approval';
            return (
              <article key={plan.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0B1628]">
                      Plan #{plan.id} • {plan.report_reference || `Report #${plan.report_id}`}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                      <Sparkles className="w-3 h-3" />
                      {plan.mode === 'live_gemini' ? 'Live Gemini Orchestrator' : 'Simulated Multi-Agent Orchestrator'}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      plan.approval_status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : plan.approval_status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {plan.approval_status === 'approved' && <ShieldCheck className="w-3.5 h-3.5" />}
                    {isPending ? 'AI Recommendation — Pending Approval' : `Confirmed: ${plan.approval_status}`}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-800">{plan.summary}</p>

                {/* 6-Agent Trace Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {plan.agent_trace.map((step) => (
                    <div key={step.agent} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0B1628]">{step.agent}</span>
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          {step.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{step.finding}</p>
                    </div>
                  ))}
                </div>

                {/* Recommended Items & Action */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="text-slate-600">
                    <strong>Proposed Vehicle:</strong> {plan.vehicle_callsign || 'TBD'}{' '}
                    <span className="mx-2 text-slate-300">|</span>
                    <strong>Proposed Supplier:</strong> {plan.supplier_name || 'None'}
                  </div>

                  {isPending ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={decidingId === plan.id}
                        onClick={() => void handleDecision(plan.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={decidingId === plan.id}
                        onClick={() => void handleDecision(plan.id, 'approved')}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve & Dispatch
                      </button>
                    </div>
                  ) : (
                    <span className="text-slate-500">
                      Reviewed by <strong>{plan.reviewed_by}</strong>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
