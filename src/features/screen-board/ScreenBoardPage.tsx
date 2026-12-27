import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CornersOut,
  DeviceMobile,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Moon,
  Sun,
} from '@phosphor-icons/react';
import { BOARD_JOURNEYS, type BoardRoleFilter } from './boardCatalog';
import { ScreenPreview } from './ScreenPreview';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { cn } from '@/utils/cn';

const ZOOM_STEPS = [0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1.0];

export function ScreenBoardPage() {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState<BoardRoleFilter>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Implemented'>('All');

  const [showMockups, setShowMockups] = useState(true);
  const [showStatusBars, setShowStatusBars] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showFlowArrows, setShowFlowArrows] = useState(true);
  const [boardTheme, setBoardTheme] = useState<'light' | 'dark'>('light');
  const [zoom, setZoom] = useState<number>(0.5);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const moduleOptions = useMemo(
    () => ['All', ...BOARD_JOURNEYS.map((j) => j.module)],
    [],
  );

  const filteredJourneys = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BOARD_JOURNEYS.filter((j) => moduleFilter === 'All' || j.module === moduleFilter)
      .map((journey) => ({
        ...journey,
        screens: journey.screens.filter((scr) => {
          if (roleFilter !== 'All' && scr.role !== roleFilter) return false;
          if (statusFilter !== 'All' && scr.status !== statusFilter) return false;
          if (!q) return true;
          return (
            scr.id.toLowerCase().includes(q) ||
            scr.name.toLowerCase().includes(q) ||
            scr.module.toLowerCase().includes(q) ||
            scr.route.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((j) => j.screens.length > 0);
  }, [search, moduleFilter, roleFilter, statusFilter]);

  const totalScreensCount = filteredJourneys.reduce((sum, j) => sum + j.screens.length, 0);

  const handleCopyRoute = (route: string) => {
    void navigator.clipboard?.writeText(route);
    setCopiedMsg(`Copied ${route}`);
    window.setTimeout(() => setCopiedMsg(null), 2000);
  };

  const handleZoomIn = () => {
    const next = ZOOM_STEPS.find((z) => z > zoom + 0.01) ?? 1;
    setZoom(next);
  };

  const handleZoomOut = () => {
    const prev = [...ZOOM_STEPS].reverse().find((z) => z < zoom - 0.01) ?? 0.2;
    setZoom(prev);
  };

  const handleFitToScreen = () => {
    setZoom(0.35);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const showAdminSection =
    (roleFilter === 'All' || roleFilter === 'Admin') &&
    (moduleFilter === 'All' || moduleFilter === 'Admin') &&
    (!search.trim() || 'admin console operations'.includes(search.trim().toLowerCase()));

  return (
    <div className="min-h-dvh bg-[#E2E8F0] text-[#0F172A] flex flex-col">
      {/* Review Toolbar (strictly outside design board) */}
      <aside
        aria-label="Screen board controls"
        className="sticky top-0 z-40 border-b border-slate-300 bg-white/95 px-4 py-3 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="compact" size="sm" />
            <div>
              <p className="text-sm font-bold text-slate-900">
                Master Screen Board ({totalScreensCount} mobile + 1 desktop)
              </p>
              <p className="text-[11px] text-slate-500">
                iPhone 16 reference: 393×852px · Zoom scales canvas without reflow
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="search"
              aria-label="Search screens"
              placeholder="Search screens…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-44 rounded-lg border border-slate-300 px-2.5 text-xs focus:border-[#1E3A8A] focus:outline-none"
            />

            <select
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold cursor-pointer"
            >
              {moduleOptions.map((m) => (
                <option key={m} value={m}>
                  Module: {m}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as BoardRoleFilter)}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold cursor-pointer"
            >
              {(['All', 'Public', 'Customer', 'Provider', 'Admin', 'System'] as const).map((r) => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Implemented')}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold cursor-pointer"
            >
              <option value="All">Status: All</option>
              <option value="Implemented">Implemented</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setModuleFilter('All');
                setRoleFilter('All');
                setStatusFilter('All');
              }}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Show All
            </button>

            <button
              type="button"
              onClick={() => setShowMockups((v) => !v)}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer',
                showMockups ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]' : 'border-slate-300 bg-white',
              )}
            >
              <DeviceMobile className="h-3.5 w-3.5" />
              Mockups
            </button>

            <button
              type="button"
              onClick={() => setShowStatusBars((v) => !v)}
              className={cn(
                'h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer',
                showStatusBars ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]' : 'border-slate-300 bg-white',
              )}
            >
              Status Bars
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={cn(
                'h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer',
                showLabels ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]' : 'border-slate-300 bg-white',
              )}
            >
              Labels
            </button>

            <button
              type="button"
              onClick={() => setShowFlowArrows((v) => !v)}
              className={cn(
                'h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer',
                showFlowArrows ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]' : 'border-slate-300 bg-white',
              )}
            >
              Arrows
            </button>

            <button
              type="button"
              onClick={() => setBoardTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold cursor-pointer"
            >
              {boardTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {boardTheme === 'dark' ? 'Dark' : 'Light'}
            </button>

            <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={handleZoomOut}
                className="inline-flex h-8 w-8 items-center justify-center hover:bg-slate-50 cursor-pointer"
              >
                <MagnifyingGlassMinus className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-bold tabular-nums">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={handleZoomIn}
                className="inline-flex h-8 w-8 items-center justify-center hover:bg-slate-50 cursor-pointer"
              >
                <MagnifyingGlassPlus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleFitToScreen}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold cursor-pointer"
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold cursor-pointer"
            >
              100%
            </button>
            <button
              type="button"
              aria-label="Fullscreen board"
              onClick={handleFullscreen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white cursor-pointer"
            >
              <CornersOut className="h-3.5 w-3.5" />
            </button>

            <Link
              to="/preview"
              className="inline-flex h-8 items-center rounded-lg bg-[#1E3A8A] px-3 text-xs font-semibold text-white"
            >
              Interactive Preview
            </Link>
          </div>
        </div>
        {copiedMsg && (
          <div className="mx-auto mt-2 flex max-w-[1600px] items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            {copiedMsg}
          </div>
        )}
      </aside>

      {/* Scrollable Horizontal & Vertical Master Canvas */}
      <div className="flex-1 overflow-auto bg-[#F1F5F9]">
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            width: `${100 / zoom}%`,
          }}
          className="p-[80px]"
        >
          <header className="mb-[80px] border-b border-slate-300 pb-6">
            <p className="text-sm font-bold uppercase tracking-widest text-[#1E3A8A]">
              Apple iPhone 16 · 393 × 852px @ 100% Reference
            </p>
            <h1 className="mt-2 text-[44px] font-bold tracking-tight text-slate-900">
              RAHI — Complete Mobile Application UI
            </h1>
            <p className="mt-2 text-lg text-slate-600">
              Share. Connect. Care. · End-to-end multilingual marketplace across Food, Ride, Stay, Provider Verification, and Operations
            </p>
          </header>

          <div className="space-y-[120px]">
            {filteredJourneys.map((journey) => (
              <section key={journey.id} className="space-y-8">
                <div className="border-l-4 border-[#1E3A8A] pl-4">
                  <h2 className="text-2xl font-bold text-slate-900">{journey.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{journey.subtitle}</p>
                </div>

                <div className="flex items-start gap-[48px]">
                  {journey.screens.map((scr, idx) => (
                    <div key={scr.id} className="flex items-center gap-[48px] shrink-0">
                      <ScreenPreview
                        item={scr}
                        showHardwareFrame={showMockups}
                        showStatusBar={showStatusBars}
                        boardTheme={boardTheme}
                        showLabel={showLabels}
                        onCopyRoute={handleCopyRoute}
                      />
                      {showFlowArrows && idx < journey.screens.length - 1 && (
                        <div aria-hidden="true" className="flex flex-col items-center text-slate-400">
                          <ArrowRight className="h-8 w-8" weight="bold" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {/* Separate Desktop Admin Section */}
            {showAdminSection && (
              <section className="space-y-8 border-t border-slate-300 pt-16">
                <div className="border-l-4 border-[#06B6D4] pl-4">
                  <h2 className="text-2xl font-bold text-slate-900">
                    07 · Operations Admin Console (Desktop Web Layout — 1280 × 800px)
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Kept in a dedicated desktop-sized frame outside the mobile customer/provider flows
                  </p>
                </div>

                <div className="w-[1280px] rounded-2xl border border-slate-300 bg-white shadow-lg overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div className="flex items-center gap-3">
                      <BrandLogo variant="compact" size="sm" />
                      <span className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1E3A8A]">
                        Admin Operations Console (/admin)
                      </span>
                    </div>
                    <Link
                      to="/admin"
                      className="rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Open Live Admin Console
                    </Link>
                  </div>
                  <div className="grid grid-cols-[220px_1fr] gap-6 p-6 bg-[#F8FAFC]">
                    <div className="space-y-2 text-sm font-semibold text-slate-700">
                      <div className="rounded-lg bg-[#1E3A8A] px-3 py-2 text-white">Overview</div>
                      <div className="rounded-lg bg-white px-3 py-2 border border-slate-200">Verification Queue (1)</div>
                      <div className="rounded-lg bg-white px-3 py-2 border border-slate-200">Listing Moderation (1)</div>
                      <div className="rounded-lg bg-white px-3 py-2 border border-slate-200">Users & Providers</div>
                      <div className="rounded-lg bg-white px-3 py-2 border border-slate-200">Payments & Refunds</div>
                      <div className="rounded-lg bg-white px-3 py-2 border border-slate-200">Platform Fee Config</div>
                    </div>
                    <div className="grid grid-cols-4 gap-4 self-start">
                      {[
                        { label: 'Pending Verifications', val: '1' },
                        { label: 'Listings Pending Review', val: '1' },
                        { label: 'Active Listings', val: '7' },
                        { label: 'Open Reports', val: '1' },
                      ].map((k) => (
                        <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5">
                          <p className="text-xs text-slate-500">{k.label}</p>
                          <p className="mt-1 text-2xl font-bold text-slate-900">{k.val}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
