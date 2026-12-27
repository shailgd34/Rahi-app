import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Laptop } from 'lucide-react';
import {
  Briefcase,
  CaretDown,
  CaretUp,
  CornersOut,
  DeviceMobile,
  Export,
  Play,
  ShieldCheck,
  Translate,
  User,
} from '@phosphor-icons/react';
import type { SupportedLanguage, ThemePreference } from '@/types/domain';
import { cn } from '@/utils/cn';

export const PREVIEW_SCREEN_OPTIONS = [
  { label: 'Splash Animation', route: '/splash?replay=1' },
  { label: 'Language Selection', route: '/language' },
  { label: 'Sign In / OTP', route: '/auth' },
  { label: 'Account Setup', route: '/setup' },
  { label: 'Customer Home', route: '/app' },
  { label: 'Food Discovery', route: '/app/food' },
  { label: 'Ride Discovery', route: '/app/ride' },
  { label: 'Stay Discovery', route: '/app/stay' },
  { label: 'Listing Detail (₹9 Unlock)', route: '/app/listings/lst-stay-1' },
  { label: 'Messages & Chat', route: '/app/messages' },
  { label: 'Payments & Receipts', route: '/app/payments' },
  { label: 'Notifications', route: '/app/notifications' },
  { label: 'Account', route: '/app/profile' },
  { label: 'Provider Dashboard', route: '/provider' },
  { label: 'Provider Verification', route: '/provider/verification' },
  { label: 'Add Service Categories', route: '/provider/services/new' },
  { label: 'Food Wizard (7 Steps)', route: '/provider/services/new/food' },
  { label: 'Ride Wizard (8 Steps)', route: '/provider/services/new/ride' },
  { label: 'Stay Wizard (9 Steps)', route: '/provider/services/new/stay' },
  { label: 'My Services', route: '/provider/services' },
  { label: 'Provider Account', route: '/provider/account' },
] as const;

interface DevicePreviewToolbarProps {
  activeRole: 'customer' | 'provider';
  theme: ThemePreference;
  language: SupportedLanguage;
  currentRoute: string;
  showHardwareMockup: boolean;
  isCleanExportMode: boolean;
  onRestartApp: () => void;
  onSwitchRole: (role: 'customer' | 'provider') => void;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onSelectRoute: (route: string) => void;
  onToggleHardwareMockup: () => void;
  onToggleCleanExport: () => void;
  onFullscreen: () => void;
}

/**
 * Compact sticky bottom-right icon dock outside the iPhone 16 display.
 * Keeps the desktop presentation stage clean and uncluttered.
 */
export function DevicePreviewToolbar({
  activeRole,
  language,
  currentRoute,
  showHardwareMockup,
  isCleanExportMode,
  onRestartApp,
  onSwitchRole,
  onToggleLanguage,
  onSelectRoute,
  onToggleHardwareMockup,
  onToggleCleanExport,
  onFullscreen,
}: DevicePreviewToolbarProps) {
  const [expanded, setExpanded] = useState(false);

  const iconBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800';

  return (
    <aside
      aria-label="Device preview controls"
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2 print:hidden"
    >
      {expanded && (
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              iPhone 16 · 393×852
            </span>
            <select
              aria-label="Jump to screen"
              value={currentRoute}
              onChange={(e) => onSelectRoute(e.target.value)}
              className="h-8 max-w-[180px] rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {PREVIEW_SCREEN_OPTIONS.map((opt) => (
                <option key={opt.route} value={opt.route}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 border-t border-slate-200 pt-2 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onSwitchRole(activeRole === 'customer' ? 'provider' : 'customer')}
              title={activeRole === 'customer' ? 'Switch to Provider Mode' : 'Switch to Customer Mode'}
              aria-label="Switch Customer or Provider mode"
              className={cn(iconBtn, activeRole === 'provider' && 'bg-[#FEF3C7] text-[#92400E]')}
            >
              {activeRole === 'provider' ? (
                <Briefcase className="h-4.5 w-4.5" weight="fill" />
              ) : (
                <User className="h-4.5 w-4.5" weight="fill" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              title={`Language: ${language === 'hi' ? 'Hindi' : 'English'}`}
              aria-label="Toggle English or Hindi language"
              className={iconBtn}
            >
              <Translate className="h-4.5 w-4.5 text-[#06B6D4]" weight="bold" />
            </button>

            <button
              type="button"
              onClick={onToggleHardwareMockup}
              title="Toggle iPhone 16 hardware frame"
              aria-label="Toggle iPhone hardware mockup"
              className={cn(iconBtn, showHardwareMockup && 'bg-[#EFF6FF] text-[#1E3A8A]')}
            >
              <DeviceMobile className="h-4.5 w-4.5" weight="fill" />
            </button>

            <button
              type="button"
              onClick={onToggleCleanExport}
              title="Clean 393×852 Design Export"
              aria-label="Clean 393×852 Export"
              className={cn(iconBtn, isCleanExportMode && 'bg-[#ECFEFF] text-[#0E7490]')}
            >
              <Export className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={onFullscreen}
              title="Fullscreen"
              aria-label="Toggle fullscreen preview"
              className={iconBtn}
            >
              <CornersOut className="h-4.5 w-4.5" />
            </button>

            <Link
              to="/admin-laptop"
              title="Open Admin Portal (Laptop View)"
              aria-label="Open Admin Portal in Laptop Mockup"
              className={iconBtn}
            >
              <Laptop className="h-4.5 w-4.5" />
            </Link>

            <Link
              to="/admin-portal"
              title="Open Full Admin Portal"
              aria-label="Open Full Admin Portal"
              className={iconBtn}
            >
              <ShieldCheck className="h-4.5 w-4.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Primary Compact Sticky Icon Dock */}
      <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={onRestartApp}
          title="Replay Splash & Restart"
          aria-label="Replay Splash Animation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1E3A8A] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4 text-[#F59E0B]" weight="fill" />
        </button>

        <button
          type="button"
          onClick={onToggleCleanExport}
          title="Clean 393×852 Export"
          aria-label="Clean 393×852 Export"
          className={iconBtn}
        >
          <Export className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? 'Hide preview controls' : 'More preview controls'}
          aria-label={expanded ? 'Collapse preview controls' : 'Expand preview controls'}
          aria-expanded={expanded}
          className={iconBtn}
        >
          {expanded ? <CaretDown className="h-4 w-4" /> : <CaretUp className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
}
