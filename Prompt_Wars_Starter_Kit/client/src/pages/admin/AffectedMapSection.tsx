import { useMemo, useState } from 'react';
import { AlertTriangle, MapPin, Truck, Users, Warehouse } from 'lucide-react';
import { useAdminContext } from '../../components/admin/AdminLayout';
import type { AdminReportRecord, SeverityLevel } from '../../types/emergency';

const KNOWN_AREA_COORDS: Record<string, { x: number; y: number; label: string }> = {
  vijayawada: { x: 68, y: 62, label: 'Vijayawada Sector' },
  విజయవాడ: { x: 68, y: 62, label: 'Vijayawada Sector' },
  hyderabad: { x: 34, y: 42, label: 'Hyderabad Metro' },
  secunderabad: { x: 40, y: 36, label: 'Secunderabad Zone' },
  ramnagar: { x: 54, y: 52, label: 'Ramnagar / River Belt' },
  रामनगर: { x: 54, y: 52, label: 'Ramnagar / River Belt' },
  రాంనగర్: { x: 54, y: 52, label: 'Ramnagar / River Belt' },
  'gandhi nagar': { x: 28, y: 66, label: 'Gandhi Nagar' },
  'गाँधी नगर': { x: 28, y: 66, label: 'Gandhi Nagar' },
};

function computeApproximatePosition(areaName: string): { x: number; y: number; isFallback: boolean } {
  const lower = areaName.toLowerCase().trim();
  for (const [key, coords] of Object.entries(KNOWN_AREA_COORDS)) {
    if (lower.includes(key)) {
      return { x: coords.x, y: coords.y, isFallback: false };
    }
  }
  // Deterministic non-overlapping sector placement for newly reported areas
  let hash = 0;
  for (let i = 0; i < areaName.length; i += 1) {
    hash = (hash * 31 + areaName.charCodeAt(i)) % 10000;
  }
  return {
    x: 18 + (hash % 64),
    y: 20 + ((Math.floor(hash / 73)) % 60),
    isFallback: true,
  };
}

const PIN_STYLE: Record<SeverityLevel, string> = {
  critical: 'fill-red-600 stroke-red-200',
  high: 'fill-amber-500 stroke-amber-100',
  moderate: 'fill-sky-500 stroke-sky-100',
  unknown: 'fill-slate-400 stroke-slate-100',
};

export function AffectedMapSection() {
  const { overview } = useAdminContext();
  const [selectedReport, setSelectedReport] = useState<AdminReportRecord | null>(
    overview.reports[0] || null
  );

  const plottedReports = useMemo(() => {
    return overview.reports.map((rep) => ({
      report: rep,
      pos: computeApproximatePosition(rep.area_name),
    }));
  }, [overview.reports]);

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-xs sm:text-sm flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <span>
          <strong>Simulated Tactical Area Map:</strong> Plotted sector coordinates, depot locations, and vehicle markers are approximate operational visualizations — not live GPS or satellite telemetry.
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Interactive Sector SVG Map */}
        <div className="xl:col-span-2 bg-[#0B1628] rounded-2xl border border-slate-800 p-4 sm:p-5 text-white shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm sm:text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400" />
              <span>Affected Regions & Simulated Logistics Grid</span>
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Critical
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Moderate
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> Simulated Depot
              </span>
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden bg-[#071120] border border-slate-800">
            <svg viewBox="0 0 100 72" className="w-full h-[360px] sm:h-[420px] select-none">
              {/* Tactical Sector Grid */}
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1e293b" strokeWidth="0.25" />
                </pattern>
              </defs>
              <rect width="100" height="72" fill="url(#grid)" />

              {/* Simulated River / Corridor Polyline */}
              <path
                d="M 8 54 Q 35 45, 58 55 T 94 64"
                fill="none"
                stroke="#0ea5e9"
                strokeOpacity="0.3"
                strokeWidth="1.6"
              />
              <path
                d="M 22 12 L 42 38 L 68 62"
                fill="none"
                stroke="#64748b"
                strokeDasharray="1.2 1.2"
                strokeWidth="0.5"
              />

              {/* Simulated Supply Depots */}
              <g transform="translate(32, 39)">
                <rect x="-1.8" y="-1.8" width="3.6" height="3.6" rx="0.6" className="fill-emerald-400" />
                <text x="3" y="1" fontSize="2.3" fill="#a7f3d0" fontWeight="600">
                  Central Depot A (Sim)
                </text>
              </g>
              <g transform="translate(46, 26)">
                <rect x="-1.8" y="-1.8" width="3.6" height="3.6" rx="0.6" className="fill-emerald-400" />
                <text x="3" y="1" fontSize="2.3" fill="#a7f3d0" fontWeight="600">
                  Medical Hub North (Sim)
                </text>
              </g>

              {/* Affected Area Incident Pins */}
              {plottedReports.map(({ report, pos }) => {
                const isSelected = selectedReport?.id === report.id;
                const radius = report.affected_population
                  ? Math.min(6.5, Math.max(2.6, Math.sqrt(report.affected_population) * 0.35))
                  : 2.8;

                return (
                  <g
                    key={report.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedReport(report)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={radius + 1.8}
                      className={report.severity === 'critical' ? 'fill-red-500/25' : 'fill-amber-400/15'}
                    />
                    <circle
                      r={isSelected ? 2.6 : 2.1}
                      strokeWidth={isSelected ? 0.9 : 0.5}
                      className={PIN_STYLE[report.severity]}
                    />
                    <text x="3.2" y="0.9" fontSize="2.4" fill="#f8fafc" fontWeight="700">
                      {report.area_name.slice(0, 20)}
                    </text>
                  </g>
                );
              })}
            </svg>

            {plottedReports.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-slate-300 text-sm">
                No emergency reports plotted yet. Submit a report on / to visualize its area here.
              </div>
            )}
          </div>
        </div>

        {/* Selected Area Inspector & Vehicle Proximity */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-[#0B1628]">Area Incident Inspector</h3>
            {selectedReport ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-slate-600">{selectedReport.reference_code}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase bg-red-100 text-red-800">
                    {selectedReport.severity}
                  </span>
                </div>
                <div className="text-base font-bold text-[#0B1628]">{selectedReport.area_name}</div>
                <div className="text-xs text-slate-600">
                  <strong>Type:</strong> {selectedReport.emergency_type}
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-600" />
                  <span>
                    Affected Population:{' '}
                    <strong>{selectedReport.affected_population ?? 'Unknown'}</strong>
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div><strong>Water:</strong> {selectedReport.water_requirements}</div>
                  <div><strong>Food:</strong> {selectedReport.food_supplies}</div>
                  <div><strong>Medical:</strong> {selectedReport.medical_requirements}</div>
                  <div><strong>Urgent:</strong> {selectedReport.urgent_medical_concerns}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Click an area marker on the map to inspect reported needs.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
            <h3 className="font-bold text-sm text-[#0B1628] flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-600" />
              <span>Simulated Fleet Positions</span>
            </h3>
            {overview.vehicles.map((v) => (
              <div key={v.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between items-center">
                <div>
                  <div className="font-mono font-bold text-slate-900">{v.callsign}</div>
                  <div className="text-slate-500">{v.current_location}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full uppercase font-semibold bg-slate-200 text-slate-800">
                  {v.status}
                </span>
              </div>
            ))}
            <div className="pt-1 text-[11px] text-slate-400 flex items-center gap-1">
              <Warehouse className="w-3 h-3" />
              <span>Simulated starter depot coordinates</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
