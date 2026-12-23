import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider, notifyManager } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { MotionConfig } from 'motion/react';
import i18n from '@/locales/i18n';
import { DeviceViewport } from '@/components/device/DeviceViewport';
import { Toaster } from '@/components/ui/Overlay';
import { MobileFrameContext } from '@/layouts/MobileFrameContext';
import {
  ExportStoresContext,
  setExportRuntime,
  type ExportRuntimeConfig,
  type ExportStoreOverrides,
} from '@/stores/exportSupport';
import { createIsolatedAuthStore } from '@/stores/useAuthStore';
import { createIsolatedCommunicationStore } from '@/stores/useCommunicationStore';
import { createIsolatedDiscoveryStore } from '@/stores/useDiscoveryStore';
import { createIsolatedLocationStore } from '@/stores/useLocationStore';
import { createIsolatedPaymentStore } from '@/stores/usePaymentStore';
import { createIsolatedPreferencesStore } from '@/stores/usePreferencesStore';
import { createIsolatedProviderStore } from '@/stores/useProviderStore';
import { createIsolatedUIStore } from '@/stores/useUIStore';
import { createIsolatedVoiceStore } from '@/stores/useVoiceStore';
import { createBaseMockDb } from './exportDbFixtures';
import { enqueueExportMount, incrementSettledFrameCount } from './exportQueue';
import type { MockDatabaseSnapshot } from '@/services/mock/seedData';
import type { SupportedLanguage } from '@/types/domain';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { ProviderLayout } from '@/layouts/ProviderLayout';
import { cn } from '@/utils/cn';

const hiI18n = i18n.cloneInstance({ lng: 'hi', initImmediate: false });
const enI18n = i18n.cloneInstance({ lng: 'en', initImmediate: false });

export interface ExportStorePreset {
  auth?: Parameters<typeof createIsolatedAuthStore>[0];
  discovery?: Parameters<typeof createIsolatedDiscoveryStore>[0];
  payment?: Parameters<typeof createIsolatedPaymentStore>[0];
  provider?: Parameters<typeof createIsolatedProviderStore>[0];
  communication?: Parameters<typeof createIsolatedCommunicationStore>[0];
  location?: Parameters<typeof createIsolatedLocationStore>[0];
  preferences?: Parameters<typeof createIsolatedPreferencesStore>[0];
  voice?: Parameters<typeof createIsolatedVoiceStore>[0];
  ui?: Parameters<typeof createIsolatedUIStore>[0];
}

export interface ExportScreenSpec {
  id: string;
  group: string;
  name: string;
  route: string;
  routePattern?: string;
  stateLabel: string;
  viewport?: 'mobile' | 'desktop';
  expanded?: boolean;
  showChrome?: boolean;
  statusBarTone?: 'light' | 'dark';
  overlayChrome?: boolean;
  language?: SupportedLanguage;
  layout?: 'none' | 'customer' | 'customer-menu' | 'provider' | 'provider-menu';
  bottomSpacer?: boolean;
  storePreset?: ExportStorePreset;
  mockDb?: MockDatabaseSnapshot;
  uiFlags?: Omit<ExportRuntimeConfig, 'mockDb'>;
  afterMount?: (container: HTMLElement) => void;
  render: () => ReactNode;
}

function buildIsolatedStores(
  preset: ExportStorePreset | undefined,
  lang: SupportedLanguage,
): ExportStoreOverrides {
  return {
    auth: createIsolatedAuthStore(preset?.auth) as never,
    discovery: createIsolatedDiscoveryStore(preset?.discovery) as never,
    payment: createIsolatedPaymentStore(preset?.payment) as never,
    provider: createIsolatedProviderStore(preset?.provider) as never,
    communication: createIsolatedCommunicationStore(preset?.communication) as never,
    location: createIsolatedLocationStore(preset?.location) as never,
    preferences: createIsolatedPreferencesStore({
      language: lang,
      theme: 'light',
      accessibility: {
        textScale: 1,
        readAloudEnabled: true,
        speechRate: 1,
        preferredVoiceLang: lang,
        reducedMotion: true,
        highContrast: false,
        longPressToRead: true,
        voiceAssistantAutoListen: false,
        ...(preset?.preferences?.accessibility ?? {}),
      },
      ...preset?.preferences,
    }) as never,
    voice: createIsolatedVoiceStore(preset?.voice) as never,
    ui: createIsolatedUIStore(preset?.ui) as never,
  };
}

