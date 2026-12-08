import { useMemo, useState } from 'react';
import { Bot, Languages, Loader2, Search, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminContext } from '../../components/admin/AdminLayout';
import type { ReportStatus, SeverityLevel } from '../../types/emergency';

const SEVERITY_BADGE: Record<SeverityLevel, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-amber-100 text-amber-800 border-amber-200',
  moderate: 'bg-sky-100 text-sky-800 border-sky-200',
  unknown: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function ReportsSection() {
  const { overview, refresh } = useAdminContext();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [langFilter, setLangFilter] = useState<'all' | 'en' | 'hi' | 'te'>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [coordinatingId, setCoordinatingId] = useState<number | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return overview.reports.filter((r) => {
      if (severityFilter !== 'all' && r.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!q) return true;
      return (
        r.reference_code.toLowerCase().includes(q) ||
        r.area_name.toLowerCase().includes(q) ||
        r.emergency_type.toLowerCase().includes(q) ||
        r.original_transcript.toLowerCase().includes(q)
      );
    });
  }, [overview.reports, query, severityFilter, statusFilter, langFilter]);

  const handleStatusChange = async (reportId: number, status: ReportStatus) => {
    setUpdatingId(reportId);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update status.');
      await refresh();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRunCoordination = async (reportId: number) => {
    setCoordinatingId(reportId);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/admin/coordinate/${reportId}`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Coordination workflow failed.');
      await refresh();
      navigate('/admin/agents');
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Coordination error.');
    } finally {
      setCoordinatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search area, reference code, emergency type, or transcript…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-600 focus:outline-none"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | SeverityLevel)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="moderate">Moderate</option>
          <option value="unknown">Unknown</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="triaged">Triaged</option>
          <option value="dispatched">Dispatched</option>
          <option value="resolved">Resolved</option>
        </select>

        <select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as 'all' | 'en' | 'hi' | 'te')}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="hi">Hindi (हिन्दी)</option>
          <option value="te">Telugu (తెలుగు)</option>
        </select>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">{actionMsg}</div>
      )}

      {/* Incident Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No matching emergency reports found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rep) => (
            <article key={rep.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#0B1628]">{rep.reference_code}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                      SEVERITY_BADGE[rep.severity]
                    }`}
                  >
                    {rep.severity}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 uppercase">
                    <Languages className="w-3 h-3" />
                    {rep.language}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                    <Sparkles className="w-3 h-3" />
                    {rep.extraction_mode}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={updatingId === rep.id}
                    value={rep.status}
                    onChange={(e) => void handleStatusChange(rep.id, e.target.value as ReportStatus)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold uppercase bg-slate-50"
                  >
                    <option value="new">New</option>
                    <option value="triaged">Triaged</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="resolved">Resolved</option>
                  </select>

                  <button
                    type="button"
                    disabled={coordinatingId === rep.id}
                    onClick={() => void handleRunCoordination(rep.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1628] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {coordinatingId === rep.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Bot className="w-3.5 h-3.5 text-sky-400" />
                    )}
                    <span>Run AI Coordination</span>
                  </button>
                </div>
              </div>

              {/* Extracted Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs sm:text-sm">
                <InfoCell label="Emergency Type" value={rep.emergency_type} />
                <InfoCell label="Affected Area" value={rep.area_name} />
                <InfoCell
                  label="Affected Population"
                  value={rep.affected_population !== null ? String(rep.affected_population) : 'Unknown'}
                />
                <InfoCell label="Reported At" value={new Date(rep.created_at).toLocaleString()} />
                <InfoCell label="Drinking Water" value={rep.water_requirements} />
                <InfoCell label="Food Supplies" value={rep.food_supplies} />
                <InfoCell label="Medical Supplies" value={rep.medical_requirements} />
                <InfoCell label="Urgent Injuries / Risk" value={rep.urgent_medical_concerns} />
              </div>

              {/* Preserved Original Transcript & English Translation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300 mb-1">
                    Original Language Transcript ({rep.language.toUpperCase()})
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{rep.original_transcript}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Admin English Translation / Summary
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {rep.english_translation || rep.original_transcript}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  const isUnknown = value.trim().toLowerCase() === 'unknown';
  return (
    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-0.5 font-semibold ${isUnknown ? 'text-slate-400 italic' : 'text-slate-900'}`}>{value}</div>
    </div>
  );
}
