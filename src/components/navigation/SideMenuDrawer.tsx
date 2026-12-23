import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Bookmark,
  ChevronRight,
  Gift,
  Globe,
  HelpCircle,
  KeyRound,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Receipt,
  Settings,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ProviderModeSwitchCard } from '@/components/shared/ProviderModeSwitchCard';
import { cn } from '@/utils/cn';

interface SideMenuDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: 'customer' | 'provider';
  unreadMessages?: number;
  unreadNotifications?: number;
  onSwitchRole?: () => void;
}

interface DrawerNavItem {
  label: string;
  to: string;
  icon: typeof Wallet;
  meta?: string;
  count?: number;
}

export function SideMenuDrawer({
  open,
  onOpenChange,
  mode,
  unreadMessages = 0,
  unreadNotifications = 0,
}: SideMenuDrawerProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isAuthenticated, intendedRole, logout } = useAuthStore();
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const unlockedIds = usePaymentStore((s) => s.unlockedListingIds);
  const walletBalanceMinor = usePaymentStore((s) => s.walletBalanceMinor);
  const { language, accessibility } = usePreferencesStore();
  const { isPhoneFrame, portalContainer } = useMobileFrame();

  const [confirmLogout, setConfirmLogout] = useState(false);

  const reducedMotion = accessibility.reducedMotion;
  const isSignedIn = Boolean(isAuthenticated && currentUser);
  const walletLabel = isSignedIn
    ? `₹${Math.round(walletBalanceMinor / 100).toLocaleString('en-IN')}`
    : 'Sign in';
  const isProviderActive = (mode ?? currentUser?.activeRole ?? intendedRole) === 'provider';
  const basePrefix = isProviderActive ? '/provider' : '/app';
  const profileRoute = isProviderActive ? '/provider/account' : '/app/profile';

  const goTo = (path: string) => {
    onOpenChange(false);
    if (!isSignedIn) {
      if (path.endsWith('/account/language')) {
        navigate('/language');
        return;
      }
      openAuthSheet(path);
      return;
    }
    navigate(path);
  };

  const handleLogout = () => {
    setConfirmLogout(false);
    onOpenChange(false);
    logout();
    navigate('/auth', { replace: true });
  };

  const isRouteActive = (path: string) => {
    if (location.pathname === path) return true;
    if (path !== '/app' && path !== '/provider' && location.pathname.startsWith(`${path}/`)) {
      return true;
    }
    return false;
  };

  const activityItems: DrawerNavItem[] = isProviderActive
    ? [
        {
          label: 'Wallet',
          to: '/provider/wallet',
          meta: walletLabel,
          icon: Wallet,
        },
        {
          label: 'My Services',
          to: '/provider/services',
          icon: LayoutGrid,
        },
        {
          label: 'Messages',
          to: '/provider/messages',
          count: unreadMessages > 0 ? unreadMessages : undefined,
          icon: MessageCircle,
        },
        {
          label: 'Notifications',
          to: '/provider/notifications',
          count: unreadNotifications > 0 ? unreadNotifications : undefined,
          icon: Bell,
        },
        {
          label: 'Ratings & Reviews',
          to: '/provider/account/reviews',
          icon: Star,
        },
        {
          label: 'Verification',
          to: '/provider/verification',
          icon: ShieldCheck,
        },
        {
          label: 'Payment History',
          to: '/provider/payments',
          icon: Receipt,
        },
        {
          label: 'Refer & Earn',
          to: '/provider/account/refer',
          meta: 'Earn ₹100',
          icon: Gift,
        },
      ]
    : [
        {
          label: 'Wallet',
          to: '/app/wallet',
          meta: walletLabel,
          icon: Wallet,
        },
        {
          label: 'Refer & Earn',
          to: '/app/account/refer',
          meta: 'Earn ₹100',
          icon: Gift,
        },
        {
          label: 'Saved',
          to: '/app/saved',
          icon: Bookmark,
        },
        {
          label: 'Messages',
          to: '/app/messages',
          count: unreadMessages > 0 ? unreadMessages : undefined,
          icon: MessageCircle,
        },
        {
          label: 'Notifications',
          to: '/app/notifications',
          count: unreadNotifications > 0 ? unreadNotifications : undefined,
          icon: Bell,
        },
        {
          label: 'Unlocked Contacts',
          to: '/app/account/contacts',
          meta: `${unlockedIds.length}`,
          icon: KeyRound,
        },
        {
          label: 'Payment History',
          to: '/app/payments',
          icon: Receipt,
        },
      ];

  const preferenceItems: DrawerNavItem[] = [
    {
      label: 'Language',
      to: `${basePrefix}/account/language`,
      meta: language === 'hi' ? 'हिन्दी' : 'English',
      icon: Globe,
    },
    {
      label: isProviderActive ? 'Account' : 'Settings',
      to: isProviderActive ? '/provider/account' : '/app/settings',
      icon: Settings,
    },
    {
      label: 'Help & Support',
      to: `${basePrefix}/account/support`,
      icon: HelpCircle,
    },
  ];

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.25 }}
                className="fixed inset-0 z-50 bg-[#0F172A]/40"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content
              asChild
              onOpenAutoFocus={(e) => {
                if (isFigmaExportActive()) e.preventDefault();
              }}
            >
              <motion.aside
                aria-label="Rahi navigation menu"
                initial={reducedMotion ? false : { x: '-100%' }}
                animate={{ x: 0 }}
                exit={reducedMotion ? undefined : { x: '-100%' }}
                transition={{ duration: reducedMotion ? 0 : 0.27, ease: [0.22, 1, 0.36, 1] }}
                drag={reducedMotion ? false : 'x'}
                dragDirectionLock
                dragConstraints={{ left: -340, right: 0 }}
                dragElastic={0.04}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70 || info.velocity.x < -300) {
                    onOpenChange(false);
                  }
                }}
                className="fixed inset-y-0 left-0 z-50 flex w-[84%] max-w-[330px] flex-col overflow-hidden bg-white text-[#111827] shadow-[0_16px_40px_rgba(15,23,42,0.16)] focus:outline-none safe-top safe-bottom"
              >
                {/* Clean Header */}
                <div
                  className={
                    isPhoneFrame
                      ? 'flex items-center justify-between px-5 pb-2.5 pt-[48px]'
                      : 'flex items-center justify-between px-5 pb-2.5 pt-4'
                  }
                >
                  <BrandLogo variant="horizontal" size="sm" />
                  <DialogPrimitive.Close asChild>
                    <button
                      type="button"
                      aria-label="Close menu"
                      className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#374151] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827] cursor-pointer"
                    >
                      <X size={21} strokeWidth={1.9} />
                    </button>
                  </DialogPrimitive.Close>
                </div>

                {/* Flat Profile Row */}
                <Link
                  to={profileRoute}
                  onClick={(e) => {
                    onOpenChange(false);
                    if (!isSignedIn) {
                      e.preventDefault();
                      openAuthSheet(profileRoute);
                    }
                  }}
                  className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-[#F8FAFC]"
                >
                  <img
                    src={
                      isSignedIn
                        ? currentUser?.avatarUrl || '/assets/avatars/user-aarav.jpg'
                        : '/assets/onboarding/3d-role-user.jpg'
                    }
                    alt={isSignedIn ? currentUser?.name || 'User' : 'Guest avatar'}
                    className="h-12 w-12 shrink-0 rounded-full object-cover object-top bg-[#F1F5F9]"
                  />
                  <div className="min-w-0 flex-1">
                    <DialogPrimitive.Title className="truncate text-[16px] leading-[22px] font-semibold text-[#111827]">
                      {isSignedIn ? currentUser?.name : 'Guest Explorer'}
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="text-[14px] leading-[20px] font-medium text-[#475569]">
                      {isSignedIn ? 'View profile' : 'Sign in to continue'}
                    </DialogPrimitive.Description>
                  </div>
                  <ChevronRight size={18} strokeWidth={1.9} className="shrink-0 text-[#94A3B8]" />
                </Link>

                {/* Reusable Mode Switch Card */}
                <div className="px-4 pt-1 pb-3.5">
                  <ProviderModeSwitchCard
                    mode={mode}
                    onBeforeSwitch={() => onOpenChange(false)}
                    className="shadow-[0_2px_10px_rgba(15,23,42,0.06)]"
                  />
                </div>

                <div className="h-px bg-[#F1F5F9]" />

                {/* Clean Navigation Lists */}
                <nav className="flex-1 overflow-y-auto py-2 no-scrollbar">
                  <ul className="space-y-0.5 px-2.5 py-1">
                    {activityItems.map((item) => {
                      const Icon = item.icon;
                      const active = isRouteActive(item.to);
                      return (
                        <li key={item.label}>
                          <button
                            type="button"
                            onClick={() => goTo(item.to)}
                            className={cn(
                              'flex min-h-[46px] w-full items-center justify-between rounded-[12px] px-3 text-left transition-colors duration-150 cursor-pointer',
                              active
                                ? 'bg-[#1E3A8A]/[0.08] text-[#1E3A8A]'
                                : 'text-[#111827] hover:bg-[#F8FAFC]',
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3.5">
                              <Icon
                                size={21}
                                strokeWidth={active ? 2.1 : 1.8}
                                className={active ? 'shrink-0 text-[#1E3A8A]' : 'shrink-0 text-[#374151]'}
                              />
                              <span
                                className={cn(
                                  'truncate text-[15.5px] leading-[21px]',
                                  active ? 'font-semibold text-[#1E3A8A]' : 'font-medium text-[#111827]',
                                )}
                              >
                                {item.label}
                              </span>
                            </span>

                            <span className="flex shrink-0 items-center gap-2">
                              {item.count !== undefined && (
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1E3A8A] px-1.5 text-[14px] font-semibold tabular-nums text-white">
                                  {item.count}
                                </span>
                              )}
                              {item.meta && (
                                <span
                                  className={cn(
                                    'text-[14px] font-medium tabular-nums',
                                    active ? 'text-[#1E3A8A]' : 'text-[#475569]',
                                  )}
                                >
                                  {item.meta}
                                </span>
                              )}
                              <ChevronRight
                                size={17}
                                strokeWidth={1.85}
                                className={active ? 'text-[#1E3A8A]' : 'text-[#94A3B8]'}
                              />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="my-2 h-px bg-[#F1F5F9]" />

                  <ul className="space-y-0.5 px-2.5 py-1">
                    {preferenceItems.map((item) => {
                      const Icon = item.icon;
                      const active = isRouteActive(item.to);
                      return (
                        <li key={item.label}>
                          <button
                            type="button"
                            onClick={() => goTo(item.to)}
                            className={cn(
                              'flex min-h-[46px] w-full items-center justify-between rounded-[12px] px-3 text-left transition-colors duration-150 cursor-pointer',
                              active
                                ? 'bg-[#1E3A8A]/[0.08] text-[#1E3A8A]'
                                : 'text-[#111827] hover:bg-[#F8FAFC]',
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3.5">
                              <Icon
                                size={21}
                                strokeWidth={active ? 2.1 : 1.8}
                                className={active ? 'shrink-0 text-[#1E3A8A]' : 'shrink-0 text-[#374151]'}
                              />
                              <span
                                className={cn(
                                  'truncate text-[15.5px] leading-[21px]',
                                  active ? 'font-semibold text-[#1E3A8A]' : 'font-medium text-[#111827]',
                                )}
                              >
                                {item.label}
                              </span>
                            </span>

                            <span className="flex shrink-0 items-center gap-2">
                              {item.meta && (
                                <span
                                  className={cn(
                                    'text-[14px] font-medium',
                                    active ? 'text-[#1E3A8A]' : 'text-[#475569]',
                                  )}
                                >
                                  {item.meta}
                                </span>
                              )}
                              <ChevronRight
                                size={17}
                                strokeWidth={1.85}
                                className={active ? 'text-[#1E3A8A]' : 'text-[#94A3B8]'}
                              />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                {/* Aligned Logout Footer */}
                <div
                  className={
                    isPhoneFrame
                      ? 'border-t border-[#F1F5F9] px-2.5 pt-2 pb-[32px]'
                      : 'border-t border-[#F1F5F9] px-2.5 py-2.5'
                  }
                >
                  {!isSignedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        openAuthSheet(isProviderActive ? '/provider' : '/app');
                      }}
                      className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[#1E3A8A] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#172E6E] cursor-pointer"
                    >
                      Sign in with Raahi
                    </button>
                  ) : confirmLogout ? (
                    <div className="space-y-2.5 px-3 py-2">
                      <p className="text-[14px] font-medium text-[#374151]">
                        Sign out of this session?
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setConfirmLogout(false)}
                          className="min-h-[44px] rounded-[12px] bg-[#F1F5F9] text-[14px] font-semibold text-[#111827] hover:bg-[#E2E8F0] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="min-h-[44px] rounded-[12px] bg-[#DC2626] text-[14px] font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          Log out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(true)}
                      className="flex min-h-[48px] w-full items-center gap-3.5 rounded-[12px] px-3 text-left text-[15.5px] font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <LogOut size={21} strokeWidth={1.85} className="shrink-0 text-[#DC2626]" />
                      <span>Logout</span>
                    </button>
                  )}
                </div>
              </motion.aside>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
