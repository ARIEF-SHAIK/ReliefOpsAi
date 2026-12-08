import { useState, type FormEvent } from 'react';
import { Check, ClipboardList, Truck, X } from 'lucide-react';
import { useAdminContext } from '../../components/admin/AdminLayout';
import type { DeliveryRecord, VehicleRecord } from '../../types/emergency';

export function VehiclesDispatchSection() {
  const { overview, refresh } = useAdminContext();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [callsign, setCallsign] = useState('');
  const [vehicleType, setVehicleType] = useState('Rapid Relief Van');
  const [capacityUnits, setCapacityUnits] = useState(500);
  const [location, setLocation] = useState('Central Depot A');

  const pendingPlans = overview.coordinationPlans.filter((p) => p.approval_status === 'pending_approval');

  const handlePlanDecision = async (planId: number, decision: 'approved' | 'rejected') => {
    setBusyKey(`plan-${planId}`);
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
      setError(err instanceof Error ? err.message : 'Approval error.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeliveryStatus = async (id: number, status: DeliveryRecord['status']) => {
    setBusyKey(`dlv-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/deliveries/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Delivery update failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delivery error.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleVehicleStatus = async (id: number, status: VehicleRecord['status']) => {
    setBusyKey(`veh-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/vehicles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Vehicle status update failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vehicle update error.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/admin/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          callsign,
          vehicleType,
          capacityUnits: Number(capacityUnits),
          currentLocation: location,
          status: 'available',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register vehicle.');
      setCallsign('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add vehicle.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          {error}
        </div>
      )}

      {/* 1. Relief Dispatch Approval Queue */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-[#0B1628] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-600" />
            <span>Proposed Relief Dispatches Awaiting Approval ({pendingPlans.length})</span>
          </h2>
        </div>

        {pendingPlans.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No proposed relief dispatches currently pending approval.</p>
        ) : (
          <div className="space-y-3">
            {pendingPlans.map((plan) => (
              <div key={plan.id} className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#0B1628]">
                      {plan.report_reference || `Report #${plan.report_id}`} • {plan.report_area}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{plan.summary}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `plan-${plan.id}`}
                      onClick={() => void handlePlanDecision(plan.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `plan-${plan.id}`}
                      onClick={() => void handlePlanDecision(plan.id, 'approved')}
                      className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve & Dispatch
                    </button>
                  </div>
                </div>

                {plan.recommended_items.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    {plan.recommended_items.map((item, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-slate-800">
                        {item.itemName}: <strong>{item.recommendedQty} {item.unit}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Relief Delivery Tracking */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-base text-[#0B1628]">Relief Delivery Tracking ({overview.deliveries.length})</h2>

        {overview.deliveries.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            No approved relief deliveries yet. Approve a proposed plan above to create a tracked dispatch.
          </p>
        ) : (
          <div className="space-y-3">
            {overview.deliveries.map((dlv) => (
              <div
                key={dlv.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-bold text-[#0B1628]">{dlv.tracking_code}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                      {dlv.vehicle_callsign || 'Unassigned Vehicle'}
                    </span>
                    <span className="text-xs text-slate-500">Approved by {dlv.approved_by}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    Destination: {dlv.destination_area} ({dlv.report_reference})
                  </div>
                  <div className="text-xs text-slate-600">{dlv.cargo_summary}</div>
                </div>

                <select
                  disabled={busyKey === `dlv-${dlv.id}`}
                  value={dlv.status}
                  onChange={(e) => void handleDeliveryStatus(dlv.id, e.target.value as DeliveryRecord['status'])}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold uppercase"
                >
                  <option value="dispatched">Dispatched</option>
                  <option value="in_transit">In Transit</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Vehicle Fleet Management */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-base text-[#0B1628] flex items-center gap-2">
          <Truck className="w-5 h-5 text-sky-600" />
          <span>Vehicle Fleet Management</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {overview.vehicles.map((v) => (
            <div key={v.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-sm text-[#0B1628]">{v.callsign}</span>
                <select
                  disabled={busyKey === `veh-${v.id}`}
                  value={v.status}
                  onChange={(e) => void handleVehicleStatus(v.id, e.target.value as VehicleRecord['status'])}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold uppercase"
                >
                  <option value="available">Available</option>
                  <option value="assigned">Assigned</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
              <div className="text-xs font-semibold text-slate-700">{v.vehicle_type}</div>
              <div className="text-xs text-slate-500">
                {v.current_location} • Cap: {v.capacity_units} units
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={(e) => void handleAddVehicle(e)} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            required
            placeholder="Callsign (e.g. RO-TRK-04)"
            value={callsign}
            onChange={(e) => setCallsign(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="Vehicle Type"
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="number"
            min={10}
            required
            value={capacityUnits}
            onChange={(e) => setCapacityUnits(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="Base Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#0B1628] hover:bg-slate-800 text-white font-bold text-xs px-3 py-2 cursor-pointer"
          >
            + Add Vehicle
          </button>
        </form>
      </section>
    </div>
  );
}
