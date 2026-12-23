import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { animate, motion, useMotionValue } from 'motion/react';
import { Bell, CaretDown, MapPin, Wallet } from '@phosphor-icons/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Home,
  KeyRound,
  Menu,
  Plus,
  Star,
  Store,
  Utensils,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { BottomSheet } from '@/components/ui/Overlay';
import { SkeletonLoader, StatusIndicator } from '@/components/ui/Feedback';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { ProviderHeroCarousel } from './ProviderHeroCarousel';
import { GuestProviderPreviewSection } from './GuestProviderPreviewSection';
import { cn } from '@/utils/cn';

interface ProviderOutletCtx {
  onOpenProviderMenu?: () => void;
}

interface ProfileStep {
  id: string;
  label: string;
  completed: boolean;
  statusLabel: string;
  to: string;
  actionLabel: string;
}

function AnimatedCompletionValue({
  value,
  reducedMotion,
}: {
  value: number;
  reducedMotion: boolean;
}) {
  const [display, setDisplay] = useState(value);
  const motionVal = useMotionValue(value);

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reducedMotion, motionVal]);

  return <>{display}%</>;
}

function CharacterGreeting({
  prefix,
  highlight,
  reducedMotion,
}: {
  prefix: string;
  highlight: string;
  reducedMotion: boolean;
}) {
  const fullText = `${prefix}${highlight}`;
  if (reducedMotion) {
    return (
      <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.025em] text-[#111827]">
        {prefix}
        <span className="text-[#1E3A8A]">{highlight}</span>
      </h1>
    );
  }

  return (
    <h1
      aria-label={fullText}
      className="text-[28px] leading-[34px] font-extrabold tracking-[-0.025em] text-[#111827]"
    >
      {Array.from(fullText).map((ch, idx) => {
        const isHighlight = idx >= prefix.length;
        return (
          <motion.span
            key={`${idx}-${ch}`}
            aria-hidden="true"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.28,
              delay: idx * 0.024,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn('inline-block', isHighlight && 'text-[#1E3A8A]')}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </motion.span>
        );
      })}
    </h1>
  );
}

