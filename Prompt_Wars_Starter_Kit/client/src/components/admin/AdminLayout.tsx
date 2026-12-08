import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  FileWarning,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import type { AdminOverviewData } from '../../types/emergency';

export interface AdminOutletContext {
  overview: AdminOverviewData;
  refresh: () => Promise<void>;
  adminUser: string;
}

export function useAdminContext() {
  return useOutletContext<AdminOutletContext>();
}

export function AdminLayout() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const meRes = await fetch('/api/auth/me', { credentials: 'include' });
        if (meRes.status === 401) {
          navigate('/admin/login', { replace: true });
          return;
        }
        const meData = await meRes.json();
        setAdminUser(meData.admin?.username || 'admin');

        const ovRes = await fetch('/api/admin/overview', { credentials: 'include' });
        if (ovRes.status === 401) {
          navigate('/admin/login', { replace: true });
          return;
        }
        if (!ovRes.ok) throw new Error('Failed to load command centre overview.');
        const ovData: AdminOverviewData = await ovRes.json();
        setOverview(ovData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load operations data.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    navigate('/admin/login', { replace: true });
  };

  if (loading || !overview || !adminUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center gap-3 text-slate-700">
        <Loader2 className="w-5 h-5 animate-spin text-[#0B1628]" />
        <span className="font-semibold text-sm">Verifying Government Admin Session…</span>
      </div>
    );
  }

  const openReports = overview.reports.filter((r) => r.status !== 'resolved').length;
  const pendingApprovals = overview.coordinationPlans.filter((p) => p.approval_status === 'pending_approval').length;

  const navItems = [
    { to: '/admin', label: 'Command Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/reports', label: 'Emergency Reports', icon: FileWarning, badge: openReports },
    { to: '/admin/map', label: 'Affected Areas Map', icon: MapPin },
    { to: '/admin/agents', label: 'AI Agent Control', icon: Bot, badge: pendingApprovals },
    { to: '/admin/inventory', label: 'Inventory & Suppliers', icon: Package },
    { to: '/admin/dispatch', label: 'Vehicles & Dispatch', icon: Truck },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1628] text-white">
      <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
        <BrandLogo size="sm" subtitle="Gov Command Centre" subtitleClassName="text-amber-400" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin sections">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Authenticated Official</span>
          </div>
          <div className="mt-1 text-sm font-mono font-bold text-white truncate">{adminUser}</div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Operations Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-[#0B1628]">
                Emergency Operations Command Centre
              </h1>
              <p className="text-xs text-slate-500">
                Real-time citizen report intake • Human-approved autonomous relief coordination
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadData(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing…' : 'Sync Data'}</span>
          </button>
        </header>

        <div className="p-4 sm:p-6 space-y-5 flex-1">
          {overview.simulatedNotice && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{overview.simulatedNotice}</span>
            </div>
          )}

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
              {error}
            </div>
          )}

          <Outlet
            context={{
              overview,
              refresh: () => loadData(true),
              adminUser,
            }}
          />
        </div>
      </div>
    </div>
  );
}
