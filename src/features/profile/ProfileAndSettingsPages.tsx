import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Bell,
  Bookmark,
  CalendarCheck,
  ChevronRight,
  CreditCard,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  MapPin,
  MessageCircle,
  Palette,
  Settings,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { maskPhoneNumber } from '@/utils/format';
import { WalletCard } from '@/components/shared/WalletCard';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { ModalDialog } from '@/components/ui/Overlay';

interface MenuRow {
  to: string;
  label: string;
  value?: string;
  icon: typeof Bell;
}

function GroupedMenuCard({ title, rows }: { title: string; rows: MenuRow[] }) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-[#111827] dark:text-slate-100">
        {title}
      </h2>
      <ul className="divide-y divide-[#EAECF0] overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li key={`${row.to}-${row.label}`}>
              <Link
                to={row.to}
                className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-[#93C5FD]">
                    <Icon size={18} strokeWidth={1.85} />
                  </span>
                  <span className="truncate text-[15px] font-medium text-[#111827] dark:text-slate-100">
                    {row.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {row.value && (
                    <span className="text-[13.5px] font-medium text-[#475467] dark:text-slate-400">
                      {row.value}
                    </span>
                  )}
                  <ChevronRight size={17} className="text-[#64748B] dark:text-slate-400" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ProfilePage({ exportLogoutOpen = false }: { exportLogoutOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { currentUser, switchRole, logout } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const theme = usePreferencesStore((s) => s.theme);
  const queryClient = useQueryClient();

  const [logoutOpen, setLogoutOpen] = useState(exportLogoutOpen);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser?.id),
  });

  const referralQuery = useQuery({
    queryKey: ['referral-summary', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getReferralSummary(currentUser.id) : null),
    enabled: Boolean(currentUser?.id),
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

  const maskedContact = currentUser?.phone
    ? maskPhoneNumber(currentUser.phone)
    : currentUser?.email || 'Add contact details';

  const appearanceLabel =
    theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'System';

  const quickActions = [
    { to: '/app/bookings', label: 'Bookings', icon: CalendarCheck },
    { to: '/app/saved', label: 'Saved', icon: Bookmark },
    { to: '/app/payments', label: 'Payments', icon: CreditCard },
    { to: '/app/messages', label: 'Chats', icon: MessageCircle },
  ];

  const activityRows: MenuRow[] = [
    {
      to: '/app/account/refer',
      label: 'Refer & Earn',
      value: referralRewardLabel,
      icon: Gift,
    },
    { to: '/app/account/reviews', label: 'My Reviews', icon: Star },
    { to: '/app/account/addresses', label: 'Saved Addresses', icon: MapPin },
  ];

  const preferenceRows: MenuRow[] = [
    { to: '/app/notifications/settings', label: 'Notifications', icon: Bell },
    {
      to: '/app/account/language',
      label: 'Language',
      value: language === 'hi' ? 'हिन्दी' : 'English',
      icon: Globe,
    },
    {
      to: '/app/account/appearance',
      label: 'Appearance',
      value: appearanceLabel,
      icon: Palette,
    },
    { to: '/app/account/privacy', label: 'Privacy & Security', icon: ShieldCheck },
  ];

  const supportRows: MenuRow[] = [
    { to: '/app/account/support', label: 'Help & Support', icon: HelpCircle },
    { to: '/app/account/terms', label: 'Terms & Privacy', icon: FileText },
    { to: '/app/account/about', label: 'About Raahi', icon: Info },
  ];

  const handleProviderAction = () => {
    switchRole('provider');
    navigate(hasRegisteredProvider ? '/provider' : '/provider/register');
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-[max(2.5rem,env(safe-area-inset-bottom))] dark:bg-slate-950">
      {/* Header: Account with Back to Home navigation + Settings gear */}
      <AppHeader
        variant="internal"
        title="Account"
        backTo="/app"
        backLabel="Back to home"
        rightSlot={
          <Link
            to="/app/settings"
            aria-label="Account settings"
            className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)]"
          >
            <Settings size={21} strokeWidth={2} />
          </Link>
        }
      />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* 1. Simplified Profile Header Card (aligned with Provider Account) */}
        <section className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={currentUser?.avatarUrl || '/assets/avatars/user-aarav.jpg'}
              alt={currentUser?.name || 'Raahi Member'}
              className="h-14 w-14 shrink-0 rounded-full object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[19px] leading-[25px] font-semibold text-[#111827] dark:text-slate-100">
                {currentUser?.name || 'Raahi Member'}
              </p>
              <p className="mt-0.5 truncate text-[13.5px] font-medium text-[#475569] tabular-nums dark:text-slate-400">
                {maskedContact}
              </p>
            </div>
          </div>

          <Link
            to="/app/account/edit"
            className="inline-flex min-h-[36px] shrink-0 items-center gap-0.5 text-[13.5px] font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
          >
            <span>Edit Profile</span>
            <ChevronRight size={15} strokeWidth={2.1} />
          </Link>
        </section>

        {/* 2. Compact Raahi Wallet Card */}
        <WalletCard returnTo="/app/profile" transactionsTo="/app/payments" />

        {/* 3. Quick-Action Tiles (CalendarCheck Bookings, Saved, Payments, Chats) */}
        <section aria-label="Quick actions" className="grid grid-cols-4 gap-2.5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="service-card flex flex-col items-center justify-center gap-2 rounded-[14px] border border-[#E5E7EB] bg-white px-2 py-3 text-center hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-blue-950/60">
                  <GradientIcon icon={Icon} variant="primary" size={19} strokeWidth={1.9} />
                </span>
                <span className="text-[13px] font-medium text-[#111827] dark:text-slate-100">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </section>

        {/* 4. Clear Provider Switching / Onboarding Action */}
        <section>
          <button
            type="button"
            onClick={handleProviderAction}
            className="service-card flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#E5E7EB] bg-white px-4 py-3.5 text-left hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-blue-950/60">
                <GradientIcon
                  icon={hasRegisteredProvider ? ArrowLeftRight : Store}
                  variant="primary"
                  size={18}
                  strokeWidth={1.9}
                />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  {hasRegisteredProvider ? 'Switch to Provider' : 'Become a Provider'}
                </p>
                <p className="text-[13px] text-[#475569] dark:text-slate-400">
                  Share services and start earning.
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#64748B] dark:text-slate-400" />
          </button>
        </section>

        {/* 5. Rewards & Activity */}
        <GroupedMenuCard title="Rewards & Activity" rows={activityRows} />

        {/* 6. Preferences */}
        <GroupedMenuCard title="Preferences" rows={preferenceRows} />

        {/* 7. Help & Support */}
        <GroupedMenuCard title="Help & Support" rows={supportRows} />

        {/* 8. Log Out */}
        <section className="pt-1">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="service-card flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border border-[#E5E7EB] bg-white px-4 text-[15px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut size={18} strokeWidth={1.85} />
            Log Out
          </button>
        </section>
      </div>

      <ModalDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Log out?"
        description="Your saved addresses, bookmarks, and wallet balance remain on this device."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setLogoutOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            fullWidth
            onClick={() => {
              queryClient.clear();
              logout();
              navigate('/auth', { replace: true });
            }}
          >
            Log Out
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}

export function SettingsPage() {
  const language = usePreferencesStore((s) => s.language);
  const theme = usePreferencesStore((s) => s.theme);

  const rows: MenuRow[] = [
    { to: '/app/notifications/settings', label: 'Notifications', icon: Bell },
    {
      to: '/app/account/language',
      label: 'Language',
      value: language === 'hi' ? 'हिन्दी' : 'English',
      icon: Globe,
    },
    {
      to: '/app/account/appearance',
      label: 'Appearance',
      value: theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'System',
      icon: Palette,
    },
    { to: '/app/account/privacy', label: 'Privacy & Security', icon: ShieldCheck },
    { to: '/app/account/support', label: 'Help & Support', icon: HelpCircle },
    { to: '/app/account/terms', label: 'Terms & Privacy', icon: FileText },
    { to: '/app/account/about', label: 'About Raahi', icon: Info },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16 dark:bg-slate-950">
      <AppHeader variant="internal" title="Settings" />
      <div className="mx-auto max-w-2xl px-4 pt-5">
        <GroupedMenuCard title="All Settings" rows={rows} />
      </div>
    </div>
  );
}
