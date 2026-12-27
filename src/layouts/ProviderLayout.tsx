import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { rahiService } from '@/services/mock/rahiService';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SideMenuDrawer } from '@/components/navigation/SideMenuDrawer';
import { OfflineBanner, Toaster } from '@/components/ui/Overlay';
import { LocationPickerModal } from '@/components/shared/LocationPickerModal';
import { AuthPromptSheet } from '@/features/auth/AuthPromptSheet';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import {
  ProviderWorkspaceProvider,
} from '@/features/business-portal/ProviderWorkspaceContext';
import { cn } from '@/utils/cn';

function ProviderLayoutShell({ exportMenuOpen = false }: { exportMenuOpen?: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, switchRole } = useAuthStore();
  const { locationModalOpen, setLocationModalOpen } = useUIStore();
  const { isPhoneFrame } = useMobileFrame();

  const [menuOpen, setMenuOpen] = useState(exportMenuOpen);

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
    switchRole('customer');
    navigate('/app');
  };

  const pathname = location.pathname;
  const isActiveChatThread =
    pathname.startsWith('/provider/messages/') ||
    new URLSearchParams(location.search).has('conversation');

  const showBottomNav =
    pathname === '/provider' ||
    pathname === '/provider/services' ||
    pathname === '/provider/listings' ||
    (pathname === '/provider/messages' && !isActiveChatThread) ||
    pathname === '/provider/account' ||
    pathname === '/provider/profile';

  return (
    <div
      className={cn(
        'flex flex-col bg-[#F5F6F8] text-[#111827]',
        isActiveChatThread
          ? isPhoneFrame
            ? 'h-full overflow-hidden'
            : 'h-dvh overflow-hidden'
          : isPhoneFrame
            ? 'min-h-full'
            : 'min-h-dvh',
      )}
    >
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <SideMenuDrawer
        open={menuOpen}
        onOpenChange={setMenuOpen}
        mode="provider"
        onSwitchRole={handleSwitchRole}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
      />

      <main
        id="main-content"
        className={cn(
          'flex-1 min-h-0',
          isActiveChatThread && 'flex h-full flex-col overflow-hidden',
          showBottomNav && !isPhoneFrame && 'pb-24 md:pb-10',
        )}
      >
        <OfflineBanner />
        <Outlet context={{ onOpenProviderMenu: () => setMenuOpen(true) }} />
      </main>

      {showBottomNav && <BottomNav mode="provider" unreadMessages={unreadMessages} />}
      <LocationPickerModal open={locationModalOpen} onOpenChange={setLocationModalOpen} />
      <AuthPromptSheet />
      <Toaster />
    </div>
  );
}

export function ProviderLayout({ exportMenuOpen = false }: { exportMenuOpen?: boolean } = {}) {
  return (
    <ProviderWorkspaceProvider>
      <ProviderLayoutShell exportMenuOpen={exportMenuOpen} />
    </ProviderWorkspaceProvider>
  );
}
