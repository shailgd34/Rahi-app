import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { MobileFrameContext } from './MobileFrameContext';
import { IPhone16Mockup } from '@/components/device/IPhone16Mockup';
import { DevicePreviewToolbar } from '@/components/device/DevicePreviewToolbar';
import { DeviceSafeArea } from '@/components/device/DeviceSafeArea';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { rahiService } from '@/services/mock/rahiService';

function computePreviewScale(viewportHeight: number, viewportWidth: number): number {
  const maxH = Math.max(480, viewportHeight - 32);
  const maxW = Math.max(320, viewportWidth - 40);
  const scaleH = maxH / 870;
  const scaleW = maxW / 411;
  return Math.min(1, Number(Math.min(scaleH, scaleW).toFixed(3)));
}

export function MobileAppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { currentUser, isAuthenticated, setUser, switchRole, logout, setLanguageSelected } =
    useAuthStore();
  const { theme, setTheme, language, setLanguage } = usePreferencesStore();

  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  const [showHardwareMockup, setShowHardwareMockup] = useState(true);
  const [isCleanExportMode, setIsCleanExportMode] = useState(
    () => searchParams.get('export') === '1',
  );
  const [showExportChrome, setShowExportChrome] = useState(
    () => searchParams.get('chrome') !== '0',
  );

  const [winSize, setWinSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  useEffect(() => {
    const onResize = () => setWinSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isRealMobile = winSize.w < 768;

  // Mode B: Real Mobile Device — native edge-to-edge browser viewport, zero hardware mockup
  if (isRealMobile) {
    return (
      <MobileFrameContext.Provider value={{ isPhoneFrame: false, portalContainer: null }}>
        <DeviceSafeArea simulated={false} className="min-h-dvh">
          <Outlet />
        </DeviceSafeArea>
      </MobileFrameContext.Provider>
    );
  }

  // Determine authentic iOS status bar contrast for the active route & theme
  const isSplash = location.pathname === '/splash';
  const isDiscoveryHome =
    location.pathname === '/app' ||
    location.pathname === '/app/food' ||
    location.pathname === '/app/ride' ||
    location.pathname === '/app/stay';
  const isBookingDetailRoute = /^\/app\/bookings\/[^/]+$/.test(location.pathname);
  const isFullBleedTop =
    isSplash ||
    isDiscoveryHome;
  const isFullBleedBottom =
    isFullBleedTop ||
    isBookingDetailRoute ||
    location.pathname.startsWith('/app/checkout/');
  const statusBarTone: 'light' | 'dark' = isFullBleedTop ? 'light' : 'dark';

  const handleRoleSwitch = async (targetRole: 'customer' | 'provider') => {
    if (!isAuthenticated || !currentUser) {
      const demo = await rahiService.signInDemoUser(targetRole);
      setUser(demo);
      navigate(targetRole === 'provider' ? '/provider' : '/app');
      return;
    }
    switchRole(targetRole);
    navigate(targetRole === 'provider' ? '/provider' : '/app');
  };

  const handleSelectRoute = async (route: string) => {
    if (
      (route.startsWith('/app') || route.startsWith('/provider')) &&
      (!isAuthenticated || !currentUser)
    ) {
      const demo = await rahiService.signInDemoUser(
        route.startsWith('/provider') ? 'provider' : 'customer',
      );
      setUser(demo);
    } else if (route.startsWith('/provider') && currentUser?.activeRole !== 'provider') {
      switchRole('provider');
    } else if (route.startsWith('/app') && currentUser?.activeRole !== 'customer') {
      switchRole('customer');
    }
    navigate(route);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  // Mode C: Clean Design Export (393x852 exact screen, zero hardware, zero toolbar unless toggled)
  if (isCleanExportMode) {
    return (
      <MobileFrameContext.Provider value={{ isPhoneFrame: true, portalContainer: portalEl }}>
        <div className="relative flex min-h-dvh items-center justify-center bg-white dark:bg-[#0F172A]">
          <IPhone16Mockup
            showHardwareFrame={false}
            showStatusBar={showExportChrome}
            showHomeIndicator={showExportChrome}
            statusBarTone={statusBarTone}
            overlayChrome={isFullBleedTop || isBookingDetailRoute}
            overlayHomeIndicator={isFullBleedBottom}
            portalRef={setPortalEl}
          >
            <Outlet />
          </IPhone16Mockup>

          {/* Unobtrusive exit pill outside the 393x852 screen */}
          <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setShowExportChrome((v) => !v)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs cursor-pointer"
            >
              iOS Chrome: {showExportChrome ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setIsCleanExportMode(false)}
              className="rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs cursor-pointer"
            >
              Exit Clean Export
            </button>
          </div>
        </div>
      </MobileFrameContext.Provider>
    );
  }

  // Mode A: Interactive iPhone 16 Preview on Desktop (centered, unobstructed, bottom-right icon dock)
  const scale = computePreviewScale(winSize.h, winSize.w);

  return (
    <MobileFrameContext.Provider value={{ isPhoneFrame: true, portalContainer: portalEl }}>
      <div className="rahi-gemini-desktop-mesh relative flex h-dvh items-center justify-center overflow-hidden p-4">
        <div
          aria-hidden="true"
          className="rahi-gemini-desktop-orbs pointer-events-none absolute -inset-16"
        />
        <IPhone16Mockup
          showHardwareFrame={showHardwareMockup}
          showStatusBar={true}
          showHomeIndicator={true}
          statusBarTone={statusBarTone}
          overlayChrome={isFullBleedTop || isBookingDetailRoute}
          overlayHomeIndicator={isFullBleedBottom}
          portalRef={setPortalEl}
          scale={scale}
          className="z-10"
        >
          <Outlet />
        </IPhone16Mockup>

        <DevicePreviewToolbar
          activeRole={currentUser?.activeRole === 'provider' ? 'provider' : 'customer'}
          theme={theme}
          language={language}
          currentRoute={`${location.pathname}${location.search}`}
          showHardwareMockup={showHardwareMockup}
          isCleanExportMode={isCleanExportMode}
          onRestartApp={() => {
            logout();
            setLanguageSelected(false);
            navigate('/splash?replay=1');
          }}
          onSwitchRole={(role) => void handleRoleSwitch(role)}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onToggleLanguage={() => setLanguage(language === 'en' ? 'hi' : 'en')}
          onSelectRoute={(r) => void handleSelectRoute(r)}
          onToggleHardwareMockup={() => setShowHardwareMockup((v) => !v)}
          onToggleCleanExport={() => setIsCleanExportMode(true)}
          onFullscreen={handleFullscreen}
        />
      </div>
    </MobileFrameContext.Provider>
  );
}
