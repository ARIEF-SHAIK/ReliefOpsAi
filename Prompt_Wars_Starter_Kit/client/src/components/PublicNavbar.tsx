import { Radio, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import type { SupportedLanguage } from '../types/emergency';

interface PublicNavbarProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
}

const LANG_OPTIONS: { code: SupportedLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];

export function PublicNavbar({ language, onLanguageChange }: PublicNavbarProps) {
  return (
    <header className="bg-[#0B1628] text-white border-b border-slate-800/90 sticky top-0 z-30 shadow-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="group">
            <BrandLogo size="md" subtitle="Emergency Response Platform" />
          </Link>
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <Radio className="w-3 h-3" />
            Voice-First Ops
          </span>
        </div>

        {/* Public Language Controls Only — No Government Admin Controls */}
        <div
          className="inline-flex items-center bg-slate-900/90 border border-slate-700 rounded-xl p-1 shadow-inner"
          role="group"
          aria-label="Language selector"
        >
          <Globe className="w-4 h-4 text-sky-400 mx-2 hidden sm:block" />
          {LANG_OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onLanguageChange(opt.code)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
