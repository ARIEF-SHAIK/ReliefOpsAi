import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicNavbar } from './components/PublicNavbar';
import { PublicReportPage } from './pages/PublicReportPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { OverviewSection } from './pages/admin/OverviewSection';
import { ReportsSection } from './pages/admin/ReportsSection';
import { AffectedMapSection } from './pages/admin/AffectedMapSection';
import { AgentsSection } from './pages/admin/AgentsSection';
import { InventorySuppliersSection } from './pages/admin/InventorySuppliersSection';
import { VehiclesDispatchSection } from './pages/admin/VehiclesDispatchSection';
import type { SupportedLanguage } from './types/emergency';

function PublicPortalShell({
  language,
  onLanguageChange,
}: {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicNavbar language={language} onLanguageChange={onLanguageChange} />
      <div className="flex-1">
        <PublicReportPage language={language} />
      </div>
    </div>
  );
}

export function App() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Emergency Reporting Portal (no admin controls visible) */}
        <Route
          path="/"
          element={<PublicPortalShell language={language} onLanguageChange={setLanguage} />}
        />

        {/* Dedicated Government Admin Login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected Government Operations Command Centre */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<OverviewSection />} />
          <Route path="reports" element={<ReportsSection />} />
          <Route path="map" element={<AffectedMapSection />} />
          <Route path="agents" element={<AgentsSection />} />
          <Route path="inventory" element={<InventorySuppliersSection />} />
          <Route path="dispatch" element={<VehiclesDispatchSection />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
