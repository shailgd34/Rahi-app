import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Bell, MapPin, Microphone, Swap } from '@phosphor-icons/react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useUIStore } from '@/stores/useUIStore';
import { useVoiceStore } from '@/stores/useVoiceStore';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { cn } from '@/utils/cn';

interface ShellHeaderProps {
  mode: 'customer' | 'provider';
  unreadNotifications?: number;
  onSwitchRole?: () => void;
}

interface PageHeaderProps {
  variant: 'main' | 'internal';
  title: string;
  titleBadge?: React.ReactNode;
  rightSlot?: React.ReactNode;
  backTo?: string;
  onBack?: () => void;
  backLabel?: string;
  children?: React.ReactNode;
  className?: string;
}

export type AppHeaderProps = ShellHeaderProps | PageHeaderProps;

/**
 * Standard 44×44 circular icon action button matching the master Chats header geometry.
 */
export function HeaderIconButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer',
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * Reusable Rahi AppHeader supporting:
 * - Master mobile/internal page headers (`variant: 'main' | 'internal'`) derived from Chats header
 * - Responsive desktop/provider navigation bar (`mode: 'customer' | 'provider'`)
 */
export function AppHeader(props: AppHeaderProps) {
  if ('variant' in props) {
    return <StandardPageHeader {...props} />;
  }
  return <ShellNavHeader {...props} />;
}

function StandardPageHeader({
  variant,
  title,
  titleBadge,
  rightSlot,
  backTo,
  onBack,
  backLabel = 'Back',
  children,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate();
  const { isPhoneFrame } = useMobileFrame();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backTo) {
      navigate(backTo);
      return;
    }
    navigate(-1);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-20 bg-[var(--rahi-surface-elevated)] px-4 shadow-[0_1px_4px_rgba(15,23,42,0.05)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.4)]',
        isPhoneFrame
          ? 'py-2.5'
          : 'pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]',
        Boolean(children) && 'space-y-3 pb-3',
        className,
      )}
    >
      <div className="mx-auto flex min-h-[44px] max-w-2xl items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {variant === 'internal' && (
            <HeaderIconButton
              onClick={handleBack}
              aria-label={backLabel}
              className="-ml-2"
            >
              <ArrowLeft size={20} strokeWidth={2} />
            </HeaderIconButton>
          )}
          <h1 className="truncate text-[20px] leading-[26px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
            {title}
          </h1>
          {titleBadge && <div className="shrink-0">{titleBadge}</div>}
        </div>

        {rightSlot && <div className="flex shrink-0 items-center gap-1">{rightSlot}</div>}
      </div>

      {children && <div className="mx-auto max-w-2xl">{children}</div>}
    </header>
  );
}

function ShellNavHeader({
  mode,
  unreadNotifications = 0,
  onSwitchRole,
}: ShellHeaderProps) {
  const user = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const setLocationModalOpen = useUIStore((s) => s.setLocationModalOpen);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const openVoice = useVoiceStore((s) => s.openAssistant);
  const { isPhoneFrame } = useMobileFrame();

  const desktopLinks =
    mode === 'customer'
      ? [
          { to: '/app', label: 'Explore', end: true },
          { to: '/app/food', label: 'Food' },
          { to: '/app/ride', label: 'Ride' },
          { to: '/app/stay', label: 'Stay' },
          { to: '/app/saved', label: 'Saved' },
          { to: '/app/messages', label: 'Messages' },
        ]
      : [
          { to: '/provider', label: 'Dashboard', end: true },
          { to: '/provider/listings', label: 'Listings' },
          { to: '/provider/listings/create', label: 'Create Listing' },
          { to: '/provider/verification', label: 'Verification' },
          { to: '/provider/messages', label: 'Messages' },
        ];

  return (
    <header className="sticky top-0 z-30 bg-[var(--rahi-surface-elevated)]/95 shadow-[0_1px_4px_rgba(15,23,42,0.05)] backdrop-blur-sm safe-top">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={mode === 'customer' ? '/app' : '/provider'} aria-label="Rahi Home" className="shrink-0">
            <BrandLogo variant="icon-only" size="sm" />
          </Link>

          {mode === 'customer' ? (
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="inline-flex min-h-[38px] max-w-[190px] sm:max-w-[240px] items-center gap-1.5 rounded-[var(--rahi-radius-pill)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-3 py-1.5 text-left hover:border-[var(--rahi-border-strong)] cursor-pointer"
            >
              <MapPin className="h-4 w-4 text-[var(--rahi-action-primary)] shrink-0" weight="fill" />
              <span className="type-caption font-semibold text-[var(--rahi-fg)] truncate">
                {currentLocation.area}, {currentLocation.city}
              </span>
            </button>
          ) : (
            <span className="rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-amber-tint)] px-2.5 py-1 type-caption font-semibold text-[var(--rahi-amber-fg)]">
              Provider Mode
            </span>
          )}
        </div>

        <nav aria-label="Primary" className={cn('hidden items-center gap-1', !isPhoneFrame && 'md:flex')}>
          {desktopLinks.map((link) => {
            const isPublic =
              link.to === '/app' ||
              link.to === '/app/food' ||
              link.to === '/app/ride' ||
              link.to === '/app/stay' ||
              link.to === '/provider';

            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={(e) => {
                  if (!isPublic && (!isAuthenticated || !user)) {
                    e.preventDefault();
                    openAuthSheet(link.to);
                  }
                }}
                className={({ isActive }) =>
                  cn(
                    'rounded-[var(--rahi-radius-badge)] px-3 py-2 type-caption font-semibold transition-colors',
                    isActive
                      ? 'bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]'
                      : 'text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)]',
                  )
                }
              >
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          {onSwitchRole && user && !isPhoneFrame && (
            <button
              type="button"
              onClick={onSwitchRole}
              title={mode === 'customer' ? 'Switch to Provider Mode' : 'Switch to Customer Mode'}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--rahi-radius-pill)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-3 py-1.5 type-caption font-semibold text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface-alt)] cursor-pointer"
            >
              <Swap className="h-4 w-4 text-[var(--rahi-action-primary)]" />
              {mode === 'customer' ? 'Provider' : 'Customer'}
            </button>
          )}

          <button
            type="button"
            onClick={openVoice}
            aria-label="Open Rahi Voice Assistant"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-cyan-tint)] text-[var(--rahi-cyan-fg)] hover:opacity-90 cursor-pointer"
          >
            <Microphone className="h-5 w-5" weight="fill" />
          </button>

          <Link
            to="/app/notifications"
            onClick={(e) => {
              if (!isAuthenticated || !user) {
                e.preventDefault();
                openAuthSheet('/app/notifications');
              }
            }}
            aria-label={`Notifications (${unreadNotifications} unread)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--rahi-surface)] text-[var(--rahi-fg)]"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--rahi-error)] px-1 text-[10px] font-bold text-white">
                {unreadNotifications}
              </span>
            )}
          </Link>

          {!isPhoneFrame && (
            <Link
              to={mode === 'customer' ? '/app/profile' : '/provider/profile'}
              onClick={(e) => {
                if (!isAuthenticated || !user) {
                  e.preventDefault();
                  openAuthSheet(mode === 'customer' ? '/app/profile' : '/provider/account');
                }
              }}
              aria-label="Account profile"
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--rahi-action-primary)] text-xs font-bold text-white"
            >
              {user?.name?.slice(0, 2).toUpperCase() || 'GU'}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
