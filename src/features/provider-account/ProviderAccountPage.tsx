import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Car,
  ChevronRight,
  CreditCard,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ProviderModeSwitchCard } from '@/components/shared/ProviderModeSwitchCard';
import { WalletCard } from '@/components/shared/WalletCard';
import { Button } from '@/components/ui/Button';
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
      <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[#111827]">{title}</h2>
      <ul className="divide-y divide-[#E5E7EB]/80 overflow-hidden rounded-[18px] bg-white shadow-[var(--rahi-shadow-card)]">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li key={row.to}>
              <Link
                to={row.to}
                className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#111827]">
                    <Icon size={19} strokeWidth={1.85} />
                  </span>
                  <span className="truncate text-[16px] font-medium text-[#111827]">
                    {row.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {row.value && <span className="text-[15px] font-medium text-[#374151]">{row.value}</span>}
                  <ChevronRight size={18} className="text-[#475569]" />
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
  const { currentUser, logout } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const queryClient = useQueryClient();
  const [logoutOpen, setLogoutOpen] = useState(exportLogoutOpen);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const quickActions = [
    { to: '/provider/services', label: 'Services', icon: Store },
    { to: '/provider/account/reviews', label: 'Reviews', icon: Star },
    { to: '/provider/payments', label: 'Payments', icon: CreditCard },
    { to: '/provider/messages', label: 'Chats', icon: MessageCircle },
  ];

  const ratingDisplay = Number((provider?.ratingAverage ?? 5).toFixed(1));
  const reviewCountDisplay = provider?.reviewCount ?? 0;

  const businessRows: MenuRow[] = [
    {
      to: '/provider/verification',
      label: 'Identity Verification',
      value: provider?.verificationStatus === 'approved' ? 'Verified' : 'Status',
      icon: ShieldCheck,
    },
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
    { to: '/provider/account/about', label: 'About Rahi', icon: Info },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-28">
      <AppHeader variant="main" title="Account" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        {/* Profile Header Card */}
        <section className="flex items-center justify-between gap-3 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={provider?.avatarUrl || currentUser?.avatarUrl || '/assets/providers/provider-meera.jpg'}
              alt={provider?.displayName || currentUser?.name || 'Provider'}
              className="h-14 w-14 shrink-0 rounded-full object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[20px] leading-[26px] font-semibold text-[#111827]">
                {provider?.businessName || provider?.displayName || currentUser?.name || 'Provider'}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <Link
                  to="/provider/account/edit"
                  className="inline-flex items-center gap-1 text-[14px] font-medium text-[#1E3A8A] hover:underline"
                >
                  Edit profile & contact
                  <ChevronRight size={15} />
                </Link>
                <Link
                  to="/provider/account/reviews"
                  className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#111827] hover:text-[#1E3A8A]"
                >
                  <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                  <span className="tabular-nums">{ratingDisplay}</span>
                  <span className="font-normal text-[#475569]">({reviewCountDisplay})</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Wallet Card */}
        <WalletCard returnTo="/provider/account" transactionsTo="/provider/payments" />

        {/* Quick Actions */}
        <section aria-label="Quick actions" className="grid grid-cols-4 gap-2.5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center gap-2 rounded-[18px] bg-white px-2 py-3.5 text-center shadow-[var(--rahi-shadow-card)] transition-all hover:shadow-[var(--rahi-shadow-md)] active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
                  <Icon size={20} strokeWidth={2} />
                </span>
                <span className="text-[14px] font-semibold text-[#111827]">{item.label}</span>
              </Link>
            );
          })}
        </section>

        {/* Mode Switching Card */}
        <section>
          <ProviderModeSwitchCard mode="provider" />
        </section>

        <GroupedMenuCard title="Business & Verification" rows={businessRows} />
        <GroupedMenuCard title="Preferences" rows={preferenceRows} />
        <GroupedMenuCard title="Help & Support" rows={supportRows} />

        {/* Logout */}
        <section className="pt-1">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-white px-4 text-[15px] font-semibold text-[#DC2626] shadow-[var(--rahi-shadow-card)] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <LogOut size={20} strokeWidth={1.75} />
            Log Out
          </button>
        </section>
      </div>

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
