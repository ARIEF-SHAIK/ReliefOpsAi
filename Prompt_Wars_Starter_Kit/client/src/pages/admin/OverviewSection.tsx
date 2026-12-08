import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  Bot,
  Languages,
  Truck,
  Users,
} from 'lucide-react';
import { useAdminContext } from '../../components/admin/AdminLayout';
import type { SeverityLevel } from '../../types/emergency';

const SEVERITY_COLORS: Record<SeverityLevel, { bar: string; badge: string }> = {
  critical: { bar: 'bg-red-600', badge: 'bg-red-100 text-red-800 border-red-200' },
  high: { bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  moderate: { bar: 'bg-sky-500', badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  unknown: { bar: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export function OverviewSection() {
  const { overview } = useAdminContext();
  const { reports, coordinationPlans, deliveries, vehicles } = overview;

  const activeReports = reports.filter((r) => r.status !== 'resolved');
  const criticalCount = activeReports.filter((r) => r.severity === 'critical' || r.severity === 'high').length;
  const totalAffected = activeReports.reduce((sum, r) => sum + (r.affected_population || 0), 0);
  const pendingPlans = coordinationPlans.filter((p) => p.approval_status === 'pending_approval');
  const activeDeliveries = deliveries.filter((d) => d.status === 'dispatched' || d.status === 'in_transit');
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;

  const severityCounts: Record<SeverityLevel, number> = {
    critical: reports.filter((r) => r.severity === 'critical').length,
    high: reports.filter((r) => r.severity === 'high').length,
    moderate: reports.filter((r) => r.severity === 'moderate').length,
    unknown: reports.filter((r) => r.severity === 'unknown').length,
  };
  const maxSeverity = Math.max(1, ...Object.values(severityCounts));

  const langCounts = {
    en: reports.filter((r) => r.language === 'en').length,
    hi: reports.filter((r) => r.language === 'hi').length,
    te: reports.filter((r) => r.language === 'te').length,
  };

  const typeCounts = reports.reduce<Record<string, number>>((acc, r) => {
    const key = r.emergency_type || 'Unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Active Emergencies"
          value={String(activeReports.length)}
          sub={`${criticalCount} critical / high priority`}
          icon={AlertOctagon}
          accent="red"
        />
        <MetricCard
          title="Reported Population"
          value={totalAffected.toLocaleString()}
          sub="Across active incident reports"
          icon={Users}
          accent="sky"
        />
        <MetricCard
          title="Pending AI Approvals"
          value={String(pendingPlans.length)}
          sub={`${coordinationPlans.length} total coordination plans`}
          icon={Bot}
          accent="amber"
        />
        <MetricCard
          title="Fleet & Active Convoys"
          value={`${availableVehicles}/${vehicles.length}`}
          sub={`${activeDeliveries.length} active relief deliveries`}
          icon={Truck}
          accent="emerald"
        />
      </div>

      {/* Charts & Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Severity Chart */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#0B1628] flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-600" />
              <span>Incident Severity Distribution</span>
            </h2>
            <span className="text-xs text-slate-500">{reports.length} total</span>
          </div>

          <div className="space-y-3">
            {(['critical', 'high', 'moderate', 'unknown'] as SeverityLevel[]).map((sev) => {
              const count = severityCounts[sev];
              const pct = Math.round((count / maxSeverity) * 100);
              return (
                <div key={sev} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="capitalize text-slate-700">{sev}</span>
                    <span className="font-mono text-slate-900">{count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${SEVERITY_COLORS[sev].bar}`}
                      style={{ width: `${count === 0 ? 0 : Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Emergency Types Breakdown */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-[#0B1628]">Emergency Categories</h2>
          {Object.keys(typeCounts).length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No emergency reports submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(typeCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([type, count]) => (
                  <div
                    key={type}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-sm"
                  >
                    <span className="font-medium text-slate-800">{type}</span>
                    <span className="font-mono font-bold text-[#0B1628]">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </section>

        {/* Multilingual Voice/Text Intake */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-[#0B1628] flex items-center gap-2">
            <Languages className="w-4 h-4 text-sky-600" />
            <span>Multilingual Intake Channels</span>
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            <LangStat label="English" code="EN" count={langCounts.en} />
            <LangStat label="हिन्दी" code="HI" count={langCounts.hi} />
            <LangStat label="తెలుగు" code="TE" count={langCounts.te} />
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Original transcripts preserved verbatim</span>
            <Link to="/admin/reports" className="text-sky-700 font-semibold hover:underline inline-flex items-center gap-1">
              Inspect <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </section>
      </div>

      {/* Latest Incoming Reports & Pending Approvals */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#0B1628]">Latest Citizen Reports</h2>
            <Link to="/admin/reports" className="text-xs font-semibold text-sky-700 hover:underline">
              View All Reports →
            </Link>
          </div>
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Awaiting incoming public emergency reports from the voice-first portal.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.slice(0, 5).map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#0B1628]">{r.reference_code}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                          SEVERITY_COLORS[r.severity].badge
                        }`}
                      >
                        {r.severity}
                      </span>
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {r.language}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {r.emergency_type} — {r.area_name}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-slate-700">
                      {r.affected_population !== null ? `${r.affected_population} affected` : 'Pop. unknown'}
                    </div>
                    <div className="text-[11px] text-slate-400 uppercase">{r.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#0B1628]">Pending Dispatch Approvals</h2>
            <Link to="/admin/dispatch" className="text-xs font-semibold text-sky-700 hover:underline">
              Open Approval Queue →
            </Link>
          </div>
          {pendingPlans.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No AI coordination plans currently awaiting admin approval.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingPlans.slice(0, 4).map((plan) => (
                <div key={plan.id} className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-amber-950">
                      {plan.report_reference || `Report #${plan.report_id}`} • {plan.vehicle_callsign || 'Vehicle TBD'}
                    </span>
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                      Pending Approval
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-2">{plan.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  sub: string;
  icon: typeof Activity;
  accent: 'red' | 'sky' | 'amber' | 'emerald';
}) {
  const styles = {
    red: 'bg-red-50 text-red-600 border-red-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  }[accent];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between gap-3">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</div>
        <div className="mt-1.5 text-3xl font-extrabold text-[#0B1628] tracking-tight">{value}</div>
        <div className="mt-1 text-xs text-slate-500">{sub}</div>
      </div>
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${styles}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

function LangStat({ label, code, count }: { label: string; code: string; count: number }) {
  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
      <div className="text-[11px] font-bold uppercase text-sky-700">{code}</div>
      <div className="text-xl font-extrabold text-[#0B1628] mt-0.5">{count}</div>
      <div className="text-xs text-slate-600">{label}</div>
    </div>
  );
}
