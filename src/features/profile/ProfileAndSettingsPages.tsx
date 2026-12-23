import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Bookmark,
  ChevronRight,
  CreditCard,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Settings,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { ProviderModeSwitchCard } from '@/components/shared/ProviderModeSwitchCard';
import { WalletCard } from '@/components/shared/WalletCard';
import { AppHeader } from '@/components/navigation/AppHeader';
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
                  {row.value && (
                    <span className="text-[15px] font-medium text-[#374151]">{row.value}</span>
                  )}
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

export function ProfilePage({ exportLogoutOpen = false }: { exportLogoutOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const queryClient = useQueryClient();

  const [logoutOpen, setLogoutOpen] = useState(exportLogoutOpen);

  const quickActions = [
    { to: '/app/saved', label: 'Saved', icon: Bookmark },
    { to: '/app/payments', label: 'Payments', icon: CreditCard },
    { to: '/app/messages', label: 'Chats', icon: MessageCircle },
  ];

  const activityRows: MenuRow[] = [
    { to: '/app/account/refer', label: 'Refer & Earn', value: 'Earn ₹100', icon: Gift },
    { to: '/app/account/contacts', label: 'Contact History', icon: KeyRound },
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
    { to: '/app/account/privacy', label: 'Privacy & Security', icon: ShieldCheck },
  ];

  const supportRows: MenuRow[] = [
    { to: '/app/account/support', label: 'Help & Support', icon: HelpCircle },
    { to: '/app/account/terms', label: 'Terms & Privacy', icon: FileText },
    { to: '/app/account/about', label: 'About Rahi', icon: Info },
  ];

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-32">
      {/* Header: Standardized Main Header "Account" + Settings gear */}
      <AppHeader
        variant="main"
        title="Account"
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

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        {/* 1. Profile Section */}
        <section>
          <Link
            to="/app/account/edit"
            className="flex items-center justify-between gap-3 rounded-[18px] bg-white p-4 shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)] active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <img
                src={currentUser?.avatarUrl || '/assets/avatars/user-aarav.jpg'}
                alt={currentUser?.name || 'Rahi User'}
                className="h-[58px] w-[58px] shrink-0 rounded-full object-cover object-top ring-2 ring-[#EFF6FF]"
              />
              <div className="min-w-0">
                <p className="font-heading truncate text-[20px] leading-[26px] font-bold text-[#111827]">
                  {currentUser?.name || 'Rahi Member'}
                </p>
                <p className="mt-0.5 truncate text-[14px] font-medium text-[#374151]">
                  {currentUser?.phone || currentUser?.email || 'View and edit profile'}
                </p>
              </div>
            </div>
            <span className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#EFF6FF] px-3 text-[14px] font-semibold text-[#1E3A8A]">
              <span>Edit</span>
              <ChevronRight size={15} strokeWidth={2.25} />
            </span>
          </Link>
        </section>

        {/* 2. Premium Rahi Wallet Card */}
        <WalletCard returnTo="/app/profile" transactionsTo="/app/payments" />

        {/* 3. Three Quick-Action Cards (Saved, Payments, Chats) */}
        <section aria-label="Quick actions" className="grid grid-cols-3 gap-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center gap-2 rounded-[18px] bg-white px-3 py-3.5 text-center shadow-[var(--rahi-shadow-card)] transition-all hover:shadow-[var(--rahi-shadow-md)] active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
                  <Icon size={20} strokeWidth={2} />
                </span>
                <span className="text-[15px] font-semibold text-[#111827]">{item.label}</span>
              </Link>
            );
          })}
        </section>

        {/* 4. Mode Switching Card */}
        <section>
          <ProviderModeSwitchCard mode="customer" />
        </section>

        {/* 5. Your Activity */}
        <GroupedMenuCard title="Your Activity" rows={activityRows} />

        {/* 6. Preferences */}
        <GroupedMenuCard title="Preferences" rows={preferenceRows} />

        {/* 7. Help & Support */}
        <GroupedMenuCard title="Help & Support" rows={supportRows} />

        {/* 8. Log Out */}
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
        description="Your saved addresses, bookmarks, and wallet balance remain on this device."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setLogoutOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              queryClient.clear();
              logout();
              navigate('/auth', { replace: true });
            }}
          >
            Confirm Log out
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}

export function SettingsPage() {
  const language = usePreferencesStore((s) => s.language);

  const rows: MenuRow[] = [
    { to: '/app/notifications/settings', label: 'Notifications', icon: Bell },
    {
      to: '/app/account/language',
      label: 'Language',
      value: language === 'hi' ? 'हिन्दी' : 'English',
      icon: Globe,
    },
    { to: '/app/account/privacy', label: 'Privacy & Security', icon: ShieldCheck },
    { to: '/app/account/support', label: 'Help & Support', icon: HelpCircle },
    { to: '/app/account/terms', label: 'Terms & Privacy', icon: FileText },
    { to: '/app/account/about', label: 'About Rahi', icon: Info },
  ];

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24">
      <AppHeader variant="internal" title="Settings" />
      <div className="mx-auto max-w-2xl px-4 pt-5">
        <GroupedMenuCard title="All Settings" rows={rows} />
      </div>
    </div>
  );
}