function ExportedScreenApp({
  spec,
  stores,
}: {
  spec: ExportScreenSpec;
  stores: ExportStoreOverrides;
}) {
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  const [desktopPortalEl, setDesktopPortalEl] = useState<HTMLDivElement | null>(null);

  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: Infinity,
            refetchOnWindowFocus: false,
            refetchOnMount: false,
          },
        },
      }),
    [],
  );

  const lang = spec.language ?? spec.storePreset?.preferences?.language ?? 'en';
  const i18nInstance = lang === 'hi' ? hiI18n : enI18n;
  const routePattern = spec.routePattern ?? spec.route.split('?')[0] ?? '/';
  const layoutMode = spec.layout ?? 'none';

  const renderedRoute = (
    <Routes>
      {layoutMode === 'customer' || layoutMode === 'customer-menu' ? (
        <Route element={<CustomerLayout exportMenuOpen={layoutMode === 'customer-menu'} />}>
          <Route path={routePattern} element={spec.render()} />
        </Route>
      ) : layoutMode === 'provider' || layoutMode === 'provider-menu' ? (
        <Route element={<ProviderLayout exportMenuOpen={layoutMode === 'provider-menu'} />}>
          <Route path={routePattern} element={spec.render()} />
        </Route>
      ) : (
        <Route path={routePattern} element={spec.render()} />
      )}
      <Route path="*" element={spec.render()} />
    </Routes>
  );

  if (spec.viewport === 'desktop') {
    return (
      <MotionConfig reducedMotion="always">
        <QueryClientProvider client={queryClient}>
          <I18nextProvider i18n={i18nInstance}>
            <ExportStoresContext.Provider value={stores}>
              <MemoryRouter initialEntries={[spec.route]}>
                <MobileFrameContext.Provider
                  value={{ isPhoneFrame: false, portalContainer: desktopPortalEl }}
                >
                  <div
                    data-export-viewport="desktop"
                    style={{ width: 1280, minHeight: 820, transform: 'translateZ(0)' }}
                    className="relative overflow-x-clip bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] shadow-[0_8px_30px_rgba(15,23,42,0.10)]"
                  >
                    {renderedRoute}
                    <Toaster />
                    <div
                      ref={setDesktopPortalEl}
                      className="pointer-events-none absolute inset-0 z-50 [&>*]:pointer-events-auto"
                    />
                  </div>
                </MobileFrameContext.Provider>
              </MemoryRouter>
            </ExportStoresContext.Provider>
          </I18nextProvider>
        </QueryClientProvider>
      </MotionConfig>
    );
  }

  const showChrome = spec.showChrome ?? true;
  const statusBarTone = spec.statusBarTone ?? 'dark';
  const overlayChrome = spec.overlayChrome ?? false;

  return (
    <MotionConfig reducedMotion="always">
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18nInstance}>
          <ExportStoresContext.Provider value={stores}>
            <MemoryRouter initialEntries={[spec.route]}>
              <MobileFrameContext.Provider
                value={{ isPhoneFrame: true, portalContainer: portalEl }}
              >
                <DeviceViewport
                  showStatusBar={showChrome}
                  showHomeIndicator={showChrome}
                  showDynamicIsland={showChrome}
                  statusBarTone={statusBarTone}
                  overlayChrome={overlayChrome}
                  framedRadius={false}
                  expanded={spec.expanded ?? false}
                  portalRef={setPortalEl}
                  className="shadow-[0_10px_32px_rgba(15,23,42,0.12)]"
                >
                  <div
                    className={cn(
                      'flex w-full flex-1 flex-col min-h-full',
                      !spec.expanded && 'h-full',
                      spec.bottomSpacer && 'pb-24',
                    )}
                  >
                    {renderedRoute}
                  </div>
                  {layoutMode === 'none' && <Toaster />}
                </DeviceViewport>
              </MobileFrameContext.Provider>
            </MemoryRouter>
          </ExportStoresContext.Provider>
        </I18nextProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export function ExportFrameSlot({ spec }: { spec: ExportScreenSpec }) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<Root | null>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const el = slotRef.current;
    if (!el) return;

    let cancelled = false;

    const flushTicks = () =>
      new Promise<void>((resolve) => {
        queueMicrotask(() => {
          queueMicrotask(() => {
            queueMicrotask(() => {
              queueMicrotask(resolve);
            });
          });
        });
      });

    // Skip throwaway React StrictMode mount cleanly before enqueuing work
    queueMicrotask(() => {
      if (cancelled || !slotRef.current) return;

      enqueueExportMount(async () => {
        if (cancelled || !slotRef.current) return;

        notifyManager.setScheduler((cb) => queueMicrotask(cb));
        const lang = spec.language ?? spec.storePreset?.preferences?.language ?? 'en';
        const dbSnapshot = spec.mockDb ?? createBaseMockDb();
        const stores = buildIsolatedStores(spec.storePreset, lang);

        setExportRuntime({
          mockDb: dbSnapshot,
          ...(spec.uiFlags ?? {}),
        });

        try {
          const root = createRoot(slotRef.current);
          rootRef.current = root;

          flushSync(() => {
            root.render(<ExportedScreenApp spec={spec} stores={stores} />);
          });

          // Drain microtasks cleanly without forcing 191 separate document layout passes
          await flushTicks();
          if (cancelled) return;

          if (spec.afterMount && slotRef.current) {
            spec.afterMount(slotRef.current);
            await flushTicks();
          }

          if (slotRef.current) {
            const imgs = slotRef.current.querySelectorAll('img');
            imgs.forEach((img) => {
              img.loading = 'eager';
              img.decoding = 'sync';
            });
          }

          const count = incrementSettledFrameCount();
          setSettled(true);
          if (count % 24 === 0) {
            await new Promise<void>((r) => window.setTimeout(r, 0));
          }
        } finally {
          setExportRuntime(null);
        }
      });
    });

    return () => {
      cancelled = true;
      const r = rootRef.current;
      rootRef.current = null;
      if (r) {
        queueMicrotask(() => r.unmount());
      }
    };
  }, [spec]);

  const widthPx = spec.viewport === 'desktop' ? 1280 : 393;

  return (
    <article
      data-export-frame-id={spec.id}
      data-export-settled={settled ? 'true' : 'false'}
      style={{ width: widthPx }}
      className="flex shrink-0 flex-col gap-3"
    >
      {/* Metadata Header Strictly Outside Viewport */}
      <header className="flex flex-col gap-1 border-l-[3px] border-[#1E3A8A] pl-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#1E3A8A]">
            {spec.id}
          </span>
          <span className="rounded-md bg-[#E2E8F0] px-2 py-0.5 text-[11px] font-semibold text-[#334155]">
            {spec.stateLabel}
          </span>
        </div>
        <h3 className="text-[15px] font-bold leading-[20px] text-[#0F172A]">{spec.name}</h3>
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#475569]">
          <code className="truncate font-mono text-[11px] text-[#475569]">{spec.route}</code>
          <span className="shrink-0 text-[11px] text-[#64748B]">
            {spec.viewport === 'desktop'
              ? '1280 × 820+'
              : spec.expanded
                ? '393 × Full'
                : '393 × 852'}
          </span>
        </div>
      </header>

      {/* Isolated Component Container */}
      <div className="relative w-full">
        {!settled && (
          <div
            style={{ height: spec.viewport === 'desktop' ? 820 : 852 }}
            className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#CBD5E1] bg-white/85 px-4 text-center"
          >
            <span className="text-[12px] font-bold text-[#1E3A8A]">{spec.id}</span>
            <span className="text-[13px] font-medium text-[#64748B]">
              Preparing {spec.name}...
            </span>
          </div>
        )}
        <div ref={slotRef} data-export-host={spec.id} className="w-full" />
      </div>
    </article>
  );
}
