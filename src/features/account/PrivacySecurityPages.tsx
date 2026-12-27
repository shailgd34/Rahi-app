import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  ChevronRight,
  FileText,
  KeyRound,
  Laptop,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { useUIStore } from '@/stores/useUIStore';
import { AccountPageHeader } from './AccountPageHeader';
import { Button } from '@/components/ui/Button';
import { CheckboxField } from '@/components/ui/Controls';
import { ModalDialog } from '@/components/ui/Overlay';
import { SkeletonLoader } from '@/components/ui/Feedback';

function maskPhone(phone?: string): string {
  if (!phone) return 'Not added';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `+91 ••••• •${digits.slice(-4)}`;
}

function maskEmail(email?: string): string {
  if (!email) return 'Not added';
  const [userPart, domain] = email.split('@');
  if (!userPart || !domain) return '••••';
  return `${userPart.slice(0, 2)}••••@${domain}`;
}

function ShieldLockIllustration() {
  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="36" cy="36" r="32" fill="#FFFFFF" fillOpacity="0.86" />
      <path
        d="M36 16L52 22.5V34.5C52 44.5 45.2 53.2 36 56.5C26.8 53.2 20 44.5 20 34.5V22.5L36 16Z"
        stroke="#1E3A8A"
        strokeWidth="2.8"
        strokeLinejoin="round"
        fill="#DBEAFE"
      />
      <rect x="29.5" y="33.5" width="13" height="10" rx="2.5" fill="#1E3A8A" />
      <path
        d="M32 33.5V30.5C32 28.3 33.8 26.5 36 26.5C38.2 26.5 40 28.3 40 30.5V33.5"
        stroke="#1E3A8A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PrivacySecurityPage() {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const { currentUser } = useAuthStore();
  const conversationsQuery = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listConversations(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });
  const blockedCount = (conversationsQuery.data ?? []).filter((c) => c.isBlocked).length;

  const privacyRows = [
    {
      to: `${basePrefix}/account/privacy/contact`,
      label: 'Contact Privacy',
      icon: Lock,
    },
    {
      to: `${basePrefix}/account/privacy/location`,
      label: 'Location Access',
      icon: MapPin,
    },
    {
      to: `${basePrefix}/account/privacy/blocked`,
      label: 'Blocked Users',
      meta: blockedCount > 0 ? `${blockedCount}` : undefined,
      icon: Ban,
    },
  ];

  const securityRows = [
    {
      to: `${basePrefix}/account/privacy/login`,
      label: 'Login Details',
      meta: currentUser?.phone ? maskPhone(currentUser.phone) : undefined,
      icon: Smartphone,
    },
    {
      to: `${basePrefix}/account/terms`,
      label: 'Privacy Policy',
      icon: FileText,
    },
    {
      to: `${basePrefix}/account/privacy/devices`,
      label: 'Manage Devices',
      meta: '1 active',
      icon: Laptop,
    },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Privacy & Security" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        {/* 1. Privacy Overview Banner */}
        <section
          aria-label="Privacy overview"
          style={{
            backgroundColor: '#EEF4FF',
            backgroundImage: [
              'radial-gradient(circle at 88% 22%, rgba(147, 197, 253, 0.5) 0%, transparent 52%)',
              'radial-gradient(circle at 12% 82%, rgba(219, 234, 254, 0.72) 0%, transparent 56%)',
              'linear-gradient(135deg, #F5F9FF 0%, #E0ECFF 100%)',
            ].join(', '),
          }}
          className="flex items-center justify-between gap-4 rounded-[20px] p-5 shadow-[var(--rahi-shadow-card)]"
        >
          <div className="min-w-0">
            <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.015em] text-[#111827]">
              Your privacy matters
            </h2>
            <p className="mt-1 text-[14px] leading-[20px] text-[#475569]">
              Manage your personal information and account access.
            </p>
          </div>
          <ShieldLockIllustration />
        </section>

        {/* 2. Privacy Settings */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-[17px] leading-[22px] font-bold text-[#111827]">
            Privacy Settings
          </h2>
          <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            {privacyRows.map((row) => {
              const Icon = row.icon;
              return (
                <li key={row.to}>
                  <Link
                    to={row.to}
                    className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Icon size={22} strokeWidth={1.75} className="shrink-0 text-[#111827]" />
                      <span className="truncate text-[15px] font-medium text-[#111827]">
                        {row.label}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {row.meta && <span className="text-[14px] text-[#475569]">{row.meta}</span>}
                      <ChevronRight size={18} className="text-[#475569]" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 3. Account Security */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-[17px] leading-[22px] font-bold text-[#111827]">
            Account Security
          </h2>
          <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            {securityRows.map((row) => {
              const Icon = row.icon;
              return (
                <li key={row.to}>
                  <Link
                    to={row.to}
                    className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Icon size={22} strokeWidth={1.75} className="shrink-0 text-[#111827]" />
                      <span className="truncate text-[15px] font-medium text-[#111827]">
                        {row.label}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {row.meta && (
                        <span className="text-[14px] text-[#475569] tabular-nums">{row.meta}</span>
                      )}
                      <ChevronRight size={18} className="text-[#475569]" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 4. Subtle Account Deletion Row */}
        <section>
          <Link
            to={`${basePrefix}/account/privacy/delete`}
            className="flex min-h-[54px] items-center justify-between gap-3 rounded-[16px] bg-white px-4 py-3 shadow-[var(--rahi-shadow-card)] hover:bg-[#FEF2F2] transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Trash2 size={20} strokeWidth={1.75} className="shrink-0 text-[#B91C1C]" />
              <span className="text-[15px] font-medium text-[#B91C1C]">Delete Account</span>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#475569]" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export function ContactPrivacyPage() {
  const bookedIds = usePaymentStore((s) => s.bookedListingIds);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Contact & Booking Privacy" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4">
          <div className="flex items-start gap-3">
            <Lock size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#1E3A8A]" />
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Protected before booking
              </h2>
              <p className="mt-1 text-[14px] leading-[21px] text-[#475569]">
                Listings only show the general neighbourhood. Phone numbers, OTP/QR codes, and exact addresses stay protected until a confirmed booking. Active bookings: {bookedIds.length}.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-[#E5E7EB] pt-4">
            <KeyRound size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#15803D]" />
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">Booking-protected details</h2>
              <p className="mt-1 text-[14px] leading-[21px] text-[#475569]">
                Once a booking is confirmed, you can view exact addresses, OTP/QR codes, call, or chat anytime from My Bookings.
              </p>
            </div>
          </div>
        </section>

        <Link
          to="/app/bookings"
          className="flex min-h-[54px] items-center justify-between gap-3 rounded-[16px] bg-white px-4 py-3 shadow-[var(--rahi-shadow-card)] hover:bg-[#F8FAFC]"
        >
          <span className="text-[15px] font-medium text-[#111827]">
            Active &amp; past bookings ({bookedIds.length})
          </span>
          <ChevronRight size={18} className="text-[#475569]" />
        </Link>
      </div>
    </div>
  );
}

export function LocationPrivacyPage() {
  const { currentLocation, searchRadiusKm } = useLocationStore();
  const setLocationModalOpen = useUIStore((s) => s.setLocationModalOpen);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Location Access" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
          <div className="flex items-start gap-3">
            <MapPin size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#1E3A8A]" />
            <div>
              <p className="text-[16px] font-semibold text-[#111827]">Active discovery area</p>
              <p className="mt-1 text-[14px] text-[#475569]">
                {currentLocation.label} · {searchRadiusKm} km search radius
              </p>
            </div>
          </div>

          <p className="border-t border-[#E5E7EB] pt-3 text-[14px] leading-[21px] text-[#475569]">
            Rahi uses your chosen area only to sort nearby Food, Travel, and Stay listings. Your exact address is never shared publicly.
          </p>
        </section>

        <Button
          fullWidth
          size="lg"
          onClick={() => setLocationModalOpen(true)}
          className="min-h-[52px]"
        >
          Change Location
        </Button>
      </div>
    </div>
  );
}

export function BlockedUsersPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const convsQuery = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listConversations(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const blockedConvs = (convsQuery.data ?? []).filter((c) => c.isBlocked);

  const handleUnblock = async (convId: string) => {
    if (!currentUser) return;
    await rahiService.toggleConversationBlock(convId, currentUser.id);
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({ title: 'User unblocked', variant: 'success' });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Blocked Users" />

      <div className="mx-auto max-w-2xl px-4 pt-5">
        {convsQuery.isLoading ? (
          <SkeletonLoader className="h-36 rounded-[16px]" />
        ) : blockedConvs.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)] space-y-2">
            <Ban size={28} strokeWidth={1.75} className="mx-auto text-[#475569]" />
            <h2 className="text-[16px] font-bold text-[#111827]">No blocked users</h2>
            <p className="text-[14px] text-[#475569]">
              Users you block in Chat appear here if you wish to unblock them later.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            {blockedConvs.map((conv) => (
              <li key={conv.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {conv.participantAvatar ? (
                    <img
                      src={conv.participantAvatar}
                      alt={conv.participantName}
                      className="h-11 w-11 shrink-0 rounded-full object-cover object-top"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-[14px] font-semibold text-[#111827]">
                      {conv.participantName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#111827]">
                      {conv.participantName}
                    </p>
                    <p className="truncate text-[14px] text-[#475569]">{conv.listingTitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleUnblock(conv.id)}
                  className="min-h-[40px] shrink-0 rounded-[10px] bg-[#F5F6F8] px-3.5 text-[14px] font-semibold text-[#1E3A8A] hover:bg-[#E5E7EB] cursor-pointer"
                >
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function LoginDetailsPage() {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Login Details" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <Phone size={20} strokeWidth={1.75} className="text-[#475569]" />
              <span className="text-[14px] font-medium text-[#475569]">Mobile number</span>
            </div>
            <span className="text-[15px] font-semibold text-[#111827] tabular-nums">
              {maskPhone(currentUser?.phone)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <UserCheck size={20} strokeWidth={1.75} className="text-[#475569]" />
              <span className="text-[14px] font-medium text-[#475569]">Email address</span>
            </div>
            <span className="text-[15px] font-semibold text-[#111827]">
              {maskEmail(currentUser?.email)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <ShieldCheck size={20} strokeWidth={1.75} className="text-[#475569]" />
              <span className="text-[14px] font-medium text-[#475569]">Active mode</span>
            </div>
            <span className="text-[15px] font-semibold capitalize text-[#111827]">
              {currentUser?.activeRole ?? 'customer'}
            </span>
          </div>
        </section>

        <Link
          to={`${basePrefix}/account/edit`}
          className="inline-flex min-h-[52px] w-full items-center justify-center rounded-[12px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-4 text-[15px] font-semibold text-white hover:opacity-95"
        >
          Update Profile Details
        </Link>
      </div>
    </div>
  );
}

export function ManageDevicesPage({ exportConfirmOpen = false }: { exportConfirmOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const queryClient = useQueryClient();
  const [confirmSignOut, setConfirmSignOut] = useState(exportConfirmOpen);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Manage Devices" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <Laptop size={22} strokeWidth={1.75} className="shrink-0 text-[#1E3A8A]" />
              <div>
                <p className="text-[15px] font-semibold text-[#111827]">Current device</p>
                <p className="text-[14px] text-[#15803D] font-medium">Active now</p>
              </div>
            </div>
          </div>
        </section>

        <Button
          variant="secondary"
          fullWidth
          size="lg"
          onClick={() => setConfirmSignOut(true)}
          className="min-h-[52px]"
        >
          Sign Out of This Device
        </Button>
      </div>

      <ModalDialog
        open={confirmSignOut}
        onOpenChange={setConfirmSignOut}
        title="Sign out of this device?"
        description="You can sign back in anytime with OTP."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmSignOut(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setConfirmSignOut(false);
              queryClient.clear();
              logout();
              navigate('/auth', { replace: true });
            }}
          >
            Sign Out
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}

export function DeleteAccountPage({ exportDialogOpen = false }: { exportDialogOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [confirmed, setConfirmed] = useState(exportDialogOpen);
  const [dialogOpen, setDialogOpen] = useState(exportDialogOpen);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Delete Account" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="rounded-[16px] bg-white p-5 shadow-[var(--rahi-shadow-card)] space-y-3">
          <h2 className="text-[17px] font-bold text-[#111827]">Before you delete your account</h2>
          <ul className="list-disc space-y-2 pl-5 text-[14px] leading-[21px] text-[#475569]">
            <li>Your saved addresses, bookmarks, and chat history on this device will be removed.</li>
            <li>Unlocked contacts and wallet balance in this prototype session will be cleared.</li>
            <li>If you only need a break, you can sign out instead of deleting your account.</li>
          </ul>
        </section>

        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
          <CheckboxField
            label="I understand that deleting my account clears my saved Rahi data."
            checked={confirmed}
            onCheckedChange={setConfirmed}
          />
        </section>

        <Button
          variant="destructive"
          fullWidth
          size="lg"
          disabled={!confirmed}
          onClick={() => setDialogOpen(true)}
          className="min-h-[52px]"
        >
          Delete Account
        </Button>
      </div>

      <ModalDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Confirm account deletion"
        description="This permanently clears your local Rahi session and data."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setDialogOpen(false);
              queryClient.clear();
              logout();
              addToast({ title: 'Account deleted (Demo)', variant: 'default' });
              navigate('/auth', { replace: true });
            }}
          >
            Confirm Delete
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
