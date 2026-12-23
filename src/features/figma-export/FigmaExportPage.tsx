import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ExportFrameSlot, type ExportScreenSpec } from './ExportFrameSlot';
import { getSettledFrameCount, resetExportProgressTracker } from './exportQueue';
import { CUSTOMER_AND_ONBOARDING_SCREENS } from './groupsCustomerAndOnboarding';
import { PROVIDER_AND_STATES_SCREENS } from './groupsProviderAndStates';

const ALL_EXPORT_SCREENS: ExportScreenSpec[] = [
  ...CUSTOMER_AND_ONBOARDING_SCREENS,
  ...PROVIDER_AND_STATES_SCREENS,
];

const GROUP_ORDER = [
  '01 — Onboarding & Authentication',
  '02 — Customer Experience',
  '03 — Food',
  '04 — Ride',
  '05 — Stay',
  '06 — Search & Discovery',
  '07 — Payments & Wallet',
  '08 — Communication',
  '09 — Profile & Settings',
  '10 — Provider Experience',
  '11 — Service Creation',
  '12 — AI Assistant',
  '13 — Administrator',
  '14 — Popups & Bottom Sheets',
  '15 — Application States',
  '16 — Component Interaction States',
] as const;

export function FigmaExportPage() {
  const [settledCount, setSettledCount] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.classList.remove('dark');
    resetExportProgressTracker(() => {
      setSettledCount(getSettledFrameCount());
    });
  }, []);

  const groupedSections = useMemo(() => {
    const byGroup = new Map<string, ExportScreenSpec[]>();
    for (const g of GROUP_ORDER) byGroup.set(g, []);
    for (const spec of ALL_EXPORT_SCREENS) {
      const list = byGroup.get(spec.group);
      if (list) list.push(spec);
      else byGroup.set(spec.group, [spec]);
    }
    return [...byGroup.entries()].filter(([, items]) => items.length > 0);
  }, []);

  const coverage = useMemo(() => {
    const uniqueRoutes = new Set(ALL_EXPORT_SCREENS.map((s) => s.route.split('?')[0]));
    const popupCount = ALL_EXPORT_SCREENS.filter((s) => s.group.startsWith('14')).length;
    const stateCount = ALL_EXPORT_SCREENS.filter(
      (s) => s.group.startsWith('15') || s.group.startsWith('12') || s.id.startsWith('AUT-'),
    ).length;
    return {
      totalFrames: ALL_EXPORT_SCREENS.length,
      uniqueRoutes: uniqueRoutes.size,
      popupCount,
      stateCount,
      groups: groupedSections.length,
    };
  }, [groupedSections]);

  return (
    <main
      id="figma-export-master-canvas"
      data-figma-export="true"
      className="min-h-dvh bg-[#F1F5F9] px-10 py-10 text-[#0F172A]"
    >
      {settledCount < coverage.totalFrames && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 rounded-full bg-[#1E3A8A] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(15,23,42,0.22)]"
        >
          Rendering screens: {settledCount} / {coverage.totalFrames}...
        </div>
      )}
      {/* Master Header & Coverage Verification Summary */}
      <section
        aria-label="Rahi Figma Export Master Header"
        className="mb-12 rounded-[20px] bg-white p-7 shadow-[0_4px_20px_rgba(15,23,42,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <BrandLogo variant="horizontal" size="md" />
            <div className="border-l border-[#E2E8F0] pl-4">
              <h1 className="text-[24px] leading-[30px] font-bold text-[#0F172A]">
                Rahi — Complete Single-Page Figma Export
              </h1>
              <p className="mt-1 text-[14px] text-[#475569]">
                All Customer, Provider, and Admin screens, states, popups, and bottom sheets rendered live in Light Mode (iPhone 16: 393 × 852 px &amp; Desktop Admin: 1280 px).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-[12px] bg-[#EFF6FF] px-4 py-2.5 text-center">
              <p className="text-[20px] font-bold text-[#1E3A8A] tabular-nums">
                {coverage.totalFrames}
              </p>
              <p className="text-[12px] font-medium text-[#475569]">Total Frames</p>
            </div>
            <div className="rounded-[12px] bg-[#F8FAFC] px-4 py-2.5 text-center">
              <p className="text-[20px] font-bold text-[#0F172A] tabular-nums">
                {coverage.uniqueRoutes}
              </p>
              <p className="text-[12px] font-medium text-[#475569]">Unique Routes</p>
            </div>
            <div className="rounded-[12px] bg-[#F8FAFC] px-4 py-2.5 text-center">
              <p className="text-[20px] font-bold text-[#0F172A] tabular-nums">
                {coverage.popupCount}
              </p>
              <p className="text-[12px] font-medium text-[#475569]">Popups &amp; Sheets</p>
            </div>
            <div className="rounded-[12px] bg-[#ECFDF5] px-4 py-2.5 text-center">
              <p className="text-[20px] font-bold text-[#15803D] tabular-nums">
                {settledCount}/{coverage.totalFrames}
              </p>
              <p className="text-[12px] font-medium text-[#15803D]">Ready in DOM</p>
            </div>
          </div>
        </div>

        {/* Module Jump Links */}
        <nav aria-label="Module groups" className="mt-6 flex flex-wrap gap-2">
          {groupedSections.map(([groupName, items]) => {
            const anchorId = `group-${groupName.slice(0, 2)}`;
            return (
              <a
                key={groupName}
                href={`#${anchorId}`}
                className="rounded-full bg-[#F8FAFC] px-3.5 py-1.5 text-[13px] font-semibold text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1E3A8A]"
              >
                {groupName} ({items.length})
              </a>
            );
          })}
        </nav>
      </section>

      {/* Master Organized Horizontal Module Rows */}
      <div className="space-y-16">
        {groupedSections.map(([groupName, screens]) => {
          const anchorId = `group-${groupName.slice(0, 2)}`;
          return (
            <section
              key={groupName}
              id={anchorId}
              data-export-group={groupName}
              className="space-y-6 rounded-[24px] bg-white/60 p-8"
            >
              <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#CBD5E1] pb-4">
                <div>
                  <h2 className="text-[22px] leading-[28px] font-bold text-[#0F172A]">
                    {groupName}
                  </h2>
                </div>
                <span className="rounded-full bg-[#1E3A8A] px-3 py-1 text-[13px] font-semibold text-white">
                  {screens.length} {screens.length === 1 ? 'frame' : 'frames'}
                </span>
              </header>

              <div className="flex flex-wrap items-start gap-12">
                {screens.map((spec) => (
                  <ExportFrameSlot key={spec.id} spec={spec} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
