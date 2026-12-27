import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  Bell,
  Bookmark,
  CalendarCheck,
  ChevronRight,
  Gift,
  Globe,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Receipt,
  Settings,
  ShieldCheck,
  Star,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { GradientIcon } from '@/components/ui/GradientIcon';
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
  const { currentUser, isAuthenticated, intendedRole, switchRole, logout } = useAuthStore();
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const bookedIds = usePaymentStore((s) => s.bookedListingIds);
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

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(open && isSignedIn && currentUser?.id && !isProviderActive),
  });

  const referralQuery = useQuery({
    queryKey: ['referral-summary', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getReferralSummary(currentUser.id) : null),
    enabled: Boolean(open && isSignedIn && currentUser?.id),
  });

  const hasRegisteredProvider = Boolean(
    providerQuery.data &&
      (currentUser?.providerOnboardingCompleted || currentUser?.roles.includes('provider')),
  );

  const rewardMinor = referralQuery.data?.rewardPerReferralMinor;
  const referralRewardLabel =
    typeof rewardMinor === 'number' && rewardMinor > 0
      ? `Earn ₹${Math.round(rewardMinor / 100)}`
      : undefined;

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

  const handleProviderSwitch = () => {
    onOpenChange(false);
    if (isProviderActive) {
      switchRole('customer');
      navigate('/app');
      return;
    }
    if (!isSignedIn) {
      switchRole('provider');
      openAuthSheet('/provider/register');
      return;
    }
    switchRole('provider');
    navigate(hasRegisteredProvider ? '/provider' : '/provider/register');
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
          label: 'Bookings & Verification',
          to: '/provider/bookings',
          icon: CalendarCheck,
        },
        {
          label: 'Wallet & Settlements',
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
          label: 'Payment History',
          to: '/provider/payments',
          icon: Receipt,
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
          label: 'Refer & Earn',
          to: '/provider/account/refer',
          meta: referralRewardLabel,
          icon: Gift,
        },
      ]
    : [
        {
          label: 'My Bookings',
          to: '/app/bookings',
          meta: isSignedIn ? `${bookedIds.length}` : undefined,
          icon: CalendarCheck,
        },
        {
          label: 'Wallet',
          to: '/app/wallet',
          meta: walletLabel,
          icon: Wallet,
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
          label: 'Payment History',
          to: '/app/payments',
          icon: Receipt,
        },
        {
          label: 'Refer & Earn',
          to: '/app/account/refer',
          meta: referralRewardLabel,
          icon: Gift,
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

  const renderNavList = (items: DrawerNavItem[]) => (
    <ul className="space-y-0.5 px-2.5">
      {items.map((item) => {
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
                  ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-[#1E3A8A]/25 dark:text-[#93C5FD]'
                  : 'text-[#111827] hover:bg-[#F8FAFC] dark:text-slate-100 dark:hover:bg-slate-800/70',
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                {active ? (
                  <GradientIcon icon={Icon} variant="primary" size={20} strokeWidth={2} />
                ) : (
                  <Icon
                    size={20}
                    strokeWidth={1.85}
                    className="shrink-0 text-[#475569] dark:text-slate-400"
                  />
                )}
                <span
                  className={cn(
                    'truncate text-[15px] leading-[20px]',
                    active
                      ? 'font-semibold text-[#1E3A8A] dark:text-[#93C5FD]'
                      : 'font-medium text-[#111827] dark:text-slate-100',
                  )}
                >
                  {item.label}
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-2">
                {item.count !== undefined && (
                  <span
                    style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1E3A8A] px-1.5 text-[11.5px] font-semibold tabular-nums text-white"
                  >
                    {item.count}
                  </span>
                )}
                {item.meta && (
                  <span
                    className={cn(
                      'text-[13.5px] font-medium tabular-nums',
                      active
                        ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                        : 'text-[#475569] dark:text-slate-400',
                    )}
                  >
                    {item.meta}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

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
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
                className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[1px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content
              asChild
              onOpenAutoFocus={(e) => {
                if (isFigmaExportActive()) e.preventDefault();
              }}
            >
              <motion.aside
                aria-label="Raahi navigation menu"
                initial={reducedMotion ? false : { x: '-100%' }}
                animate={{ x: 0 }}
                exit={reducedMotion ? undefined : { x: '-100%' }}
                transition={{ duration: reducedMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                drag={reducedMotion ? false : 'x'}
                dragDirectionLock
                dragConstraints={{ left: -340, right: 0 }}
                dragElastic={0.04}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70 || info.velocity.x < -300) {
                    onOpenChange(false);
                  }
                }}
                className="fixed inset-y-0 left-0 z-50 flex w-[84%] max-w-[330px] flex-col overflow-hidden bg-white text-[#111827] shadow-[0_16px_40px_rgba(15,23,42,0.16)] focus:outline-none safe-top safe-bottom dark:bg-[#0F172A] dark:text-slate-100 dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
              >
                {/* Header: Preserved Gradient Raahi Logo, Wordmark, Tagline & Close */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-2 px-5 pb-3',
                    isPhoneFrame
                      ? 'pt-[48px]'
                      : 'pt-[max(1rem,env(safe-area-inset-top))]',
                  )}
                >
                  <BrandLogo variant="horizontal" size="sm" tone="auto" showTagline />
                  <DialogPrimitive.Close asChild>
                    <button
                      type="button"
                      aria-label="Close menu"
                      className="inline-flex h-10 w-10 -mr-1.5 shrink-0 items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X size={20} strokeWidth={2} />
                    </button>
                  </DialogPrimitive.Close>
                </div>

                {/* Compact Profile Section */}
                <Link
                  to={profileRoute}
                  onClick={(e) => {
                    onOpenChange(false);
                    if (!isSignedIn) {
                      e.preventDefault();
                      openAuthSheet(profileRoute);
                    }
                  }}
                  className="mx-3 flex items-center gap-3 rounded-[14px] px-2.5 py-2.5 transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70"
                >
                  <img
                    src={
                      isSignedIn
                        ? currentUser?.avatarUrl || '/assets/avatars/user-aarav.jpg'
                        : '/assets/onboarding/3d-role-user.jpg'
                    }
                    alt={isSignedIn ? currentUser?.name || 'User' : 'Guest avatar'}
                    className="h-11 w-11 shrink-0 rounded-full object-cover object-top bg-[#F1F5F9] dark:bg-slate-800"
                  />
                  <div className="min-w-0 flex-1">
                    <DialogPrimitive.Title className="truncate text-[15.5px] leading-[21px] font-semibold text-[#111827] dark:text-slate-100">
                      {isSignedIn ? currentUser?.name : 'Guest Explorer'}
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="text-[13.5px] leading-[18px] font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
                      {isSignedIn ? 'View Profile' : 'Sign in to continue'}
                    </DialogPrimitive.Description>
                  </div>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.9}
                    className="shrink-0 text-[#94A3B8] dark:text-slate-500"
                  />
                </Link>

                {/* Compact Provider / Customer Role Switching Action Card */}
                <div className="px-4 pt-2 pb-3">
                  <button
                    type="button"
                    onClick={handleProviderSwitch}
                    className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#BFDBFE]/80 bg-[#EFF6FF]/75 px-3.5 py-2.5 text-left transition-colors hover:bg-[#EFF6FF] dark:border-[#1E3A8A]/60 dark:bg-[#1E3A8A]/20 dark:hover:bg-[#1E3A8A]/30 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white dark:bg-slate-900">
                        <GradientIcon
                          icon={
                            isProviderActive || hasRegisteredProvider ? ArrowLeftRight : Store
                          }
                          variant="primary"
                          size={19}
                          strokeWidth={1.9}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15.5px] font-semibold text-[#0F172A] dark:text-slate-100">
                          {isProviderActive
                            ? 'Switch to Customer'
                            : hasRegisteredProvider
                              ? 'Switch to Provider'
                              : 'Become a Provider'}
                        </p>
                        <p className="truncate text-[13.5px] font-normal text-[#475569] dark:text-slate-300">
                          {isProviderActive ? 'Explore food, rides & stays' : 'Share & earn'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={17}
                      strokeWidth={1.9}
                      className="shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]"
                    />
                  </button>
                </div>

                <div className="h-px bg-[#F1F5F9] dark:bg-slate-800" />

                {/* Scrollable Sectioned Navigation Lists */}
                <nav className="flex-1 overflow-y-auto py-2.5 no-scrollbar">
                  <div className="space-y-1">
                    <p className="px-5 pb-1 text-[13px] font-semibold uppercase tracking-[0.04em] text-[#475569] dark:text-slate-400">
                      Your Activity
                    </p>
                    {renderNavList(activityItems)}
                  </div>

                  <div className="my-2.5 h-px bg-[#F1F5F9] dark:bg-slate-800" />

                  <div className="space-y-1">
                    <p className="px-5 pb-1 text-[13px] font-semibold uppercase tracking-[0.04em] text-[#475569] dark:text-slate-400">
                      Preferences
                    </p>
                    {renderNavList(preferenceItems)}
                  </div>
                </nav>

                {/* Bottom Logout Footer */}
                <div
                  className={cn(
                    'border-t border-[#F1F5F9] px-2.5 pt-2 dark:border-slate-800',
                    isPhoneFrame
                      ? 'pb-[32px]'
                      : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
                  )}
                >
                  {!isSignedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        openAuthSheet(isProviderActive ? '/provider' : '/app');
                      }}
                      style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                      className="flex min-h-[46px] w-full items-center justify-center rounded-[12px] bg-[#1E3A8A] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
                    >
                      Sign in with Raahi
                    </button>
                  ) : confirmLogout ? (
                    <div className="space-y-2.5 px-3 py-1.5">
                      <p className="text-[13.5px] font-medium text-[#374151] dark:text-slate-300">
                        Sign out of this session?
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setConfirmLogout(false)}
                          className="min-h-[42px] rounded-[12px] bg-[#F1F5F9] text-[14px] font-semibold text-[#111827] hover:bg-[#E2E8F0] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="min-h-[42px] rounded-[12px] bg-[#DC2626] text-[14px] font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          Log out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(true)}
                      className="flex min-h-[46px] w-full items-center gap-3 rounded-[12px] px-3 text-left text-[15px] font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <LogOut size={20} strokeWidth={1.9} className="shrink-0 text-[#DC2626]" />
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
