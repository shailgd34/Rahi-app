import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { rahiService } from '@/services/mock/rahiService';
import { AppHeader } from '@/components/navigation/AppHeader';
import { BottomNav } from '@/components/navigation/BottomNav';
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
  const { currentUser, switchRole } = useAuthStore();
  const { locationModalOpen, setLocationModalOpen } = useUIStore();
  const isVoiceOpen = useVoiceStore((s) => s.isOpen);
  const { isPhoneFrame } = useMobileFrame();

  const [menuOpen, setMenuOpen] = useState(exportMenuOpen);

  const isListingDetail = location.pathname.startsWith('/app/listings/');
  const isCheckout = location.pathname.startsWith('/app/checkout/');
  const isWalletRoute = location.pathname.startsWith('/app/wallet');
  const isPaymentsRoute = location.pathname.startsWith('/app/payments');
  const isMessagesRoute = location.pathname.startsWith('/app/messages');
  const isNotificationsRoute = location.pathname.startsWith('/app/notifications');
  const isAccountSubRoute = location.pathname.startsWith('/app/account/');
  const isSavedRoute = location.pathname === '/app/saved';
  const isSettingsRoute = location.pathname === '/app/settings';
  const isCustomHeaderRoute =
    isNotificationsRoute ||
    isAccountSubRoute ||
    isWalletRoute ||
    isPaymentsRoute ||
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

  const hideBottomNav =
    isListingDetail ||
    isCheckout ||
    isWalletRoute ||
    isPaymentsRoute ||
    isActiveChatThread ||
    isNotificationsRoute ||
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
        isActiveChatThread
          ? isPhoneFrame
            ? 'flex h-full flex-col overflow-hidden'
            : 'flex h-dvh flex-col overflow-hidden'
          : 'min-h-full',
        hideBottomNav ? 'pb-0' : isPhoneFrame ? 'pb-32' : 'pb-32 md:pb-10',
      )}
    >
      <OfflineBanner />

      {/* Hide top AppHeader on hero home routes, listing details, checkout, wallet top-up, and chat pages */}
      {(!edgeToEdgeMain || !isPhoneFrame) && !isActiveChatThread && (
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
          isActiveChatThread && 'flex flex-1 min-h-0 h-full flex-col overflow-hidden',
          edgeToEdgeMain
            ? 'mx-auto w-full max-w-6xl px-0 pt-0'
            : 'mx-auto max-w-6xl px-5 py-6',
        )}
      >
        <Outlet context={{ onOpenCustomerMenu: () => setMenuOpen(true) }} />
      </main>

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
