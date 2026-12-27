import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  CalendarCheck,
  Car,
  ChevronRight,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Info,
  Landmark,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Star,
  Store,
  Wallet,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { cn } from '@/utils/cn';

interface MenuRow {
  to: string;
  label: string;
  value?: string;
  valueTone?: 'green' | 'amber' | 'neutral';
  icon: typeof Bell;
}

function GroupedMenuCard({ title, rows }: { title: string; rows: MenuRow[] }) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-[#111827] dark:text-slate-100">
        {title}
      </h2>
      <ul className="divide-y divide-[#EAECF0] overflow-hidden rounded-[14px] border border-[#E2E8F0]/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li key={`${row.to}-${row.label}`}>
              <Link
                to={row.to}
                className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 transition-colors"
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
                    <span
                      className={cn(
                        'text-[13.5px] font-medium',
                        row.valueTone === 'green'
                          ? 'text-[#15803D] dark:text-emerald-400'
                          : row.valueTone === 'amber'
                            ? 'text-[#B45309] dark:text-amber-300'
                            : 'text-[#475467] dark:text-slate-400',
                      )}
                    >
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

export function ProviderAccountPage({ exportLogoutOpen = false }: { exportLogoutOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { currentUser, switchRole, logout } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const queryClient = useQueryClient();
  const [logoutOpen, setLogoutOpen] = useState(exportLogoutOpen);
  const [withdrawSheetOpen, setWithdrawSheetOpen] = useState(false);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const walletQuery = useQuery({
    queryKey: ['provider-wallet', provider?.id],
    queryFn: () => (provider ? rahiService.getProviderWalletSummary(provider.id) : null),
    enabled: Boolean(provider?.id),
  });
  const pWallet = walletQuery.data;

  const quickActions = [
    { to: '/provider/bookings', label: 'Bookings', icon: CalendarCheck },
    { to: '/provider/services', label: 'Services', icon: Store },
    { to: '/provider/account/reviews', label: 'Reviews', icon: Star },
    { to: '/provider/messages', label: 'Chats', icon: MessageCircle },
  ];

  const reviewCountDisplay = provider?.reviewCount ?? 0;
  const hasReviews = reviewCountDisplay > 0 && (provider?.ratingAverage ?? 0) > 0;
  const ratingDisplay = hasReviews ? Number((provider?.ratingAverage ?? 0).toFixed(1)) : 0;

  const verificationLabel =
    provider?.verificationStatus === 'approved'
      ? 'Verified'
      : provider?.verificationStatus === 'pending' ||
          provider?.verificationStatus === 'info_required'
        ? 'Pending'
        : 'Not Started';

  const verificationTone: MenuRow['valueTone'] =
    verificationLabel === 'Verified'
      ? 'green'
      : verificationLabel === 'Pending'
        ? 'amber'
        : 'neutral';

  const availableEarningsMinor = pWallet?.availableBalanceMinor ?? 0;
  const pendingSettlementsMinor = pWallet?.pendingSettlementsMinor ?? 0;

  const businessRows: MenuRow[] = [
    {
      to: '/provider/verification',
      label: 'Identity Verification',
      value: verificationLabel,
      valueTone: verificationTone,
      icon: ShieldCheck,
    },
    { to: '/provider/wallet', label: 'Bank Account & Payouts', icon: Landmark },
    { to: '/provider/account/documents', label: 'My Documents', icon: FileText },
    {
      to: '/provider/account/vehicles',
      label: 'My Vehicles',
      value:
        provider?.savedVehicles && provider.savedVehicles.length > 0
          ? `${provider.savedVehicles.length}`
          : undefined,
      icon: Car,
    },
    { to: '/provider/account/reviews', label: 'Customer Reviews', icon: Star },
    { to: '/provider/account/refer', label: 'Refer & Earn', value: 'Earn ₹100', icon: Gift },
  ];

  const preferenceRows: MenuRow[] = [
    { to: '/provider/notifications/settings', label: 'Notifications', icon: Bell },
    {
      to: '/provider/account/language',
      label: 'Language',
      value: language === 'hi' ? 'हिन्दी' : 'English',
      icon: Globe,
    },
    { to: '/provider/account/privacy', label: 'Privacy & Security', icon: ShieldCheck },
  ];

  const supportRows: MenuRow[] = [
    { to: '/provider/account/support', label: 'Help & Support', icon: HelpCircle },
    { to: '/provider/account/terms', label: 'Terms & Privacy', icon: FileText },
    { to: '/provider/account/about', label: 'About Raahi', icon: Info },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-36 dark:bg-slate-950">
      <AppHeader variant="main" title="Account" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* Clean Simplified Profile Header Card */}
        <section className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E2E8F0]/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={
                provider?.avatarUrl ||
                currentUser?.avatarUrl ||
                '/assets/avatars/user-aarav.jpg'
              }
              alt={provider?.displayName || currentUser?.name || 'Provider'}
              className="h-14 w-14 shrink-0 rounded-full object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[19px] leading-[25px] font-semibold text-[#111827] dark:text-slate-100">
                {provider?.businessName || provider?.displayName || currentUser?.name || 'Partner'}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <Link
                  to="/provider/account/edit"
                  className="inline-flex items-center gap-0.5 text-[13.5px] font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
                >
                  Edit profile &amp; contact
                  <ChevronRight size={14} />
                </Link>
                {hasReviews && (
                  <Link
                    to="/provider/account/reviews"
                    className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#111827] dark:text-slate-100"
                  >
                    <Star size={13} className="fill-[#F59E0B] text-[#F59E0B]" />
                    <span className="tabular-nums">{ratingDisplay}</span>
                    <span className="font-normal text-[#475569] dark:text-slate-400">
                      ({reviewCountDisplay})
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Raahi Wallet — Earnings & Pending Settlements (Global Primary Blue) */}
        <section
          aria-label="Raahi Wallet"
          style={{
            backgroundColor: '#1E3A8A',
            backgroundImage: 'var(--raahi-primary-gradient)',
          }}
          className="rounded-[16px] p-5 text-white shadow-[0_2px_8px_rgba(30,58,138,0.18)] space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Wallet size={20} strokeWidth={1.8} className="shrink-0 text-white" />
              <span className="text-[15px] font-semibold text-white">Raahi Wallet</span>
            </div>

            <Link
              to="/provider/payments"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/14 px-3 text-[13px] font-medium text-white hover:bg-white/22"
            >
              <span>Transactions</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[13px] font-medium text-white/85">Available earnings</p>
              <p className="text-[30px] leading-[34px] font-semibold tracking-[-0.02em] text-white tabular-nums">
                {formatCurrencyMinor(availableEarningsMinor, 'INR', language)}
              </p>
              <p className="text-[12.5px] font-medium text-white/80 tabular-nums">
                Pending settlements:{' '}
                {formatCurrencyMinor(pendingSettlementsMinor, 'INR', language)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setWithdrawSheetOpen(true)}
              data-keep-light="true"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[13.5px] font-semibold text-[#1E3A8A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <ArrowUpRight size={16} strokeWidth={2.2} />
              <span>Withdraw</span>
            </button>
          </div>
        </section>

        {/* Quick Actions — 4 Distinct Icons */}
        <section aria-label="Quick actions" className="grid grid-cols-4 gap-2.5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center gap-2 rounded-[14px] border border-[#E2E8F0]/80 bg-white px-2 py-3 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/25"
                >
                  <GradientIcon icon={Icon} variant="primary" size={19} strokeWidth={1.9} />
                </span>
                <span className="text-[13px] font-medium text-[#111827] dark:text-slate-100">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </section>

        {/* Open Desktop Business Web Portal */}
        <section>
          <Link
            to="/business"
            className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#E2E8F0]/80 bg-white px-4 py-3.5 text-left transition-colors hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A]/25"
              >
                <GradientIcon icon={Store} variant="primary" size={18} strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Open Business Web Portal
                </p>
                <p className="text-[13px] text-[#475569] dark:text-slate-400">
                  Business Management · analytics &amp; operations
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#64748B] dark:text-slate-400" />
          </Link>
        </section>

        {/* Clear Switch to Customer Action */}
        <section>
          <button
            type="button"
            onClick={() => {
              switchRole('customer');
              navigate('/app');
            }}
            className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#E2E8F0]/80 bg-white px-4 py-3.5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A]/25"
              >
                <GradientIcon icon={ArrowLeftRight} variant="primary" size={18} strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Switch to Customer
                </p>
                <p className="text-[13px] text-[#475569] dark:text-slate-400">
                  Browse food, shared rides, and stays
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#64748B] dark:text-slate-400" />
          </button>
        </section>

        <GroupedMenuCard title="Business & Verification" rows={businessRows} />
        <GroupedMenuCard title="Preferences" rows={preferenceRows} />
        <GroupedMenuCard title="Help & Support" rows={supportRows} />

        {/* Logout */}
        <section className="pt-1">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border border-[#E2E8F0]/80 bg-white px-4 text-[15px] font-semibold text-[#DC2626] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:bg-[#FEF2F2] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut size={18} strokeWidth={1.85} />
            Log Out
          </button>
        </section>
      </div>

      {/* Withdraw / Payout Setup Bottom Sheet */}
      <BottomSheet
        open={withdrawSheetOpen}
        onOpenChange={setWithdrawSheetOpen}
        title="Withdraw Earnings"
        description="Settlement and bank payout setup"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[12px] bg-[#ECFDF5] p-3.5 dark:bg-emerald-950/40">
              <p className="text-[12.5px] font-medium text-[#065F46] dark:text-emerald-300">
                Available to withdraw
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                {formatCurrencyMinor(availableEarningsMinor, 'INR', language)}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#FFFBEB] p-3.5 dark:bg-amber-950/40">
              <p className="text-[12.5px] font-medium text-[#92400E] dark:text-amber-300">
                Pending settlement
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#B45309] tabular-nums dark:text-amber-400">
                {formatCurrencyMinor(pendingSettlementsMinor, 'INR', language)}
              </p>
            </div>
          </div>

          <div className="rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-3.5 text-[13.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
            Live bank transfers are not connected in this prototype yet. You can review your
            settlement ledger and payout records on the Wallet &amp; Settlements page.
          </div>

          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setWithdrawSheetOpen(false)}
            >
              Close
            </Button>
            <Button
              fullWidth
              onClick={() => {
                setWithdrawSheetOpen(false);
                navigate('/provider/wallet');
              }}
            >
              Open Payouts
            </Button>
          </div>
        </div>
      </BottomSheet>

      <ModalDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Log out?"
        description="Your listings, drafts, and verification status remain saved on this account."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setLogoutOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            fullWidth
            onClick={() => {
              logout();
              queryClient.clear();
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
