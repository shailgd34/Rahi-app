import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { rahiService } from '@/services/mock/rahiService';
import { AppHeader } from '@/components/navigation/AppHeader';
import { BottomNav } from '@/components/navigation/BottomNav';
import { ActiveBookingTracker } from '@/features/bookings/ActiveBookingTracker';
import { SideMenuDrawer } from '@/components/navigation/SideMenuDrawer';
import { OfflineBanner, Toaster } from '@/components/ui/Overlay';
import { LocationPickerModal } from '@/components/shared/LocationPickerModal';
import { AuthPromptSheet } from '@/features/auth/AuthPromptSheet';
import { VoiceAssistantSheet } from '@/features/voice-assistant/VoiceAssistantSheet';
import { useVoiceStore } from '@/stores/useVoiceStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { cn } from '@/utils/cn';

export function CustomerLayout({ exportMenuOpen = false }: { exportMenuOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isAuthenticated, switchRole } = useAuthStore();
  const { locationModalOpen, setLocationModalOpen } = useUIStore();
  const isVoiceOpen = useVoiceStore((s) => s.isOpen);
  const { isPhoneFrame } = useMobileFrame();

  const [menuOpen, setMenuOpen] = useState(exportMenuOpen);

  const isListingDetail = location.pathname.startsWith('/app/listings/');
  const isCheckout = location.pathname.startsWith('/app/checkout/');
  const isBookingDetail = /^\/app\/bookings\/[^/]+$/.test(location.pathname);
  const isBookingsRoute = location.pathname.startsWith('/app/bookings');
  const isWalletRoute = location.pathname.startsWith('/app/wallet');
  const isPaymentsRoute = location.pathname.startsWith('/app/payments');
  const isMessagesRoute = location.pathname.startsWith('/app/messages');
  const isNotificationsRoute = location.pathname.startsWith('/app/notifications');
  const isAccountSubRoute = location.pathname.startsWith('/app/account/');
  const isSavedRoute = location.pathname === '/app/saved';
  const isSettingsRoute = location.pathname === '/app/settings';
  const isSearchResults = location.pathname === '/app/search';
  const isCustomHeaderRoute =
    isNotificationsRoute ||
    isBookingsRoute ||
    isAccountSubRoute ||
    isWalletRoute ||
    isPaymentsRoute ||
    isSearchResults ||
    location.pathname === '/app/profile' ||
    isSettingsRoute ||
    isSavedRoute;
  const isActiveChatThread =
    location.pathname.startsWith('/app/messages/') ||
    new URLSearchParams(location.search).has('conversation');
  const isDiscoveryHome =
    location.pathname === '/app' ||
    location.pathname === '/app/food' ||
    location.pathname === '/app/ride' ||
    location.pathname === '/app/stay';

  const notificationsQuery = useQuery({
    queryKey: ['notifications', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listNotifications(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const conversationsQuery = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listConversations(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const unreadNotifications = (notificationsQuery.data ?? []).filter((n) => !n.isRead).length;
  const unreadMessages = (conversationsQuery.data ?? []).reduce((sum, c) => sum + c.unreadCount, 0);

  const handleSwitchRole = () => {
    if (!currentUser) return;
    switchRole('provider');
    navigate('/provider');
  };

  const isProfileRoute = location.pathname === '/app/profile';
  const hideBottomNav =
    isListingDetail ||
    isCheckout ||
    isBookingsRoute ||
    isWalletRoute ||
    isPaymentsRoute ||
    isActiveChatThread ||
    isNotificationsRoute ||
    isProfileRoute ||
    isAccountSubRoute ||
    isSettingsRoute ||
    isSavedRoute ||
    isVoiceOpen;
  const edgeToEdgeMain =
    isDiscoveryHome ||
    isListingDetail ||
    isCheckout ||
    isWalletRoute ||
    isMessagesRoute ||
    isCustomHeaderRoute;

  return (
    <div
      className={cn(
        'bg-[var(--rahi-canvas)] text-[var(--rahi-fg)]',
        isActiveChatThread || isBookingDetail
          ? isPhoneFrame
            ? 'flex h-full flex-col overflow-hidden'
            : 'flex h-dvh flex-col overflow-hidden'
          : isCheckout
            ? isPhoneFrame
              ? 'flex min-h-full flex-col'
              : 'flex min-h-dvh flex-col'
            : 'min-h-full',
        hideBottomNav
          ? 'pb-0'
          : (isDiscoveryHome || isSearchResults) && isAuthenticated && Boolean(currentUser)
            ? isPhoneFrame
              ? 'pb-52'
              : 'pb-52 md:pb-24'
            : isPhoneFrame
              ? 'pb-36'
              : 'pb-36 md:pb-14',
      )}
    >
      <OfflineBanner />

      {/* Hide top AppHeader on hero home routes, listing details, checkout, booking map details, wallet top-up, and chat pages */}
      {(!edgeToEdgeMain || !isPhoneFrame) && !isActiveChatThread && !isBookingDetail && (
        <div className={cn(edgeToEdgeMain && 'hidden md:block')}>
          <AppHeader
            mode="customer"
            unreadNotifications={unreadNotifications}
            onSwitchRole={handleSwitchRole}
          />
        </div>
      )}

      <main
        id="main-content"
        className={cn(
          (isActiveChatThread || isBookingDetail) &&
            'flex flex-1 min-h-0 h-full flex-col overflow-hidden',
          isCheckout && 'flex flex-1 min-h-0 flex-col',
          edgeToEdgeMain
            ? 'mx-auto w-full max-w-6xl px-0 pt-0'
            : 'mx-auto max-w-6xl px-5 py-6',
        )}
      >
        <Outlet context={{ onOpenCustomerMenu: () => setMenuOpen(true) }} />
      </main>

      <ActiveBookingTracker
        isVisible={
          (isDiscoveryHome || isSearchResults) &&
          isAuthenticated &&
          Boolean(currentUser) &&
          !isVoiceOpen &&
          !menuOpen
        }
      />
      <BottomNav
        mode="customer"
        unreadMessages={unreadMessages}
        isVisible={!hideBottomNav}
        className={hideBottomNav ? 'hidden' : undefined}
      />
      <SideMenuDrawer
        open={menuOpen}
        onOpenChange={setMenuOpen}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
        onSwitchRole={handleSwitchRole}
      />
      <LocationPickerModal open={locationModalOpen} onOpenChange={setLocationModalOpen} />
      <AuthPromptSheet />
      <VoiceAssistantSheet />
      <Toaster />
    </div>
  );
}
