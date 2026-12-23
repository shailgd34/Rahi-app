import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle,
  FileText,
  Gear,
  ShieldCheck,
  SignOut,
  Users,
  Warning,
  XCircle,
} from '@phosphor-icons/react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePaymentStore, type QaPaymentOutcome } from '@/stores/usePaymentStore';
import { useUIStore } from '@/stores/useUIStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { PasswordField, TextField } from '@/components/ui/Input';
import { StatusIndicator, VerificationBadge } from '@/components/ui/Feedback';
import { Toaster } from '@/components/ui/Overlay';
import { cn } from '@/utils/cn';

type AdminTab =
  | 'overview'
  | 'verifications'
  | 'listings'
  | 'users'
  | 'payments'
  | 'reports'
  | 'config';

export function AdminPage({ exportTab }: { exportTab?: AdminTab } = {}) {
  const { isAdminAuthenticated, setAdminAuthenticated } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [passcode, setPasscode] = useState('RAHI-ADMIN-2026');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>(exportTab ?? 'overview');
  const [reviewNote, setReviewNote] = useState('');
  const [unlockFeeInput, setUnlockFeeInput] = useState('9');
  const [publishFeeInput, setPublishFeeInput] = useState('29');
  const qaSimulatedOutcome = usePaymentStore((s) => s.qaSimulatedOutcome);
  const setQaSimulatedOutcome = usePaymentStore((s) => s.setQaSimulatedOutcome);
  const walletBalanceMinor = usePaymentStore((s) => s.walletBalanceMinor);
  const setWalletBalanceMinor = usePaymentStore((s) => s.setWalletBalanceMinor);

  const verificationsQuery = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: () => rahiService.listAllVerificationRequests(),
    enabled: isAdminAuthenticated,
  });

  const listingsQuery = useQuery({
    queryKey: ['admin-listings'],
    queryFn: () => rahiService.listAllListingsForAdmin(),
    enabled: isAdminAuthenticated,
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => rahiService.listAllUsers(),
    enabled: isAdminAuthenticated,
  });

  const providersQuery = useQuery({
    queryKey: ['admin-providers'],
    queryFn: () => rahiService.listAllProviders(),
    enabled: isAdminAuthenticated,
  });

  const txQuery = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => rahiService.listAllTransactions(),
    enabled: isAdminAuthenticated,
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => rahiService.listReports(),
    enabled: isAdminAuthenticated,
  });

  const supportQuery = useQuery({
    queryKey: ['admin-support'],
    queryFn: () => rahiService.listSupportRequests(),
    enabled: isAdminAuthenticated,
  });

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
    enabled: isAdminAuthenticated,
  });

  const refreshAll = async () => {
    await queryClient.invalidateQueries();
  };

  if (!isAdminAuthenticated) {
    return (
      <main id="main-content" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
        <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-6 space-y-5 shadow-[var(--rahi-shadow-sm)]">
          <div className="flex justify-center">
            <BrandLogo variant="full" size="sm" />
          </div>
          <div>
            <span className="rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-amber-tint)] px-2.5 py-1 type-caption font-semibold text-[var(--rahi-amber-fg)]">
              Simulated Admin Access (Prototype Only)
            </span>
            <h1 className="mt-2 type-h2 text-[var(--rahi-fg)]">Rahi Operations Console</h1>
            <p className="mt-1 type-body text-[var(--rahi-fg-muted)]">
              Review mock verifications, listings, refunds, and reports. Demo passcode: <code>RAHI-ADMIN-2026</code>
            </p>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await rahiService.signInDemoAdmin(passcode);
              if (ok) {
                setAdminAuthenticated(true);
                setLoginError(null);
              } else {
                setLoginError('Invalid demo passcode. Use RAHI-ADMIN-2026.');
              }
            }}
            className="space-y-4"
          >
            <PasswordField
              label="Admin Passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              error={loginError ?? undefined}
            />
            <Button type="submit" fullWidth>
              Sign in to Admin Console
            </Button>
          </form>
          <div className="flex justify-between type-caption text-[var(--rahi-fg-muted)]">
            <Link to="/app" className="underline">
              Customer App
            </Link>
            <Link to="/screen-explorer" className="underline">
              Screen Explorer
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const verifications = verificationsQuery.data ?? [];
  const listings = listingsQuery.data ?? [];
  const transactions = txQuery.data ?? [];
  const reports = reportsQuery.data ?? [];
  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const pendingListings = listings.filter((l) => l.status === 'pending_review');

  return (
    <div className="min-h-dvh bg-[var(--rahi-surface)] text-[var(--rahi-fg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--rahi-border)] bg-[var(--rahi-canvas)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="compact" size="sm" />
            <span className="rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-surface-alt)] px-2.5 py-1 type-caption font-semibold text-[var(--rahi-action-primary)]">
              Admin Console
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/app">
              <Button size="sm" variant="secondary">
                Customer View
              </Button>
            </Link>
            <Button
              size="sm"
              variant="tertiary"
              onClick={() => setAdminAuthenticated(false)}
            >
              <SignOut className="h-4 w-4" />
              Lock
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Admin sections" className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'overview', label: 'Overview', icon: ShieldCheck },
              { id: 'verifications', label: `Verifications (${pendingVerifications.length})`, icon: FileText },
              { id: 'listings', label: `Moderation (${pendingListings.length})`, icon: CheckCircle },
              { id: 'users', label: 'Users & Providers', icon: Users },
              { id: 'payments', label: 'Payments & Refunds', icon: Gear },
              { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})`, icon: Warning },
              { id: 'config', label: 'Platform Config', icon: Gear },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-[var(--rahi-radius-badge)] px-3.5 py-2 type-caption font-semibold cursor-pointer text-left',
                  tab === item.id
                    ? 'bg-[var(--rahi-action-primary)] text-white'
                    : 'bg-[var(--rahi-canvas)] text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <main id="main-content" className="space-y-6">
          {tab === 'overview' && (
            <div className="space-y-5">
              <h1 className="type-h1">Operations Overview</h1>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  { label: 'Pending Verifications', value: pendingVerifications.length },
                  { label: 'Listings Pending Review', value: pendingListings.length },
                  { label: 'Active Listings', value: listings.filter((l) => l.status === 'active').length },
                  { label: 'Open Reports', value: reports.filter((r) => r.status === 'open').length },
                ].map((c) => (
                  <div key={c.label} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4">
                    <p className="type-caption text-[var(--rahi-fg-muted)]">{c.label}</p>
                    <p className="mt-1 type-h2">{c.value}</p>
                  </div>
                ))}
              </div>
              <p className="type-body text-[var(--rahi-fg-muted)]">
                Approving or rejecting verification requests and listings updates the shared mock service layer immediately for Customer Discovery and Provider Dashboards.
              </p>
            </div>
          )}

          {tab === 'verifications' && (
            <div className="space-y-4">
              <h1 className="type-h1">Verification Queue</h1>
              <TextField
                label="Optional reviewer note (applied to next decision)"
                placeholder="e.g. Mock documents verified"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
              <ul className="space-y-3">
                {verifications.map((req) => (
                  <li key={req.id} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="type-title">
                          {req.applicantName}{' '}
                          <span className="type-caption uppercase text-[var(--rahi-action-primary)]">
                            ({req.category})
                          </span>
                        </p>
                        <p className="type-caption text-[var(--rahi-fg-muted)]">
                          {req.businessName ? `${req.businessName} · ` : ''}
                          {req.addressSummary} · Submitted {formatDateTime(req.submittedAt, 'dd MMM, h:mm a')}
                        </p>
                      </div>
                      <VerificationBadge status={req.status} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {req.documents.map((d) => (
                        <span key={d.id} className="rounded-md bg-[var(--rahi-surface)] px-2.5 py-1 type-caption border border-[var(--rahi-border)]">
                          {d.label}: <strong>{d.fileName}</strong>
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={async () => {
                          await rahiService.reviewVerificationRequest(
                            req.id,
                            'approved',
                            reviewNote || 'Approved by demo administrator.',
                          );
                          await refreshAll();
                          addToast({ title: `Approved ${req.applicantName}`, variant: 'success' });
                        }}
                      >
                        <CheckCircle className="h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={async () => {
                          await rahiService.reviewVerificationRequest(
                            req.id,
                            'rejected',
                            reviewNote || 'Mock document unclear — please re-upload.',
                          );
                          await refreshAll();
                          addToast({ title: `Rejected ${req.applicantName}`, variant: 'warning' });
                        }}
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await rahiService.reviewVerificationRequest(
                            req.id,
                            'expired',
                            'Simulated annual verification expiry.',
                          );
                          await refreshAll();
                          addToast({ title: 'Marked expired', variant: 'default' });
                        }}
                      >
                        Expire
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'listings' && (
            <div className="space-y-4">
              <h1 className="type-h1">Listing Moderation</h1>
              <ul className="space-y-3">
                {listings.map((l) => (
                  <li key={l.id} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">{l.category}</span>
                        <StatusIndicator status={l.status} />
                      </div>
                      <p className="type-title truncate mt-1">{l.title}</p>
                      <p className="type-caption text-[var(--rahi-fg-muted)]">
                        {l.publicLocation.label} · {formatCurrencyMinor(l.priceMinor, l.currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button
                        size="sm"
                        onClick={async () => {
                          await rahiService.updateListingStatus(l.id, 'active');
                          await refreshAll();
                          addToast({ title: 'Listing approved and live', variant: 'success' });
                        }}
                      >
                        Approve Live
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={async () => {
                          await rahiService.updateListingStatus(
                            l.id,
                            'rejected',
                            'Please verify pricing and neighbourhood description.',
                          );
                          await refreshAll();
                          addToast({ title: 'Listing rejected', variant: 'warning' });
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-5">
              <h1 className="type-h1">Users & Providers</h1>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4">
                  <h2 className="type-title mb-3">Registered Users ({(usersQuery.data ?? []).length})</h2>
                  <ul className="divide-y divide-[var(--rahi-border)]">
                    {(usersQuery.data ?? []).map((u) => (
                      <li key={u.id} className="py-2.5">
                        <p className="type-body font-semibold">{u.name}</p>
                        <p className="type-caption text-[var(--rahi-fg-muted)]">
                          {u.phone || u.email} · Roles: {u.roles.join(', ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4">
                  <h2 className="type-title mb-3">Providers ({(providersQuery.data ?? []).length})</h2>
                  <ul className="divide-y divide-[var(--rahi-border)]">
                    {(providersQuery.data ?? []).map((p) => (
                      <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="type-body font-semibold">{p.displayName}</p>
                          <p className="type-caption text-[var(--rahi-fg-muted)]">
                            {p.city} · {p.categories.join(', ')}
                          </p>
                        </div>
                        <VerificationBadge status={p.verificationStatus} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-4">
              <h1 className="type-h1">Payments & Refund Requests</h1>
              <ul className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)]">
                {transactions.map((tx) => (
                  <li key={tx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="type-body font-semibold">
                        {tx.receiptNumber} · {tx.listingTitle}
                      </p>
                      <p className="type-caption text-[var(--rahi-fg-muted)]">
                        {tx.purpose} · {formatCurrencyMinor(tx.amountMinor)} · Status: <strong>{tx.status}</strong>
                      </p>
                      {tx.refundReason && (
                        <p className="type-caption text-[var(--rahi-amber-fg)]">Refund note: {tx.refundReason}</p>
                      )}
                    </div>
                    {tx.status === 'refund_requested' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={async () => {
                            await rahiService.resolveRefund(tx.id, true);
                            await refreshAll();
                            addToast({ title: 'Refund approved', variant: 'success' });
                          }}
                        >
                          Approve Refund
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await rahiService.resolveRefund(tx.id, false);
                            await refreshAll();
                          }}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-5">
              <h1 className="type-h1">Reports & Support Tickets</h1>
              <ul className="space-y-3">
                {reports.map((rep) => (
                  <li key={rep.id} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="type-title">{rep.targetLabel}</p>
                      <span className="type-caption font-semibold uppercase">{rep.status}</span>
                    </div>
                    <p className="type-body text-[var(--rahi-fg-muted)]">
                      <strong>{rep.reason}:</strong> {rep.details}
                    </p>
                    {rep.status === 'open' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={async () => {
                            await rahiService.resolveReport(rep.id, 'resolved', 'Reviewed by moderator');
                            await refreshAll();
                          }}
                        >
                          Mark Resolved
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await rahiService.resolveReport(rep.id, 'dismissed');
                            await refreshAll();
                          }}
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 space-y-3">
                <h2 className="type-title">Support Requests</h2>
                {(supportQuery.data ?? []).map((s) => (
                  <div key={s.id} className="border-t border-[var(--rahi-border)] pt-3 flex flex-col sm:flex-row justify-between gap-2">
                    <div>
                      <p className="type-body font-semibold">{s.subject} — {s.userName}</p>
                      <p className="type-caption text-[var(--rahi-fg-muted)]">{s.message}</p>
                    </div>
                    {s.status !== 'resolved' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await rahiService.replySupportRequest(
                            s.id,
                            'Thank you for reaching out. Your request has been reviewed in our demo console.',
                            'resolved',
                          );
                          await refreshAll();
                        }}
                      >
                        Send Demo Reply
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'config' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-4 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] p-5">
                <h1 className="type-h2">Platform Fee Configuration</h1>
                <p className="type-caption text-[var(--rahi-fg-muted)]">
                  Current unlock fee:{' '}
                  {formatCurrencyMinor(settingsQuery.data?.contactUnlockFeeMinor ?? 900)} · Publishing fee:{' '}
                  {formatCurrencyMinor(settingsQuery.data?.listingPublishFeeMinor ?? 2900)}
                </p>
                <TextField
                  label="Customer Contact Unlock Fee (₹)"
                  type="number"
                  value={unlockFeeInput}
                  onChange={(e) => setUnlockFeeInput(e.target.value)}
                />
                <TextField
                  label="Provider Publishing Fee (₹)"
                  type="number"
                  value={publishFeeInput}
                  onChange={(e) => setPublishFeeInput(e.target.value)}
                />
                <Button
                  onClick={async () => {
                    await rahiService.updateAppSettings({
                      contactUnlockFeeMinor: Math.max(100, Number(unlockFeeInput) * 100),
                      listingPublishFeeMinor: Math.max(100, Number(publishFeeInput) * 100),
                    });
                    await refreshAll();
                    addToast({ title: 'Platform fees updated', variant: 'success' });
                  }}
                >
                  Save Fee Configuration
                </Button>
              </div>

              <div className="space-y-4 rounded-[var(--rahi-radius-card)] border border-dashed border-[var(--rahi-border-strong)] bg-[var(--rahi-surface-elevated)] p-5">
                <div>
                  <h2 className="type-h2">Developer QA Payment Testing</h2>
                  <p className="mt-1 type-caption text-[var(--rahi-fg-muted)]">
                    Configure simulated checkout outcomes for testing without showing QA controls to customers.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="type-label text-[var(--rahi-fg)]">Next Payment Outcome</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'success', label: 'Success' },
                        { id: 'failed', label: 'Bank Failure' },
                        { id: 'pending', label: 'Pending State' },
                      ] as Array<{ id: QaPaymentOutcome; label: string }>
                    ).map((opt) => (
                      <Button
                        key={opt.id}
                        size="sm"
                        variant={qaSimulatedOutcome === opt.id ? 'primary' : 'secondary'}
                        onClick={() => {
                          setQaSimulatedOutcome(opt.id);
                          addToast({ title: `QA outcome set to ${opt.label}`, variant: 'default' });
                        }}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--rahi-divider)] pt-3">
                  <p className="type-label text-[var(--rahi-fg)]">
                    Rahi Wallet QA Balance ({formatCurrencyMinor(walletBalanceMinor)})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setWalletBalanceMinor(500);
                        addToast({ title: 'Wallet set to ₹5 (insufficient test)', variant: 'default' });
                      }}
                    >
                      Set ₹5 (Low Balance)
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setWalletBalanceMinor(25000);
                        addToast({ title: 'Wallet reset to ₹250', variant: 'default' });
                      }}
                    >
                      Reset ₹250
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      <Toaster />
    </div>
  );
}