export function ProviderDashboardPage({
  exportCompletionSheetOpen = false,
}: {
  exportCompletionSheetOpen?: boolean;
} = {}) {
  const navigate = useNavigate();
  const outletCtx = useOutletContext<ProviderOutletCtx | undefined>();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isSignedIn = Boolean(isAuthenticated && currentUser);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { currentLocation } = useLocationStore();
  const setLocationModalOpen = useUIStore((s) => s.setLocationModalOpen);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const walletBalanceMinor = usePaymentStore((s) => s.walletBalanceMinor);
  const { isPhoneFrame } = useMobileFrame();

  const [completionSheetOpen, setCompletionSheetOpen] = useState(exportCompletionSheetOpen);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  const provider = providerQuery.data;

  const listingsQuery = useQuery({
    queryKey: ['provider-listings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderListings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listNotifications(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const reviewsQuery = useQuery({
    queryKey: ['provider-reviews', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderReviews(provider.id) : []),
    enabled: Boolean(provider),
  });

  const listings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);
  const notifications = notificationsQuery.data ?? [];
  const reviews = reviewsQuery.data ?? [];
  const vehicles = provider?.savedVehicles ?? [];

  const firstName =
    (provider?.displayName || currentUser?.name || 'Aarav').split(' ')[0] || 'Aarav';
  const walletBalance = Math.round(walletBalanceMinor / 100);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const verificationStatus = provider?.verificationStatus ?? 'unverified';
  const isInitialLoading =
    providerQuery.isLoading || (Boolean(provider) && listingsQuery.isLoading);
  const hasServices = listings.length > 0;
  const activeServicesCount = listings.filter((item) => item.status === 'active').length;
  const totalViewsCount = listings.reduce((sum, item) => sum + (item.viewCount ?? 0), 0);
  const totalUnlocksCount = listings.reduce((sum, item) => sum + (item.unlockCount ?? 0), 0);
  const totalSavesCount = listings.reduce((sum, item) => sum + (item.saveCount ?? 0), 0);
  const ratingValue = Number((provider?.ratingAverage ?? 5).toFixed(1));
  const firstListingAnalyticsTo = listings[0]
    ? `/provider/services/${listings[0].id}/analytics`
    : '/provider/services';

  const overviewCards = [
    {
      label: 'Active Services',
      value: activeServicesCount,
      icon: Store,
      iconBg: 'bg-[#EFF6FF]',
      iconColor: 'text-[#1E3A8A]',
      to: '/provider/services',
    },
    {
      label: 'Total Views',
      value: totalViewsCount,
      icon: Eye,
      iconBg: 'bg-[#F5F3FF]',
      iconColor: 'text-[#7C3AED]',
      to: firstListingAnalyticsTo,
    },
    {
      label: 'Contact Unlocks',
      value: totalUnlocksCount,
      icon: KeyRound,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#059669]',
      to: '/provider/payments',
    },
    {
      label: 'Saved Services',
      value: totalSavesCount,
      icon: Bookmark,
      iconBg: 'bg-[#FDF2F8]',
      iconColor: 'text-[#DB2777]',
      to: '/provider/services',
    },
  ];

  // Dynamic Profile Completion Calculation (no hardcoded percentage)
  const profileSteps = useMemo<ProfileStep[]>(() => {
    const mobileOrEmailDone = Boolean(currentUser?.phone || currentUser?.email);
    const hasNameAndPhoto = Boolean(
      (provider?.displayName || currentUser?.name) &&
        (provider?.avatarUrl || currentUser?.avatarUrl),
    );
    const identityApproved = verificationStatus === 'approved';
    const identityStatusText =
      verificationStatus === 'approved'
        ? 'Completed'
        : verificationStatus === 'pending'
          ? 'Under review'
          : verificationStatus === 'rejected' || verificationStatus === 'info_required'
            ? 'Action needed'
            : 'Pending';

    const steps: ProfileStep[] = [
      {
        id: 'contact-verified',
        label: 'Mobile or email verification',
        completed: mobileOrEmailDone,
        statusLabel: mobileOrEmailDone ? 'Completed' : 'Pending',
        to: '/provider/account/edit-profile',
        actionLabel: 'Update',
      },
      {
        id: 'profile-info',
        label: 'Profile details & photo',
        completed: hasNameAndPhoto,
        statusLabel: hasNameAndPhoto ? 'Completed' : 'Pending',
        to: '/provider/account/edit-profile',
        actionLabel: 'Add Photo',
      },
      {
        id: 'identity-kyc',
        label: 'Identity verification',
        completed: identityApproved,
        statusLabel: identityStatusText,
        to: '/provider/verification',
        actionLabel: verificationStatus === 'pending' ? 'Check Status' : 'Verify',
      },
    ];

    const offersRides =
      provider?.categories.includes('ride') ||
      listings.some((item) => item.category === 'ride');
    if (offersRides) {
      const hasVehicle = vehicles.length > 0;
      steps.push({
        id: 'vehicle-info',
        label: 'Vehicle details',
        completed: hasVehicle,
        statusLabel: hasVehicle ? 'Completed' : 'Pending',
        to: '/provider/account/vehicles',
        actionLabel: 'Add Vehicle',
      });
    }

    return steps;
  }, [currentUser, provider, verificationStatus, listings, vehicles.length]);

  const completedStepsCount = profileSteps.filter((s) => s.completed).length;
  const completionPct =
    profileSteps.length > 0
      ? Math.round((completedStepsCount / profileSteps.length) * 100)
      : 100;
  const allStepsCompleted = completedStepsCount === profileSteps.length;
  const nextPendingStep = profileSteps.find((s) => !s.completed);

  const handleGuestClickCapture: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (isSignedIn) return;
    const anchor = (e.target as HTMLElement | null)?.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '/provider') return;
    e.preventDefault();
    e.stopPropagation();
    openAuthSheet(href);
  };

  return (
    <div
      onClickCapture={handleGuestClickCapture}
      className={cn('relative min-h-full overflow-x-hidden bg-[#F5F6F8]', isPhoneFrame ? 'pb-32' : 'pb-14')}
    >
      {/* Seamless Top-Right Silk Wave & Ambient Mesh Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[230px] overflow-hidden"
      >
        <div
          style={{
            backgroundImage: [
              'radial-gradient(circle at 96% 4%, rgba(59, 130, 246, 0.04) 0%, rgba(147, 197, 253, 0.025) 38%, transparent 70%)',
            ].join(', '),
          }}
          className="absolute inset-0"
        />
        <motion.svg
          viewBox="0 0 393 210"
          fill="none"
          className="absolute inset-0 h-full w-full"
          animate={reducedMotion ? undefined : { y: [0, -3, 0], x: [0, 2, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Ultra-Soft Borderless Top-Right Wave Wash */}
          <path
            d="M150 -16 C198 54, 274 36, 326 88 C362 124, 384 134, 412 132 L412 -16 Z"
            fill="url(#providerSilkA)"
          />
          <path
            d="M214 -14 C252 38, 312 34, 356 76 C380 99, 396 106, 414 102 L414 -14 Z"
            fill="url(#providerSilkB)"
          />
          <defs>
            <linearGradient id="providerSilkA" x1="160" y1="0" x2="395" y2="132" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.02" />
              <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="providerSilkB" x1="220" y1="-10" x2="404" y2="105" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.015" />
              <stop offset="65%" stopColor="#60A5FA" stopOpacity="0.035" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.02" />
            </linearGradient>
          </defs>
        </motion.svg>
      </div>

      {/* 1. Seamless Top Header Floating Cleanly Over Ambient Top Wave */}
      <header
        className="relative z-20 flex items-center justify-between gap-2 bg-transparent px-4 pt-3 pb-2"
      >
        <div className="flex min-w-0 items-center gap-2">
          {outletCtx?.onOpenProviderMenu && (
            <button
              type="button"
              onClick={outletCtx.onOpenProviderMenu}
              aria-label="Open menu"
              className="inline-flex h-11 w-11 -ml-1.5 shrink-0 items-center justify-center rounded-full text-[#111827] hover:bg-black/5 cursor-pointer"
            >
              <Menu size={22} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            aria-label={`Change service location (${currentLocation.area}, ${currentLocation.city})`}
            className="flex min-w-0 flex-col items-start text-left cursor-pointer group"
          >
            <span className="inline-flex items-center gap-1 max-w-full">
              <MapPin className="h-4 w-4 shrink-0 text-[#F59E0B]" weight="fill" />
              <span className="truncate text-[15px] font-semibold leading-tight text-[#111827] group-hover:text-[#1E3A8A]">
                {currentLocation.area}
              </span>
              <CaretDown className="h-3.5 w-3.5 shrink-0 text-[#475569]" weight="bold" />
            </span>
            <span className="truncate pl-5 text-[14px] font-normal text-[#475569] max-w-[140px]">
              {currentLocation.city}, {currentLocation.state === 'Madhya Pradesh' ? 'MP' : currentLocation.state}
            </span>
          </button>
        </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSignedIn ? (
              <>
                <Link
                  to="/provider/wallet"
                  aria-label={`Rahi wallet balance ₹${walletBalance}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[14px] font-bold text-[#111827] shadow-[0_2px_6px_rgba(15,23,42,0.06)] hover:bg-[#F8FAFC]"
                >
                  <Wallet className="h-4 w-4 text-[#06B6D4]" weight="fill" />
                  <span>₹{walletBalance}</span>
                </Link>

                <Link
                  to="/provider/notifications"
                  aria-label={`Notifications (${unreadNotifications} unread)`}
                  className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#111827] hover:bg-black/5"
                >
                  <Bell className="h-5 w-5" weight="bold" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link
                  to="/provider/account"
                  aria-label="Account profile"
                  className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-[2.5px] shadow-xs transition-transform active:scale-95"
                >
                  <motion.span
                    aria-hidden="true"
                    animate={reducedMotion ? undefined : { rotate: 360 }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'conic-gradient(from 0deg, #06B6D4, #F59E0B, #1E3A8A, #06B6D4)',
                    }}
                  />
                  <span className="relative h-full w-full overflow-hidden rounded-full border-[1.5px] border-white bg-white">
                    <img
                      src={
                        provider?.avatarUrl ||
                        currentUser?.avatarUrl ||
                        '/assets/providers/provider-meera.jpg'
                      }
                      alt={provider?.displayName || currentUser?.name || 'Profile'}
                      className="h-full w-full object-cover object-top"
                    />
                  </span>
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthSheet('/provider')}
                  className="inline-flex min-h-[36px] items-center rounded-full bg-[#1E3A8A] px-3.5 py-1 text-[13.5px] font-semibold text-white shadow-[0_2px_8px_rgba(30,58,138,0.22)] hover:bg-[#172E6E] cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthSheet('/provider/account')}
                  aria-label="Guest avatar — sign in"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  <img
                    src="/assets/onboarding/3d-role-user.jpg"
                    alt="Guest avatar"
                    className="h-full w-full object-cover"
                  />
                </button>
              </>
            )}
          </div>
      </header>

      <div className="relative z-10 mx-auto max-w-2xl space-y-5 px-4 pt-2">
        {/* 2. Editorial Character-Animated Welcome Text Over Silk Wave */}
        <section aria-label="Welcome" className="space-y-1 pt-1">
          <p className="text-[14px] font-semibold tracking-[0.02em] text-[#1E3A8A]">
            {isSignedIn ? 'Welcome to Rahi' : 'Partner Preview'}
          </p>
          <CharacterGreeting
            prefix={isSignedIn ? 'Namaste, ' : 'Welcome, '}
            highlight={isSignedIn ? `${firstName}!` : 'Partner!'}
            reducedMotion={reducedMotion}
          />
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.35, delay: reducedMotion ? 0 : 0.28 }}
            className="text-[14px] font-medium text-[#475569]"
          >
            {isSignedIn
              ? 'Start sharing. Start earning.'
              : 'Preview sample listings and see how offering services works before signing in.'}
          </motion.p>
        </section>

        {/* 3. Four Compact Overview Cards (Authenticated Providers Only) */}
        {isSignedIn && (
          <section aria-label="Service overview statistics">
          <div className="grid grid-cols-2 gap-3">
            {overviewCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.24,
                    delay: reducedMotion ? 0 : idx * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                >
                  <Link
                    to={card.to}
                    className="flex min-h-[132px] flex-col justify-between rounded-[16px] bg-white p-[15px] shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] leading-[19px] font-medium text-[#475569]">
                        {card.label}
                      </p>
                      <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-[#94A3B8]" />
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-2">
                      <p className="text-[31px] leading-[34px] font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
                        {card.value}
                      </p>
                      <span
                        className={cn(
                          'flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full',
                          card.iconBg,
                          card.iconColor,
                        )}
                      >
                        <Icon size={36} strokeWidth={1.65} />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>
        )}

        {/* 4. Centre-Aligned Service Carousel (when empty) OR My Services List */}
        <section aria-labelledby="my-services-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="my-services-heading"
              className="text-[19px] leading-[26px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]"
            >
              {hasServices ? 'My Services' : 'Start earning with Raahi'}
            </h2>
            {hasServices && (
              <div className="flex items-center gap-3">
                <Link
                  to="/provider/services/new"
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#1E3A8A] px-3 text-[14px] font-semibold text-white hover:bg-[#1E40AF]"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>Add Service</span>
                </Link>
                <Link
                  to="/provider/services"
                  className="text-[14px] font-semibold text-[#1E3A8A] hover:underline"
                >
                  See All
                </Link>
              </div>
            )}
          </div>

          {isInitialLoading ? (
            <div className="space-y-3">
              <SkeletonLoader className="h-[248px] rounded-[22px]" />
            </div>
          ) : !hasServices ? (
            <>
              <ProviderHeroCarousel />
              {!isSignedIn && <GuestProviderPreviewSection />}
            </>
          ) : (
            <ul className="space-y-3">
              {listings.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/provider/services/${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-[18px] bg-white p-3.5 shadow-[var(--rahi-shadow-card)] hover:shadow-[var(--rahi-shadow-md)] transition-shadow"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="h-14 w-14 shrink-0 rounded-[12px] object-cover bg-[#F1F5F9]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-[#111827]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[14px] text-[#475569]">
                          {formatCurrencyMinor(item.priceMinor, item.currency, language)} · Exp{' '}
                          {formatDateTime(item.expiresAt, 'dd MMM', language)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusIndicator status={item.status} />
                      <span className="hidden sm:inline text-[14px] font-semibold text-[#1E3A8A]">
                        Manage
                      </span>
                      <ChevronRight size={18} className="text-[#475569]" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 3b. Platform-Wide Quick Service Cards + Ratings & Reviews (Shown Once Services Exist) */}
        {!isInitialLoading && hasServices && (
          <>
            <section aria-label="Add services across Rahi" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] leading-[22px] font-bold tracking-[-0.01em] text-[#111827]">
                  Offer across Rahi
                </h2>
                <Link
                  to="/provider/services/new"
                  className="text-[14px] font-semibold text-[#1E3A8A] hover:underline"
                >
                  All categories
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      label: 'Food',
                      to: '/provider/services/new/food',
                      icon: Utensils,
                      bg: 'bg-[#EFF6FF]',
                      color: 'text-[#1E3A8A]',
                    },
                    {
                      label: 'Ride',
                      to: '/provider/services/new/ride',
                      icon: Car,
                      bg: 'bg-[#F5F3FF]',
                      color: 'text-[#7C3AED]',
                    },
                    {
                      label: 'Stay',
                      to: '/provider/services/new/stay',
                      icon: Home,
                      bg: 'bg-[#FDF2F8]',
                      color: 'text-[#DB2777]',
                    },
                  ] as const
                ).map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.label}
                      to={cat.to}
                      className={cn(
                        'flex flex-col items-center justify-center gap-2 rounded-[16px] px-2.5 py-3.5 text-center shadow-[var(--rahi-shadow-card)] transition-transform active:scale-[0.98]',
                        cat.bg,
                      )}
                    >
                      <Icon size={20} strokeWidth={2} className={cat.color} />
                      <span className="text-[14px] font-semibold text-[#111827]">
                        + {cat.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Customer Ratings & Reviews Card on Homepage */}
            <section aria-labelledby="home-reviews-heading" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2
                  id="home-reviews-heading"
                  className="text-[17px] leading-[22px] font-bold tracking-[-0.01em] text-[#111827]"
                >
                  Ratings & Reviews
                </h2>
                <Link
                  to="/provider/account/reviews"
                  className="text-[14px] font-semibold text-[#1E3A8A] hover:underline"
                >
                  See All
                </Link>
              </div>

              <div className="rounded-[18px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star size={20} className="fill-[#F59E0B] text-[#F59E0B]" />
                    <span className="text-[22px] font-bold text-[#111827] tabular-nums">
                      {ratingValue}
                    </span>
                    <span className="text-[14px] text-[#475569] tabular-nums">
                      ({provider?.reviewCount ?? reviews.length} reviews)
                    </span>
                  </div>
                  <Link
                    to="/provider/account/reviews"
                    className="text-[14px] font-semibold text-[#1E3A8A] hover:underline"
                  >
                    Manage
                  </Link>
                </div>

                {reviews.length > 0 ? (
                  <ul className="divide-y divide-[#F1F5F9]">
                    {reviews.slice(0, 2).map((rev) => (
                      <li key={rev.id} className="py-2.5 first:pt-1 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[#111827]">
                            {rev.customerName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#111827] tabular-nums">
                            <Star size={13} className="fill-[#F59E0B] text-[#F59E0B]" />
                            {rev.rating}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[14px] leading-[20px] text-[#475569]">
                          {rev.comment}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[14px] text-[#475569]">
                    Customer ratings and feedback from your bookings will appear here.
                  </p>
                )}
              </div>
            </section>
          </>
        )}

        {/* 4. Compact Circular Profile Completion Strip Below My Services (Signed-In Providers Only) */}
        {isSignedIn && !isInitialLoading && !allStepsCompleted && nextPendingStep && (
          <motion.section
            aria-label="Profile completion"
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.25 }}
          >
            <motion.button
              type="button"
              onClick={() => setCompletionSheetOpen(true)}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              transition={{ duration: 0.12 }}
              className="flex w-full items-center justify-between gap-3.5 rounded-[18px] bg-white px-4 py-3.5 text-left shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)] cursor-pointer"
            >
              {/* Left Compact 52px Circular Progress Indicator */}
              <div className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
                <svg viewBox="0 0 52 52" className="h-[52px] w-[52px] -rotate-90" aria-hidden="true">
                  <circle
                    cx="26"
                    cy="26"
                    r="21.5"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="4"
                  />
                  <motion.circle
                    cx="26"
                    cy="26"
                    r="21.5"
                    fill="none"
                    stroke="#1E3A8A"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 21.5}
                    initial={false}
                    animate={{
                      strokeDashoffset: 2 * Math.PI * 21.5 * (1 - completionPct / 100),
                    }}
                    transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
                <span className="absolute text-[14px] font-semibold tabular-nums text-[#111827]">
                  <AnimatedCompletionValue value={completionPct} reducedMotion={reducedMotion} />
                </span>
              </div>

              {/* Center Title & Single Supporting Line */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] leading-[21px] font-semibold text-[#111827]">
                  Complete your profile
                </p>
                <p className="mt-0.5 truncate text-[14px] leading-[20px] text-[#475569]">
                  {nextPendingStep.label} {nextPendingStep.statusLabel.toLowerCase()} ·{' '}
                  {completedStepsCount}/{profileSteps.length}
                </p>
              </div>

              <ArrowRight size={18} className="shrink-0 text-[#1E3A8A]" />
            </motion.button>
          </motion.section>
        )}
      </div>

      {/* Profile Completion Checklist Sheet */}
      <BottomSheet
        open={completionSheetOpen}
        onOpenChange={setCompletionSheetOpen}
        title="Complete your profile"
        description={`${completionPct}% complete — finish pending steps to publish services live`}
      >
        <div className="space-y-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
            <motion.div
              initial={reducedMotion ? false : { width: 0 }}
              animate={{ width: `${completionPct}%` }}
              transition={{ duration: reducedMotion ? 0 : 0.45 }}
              className="h-full rounded-full bg-[#1E3A8A]"
            />
          </div>

          <ul className="space-y-2.5">
            {profileSteps.map((step) => (
              <li
                key={step.id}
                className="flex items-center justify-between gap-3 rounded-[14px] bg-[#F8FAFC] px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {step.completed ? (
                    <CheckCircle2 size={20} className="shrink-0 text-[#15803D]" />
                  ) : (
                    <Clock size={20} className="shrink-0 text-[#D97706]" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#111827]">{step.label}</p>
                    <p
                      className={cn(
                        'text-[14px] font-medium',
                        step.completed ? 'text-[#15803D]' : 'text-[#B45309]',
                      )}
                    >
                      {step.statusLabel}
                    </p>
                  </div>
                </div>

                {!step.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompletionSheetOpen(false);
                      if (!isSignedIn) {
                        openAuthSheet(step.to);
                        return;
                      }
                      navigate(step.to);
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center rounded-[10px] bg-[#1E3A8A] px-3 text-[14px] font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                  >
                    {step.actionLabel}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </BottomSheet>
    </div>
  );
}
