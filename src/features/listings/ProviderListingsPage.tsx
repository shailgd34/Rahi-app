import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Eye,
  KeyRound,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Store,
  Trash2,
} from 'lucide-react';
import type { Listing, ListingStatus } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { SkeletonLoader, StatusIndicator } from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { SAMPLE_PROVIDER_LISTINGS } from './sampleProviderListings';
import { cn } from '@/utils/cn';

const STATUS_TABS: Array<{ id: ListingStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'pending_review', label: 'Under Review' },
  { id: 'draft', label: 'Drafts' },
  { id: 'paused', label: 'Paused' },
  { id: 'expired', label: 'Expired' },
];

function formatPriceWithUnit(item: Listing, language: 'en' | 'hi'): string {
  const formatted = formatCurrencyMinor(item.priceMinor, item.currency, language);
  if (item.category === 'food') return `${formatted}/plate`;
  if (item.category === 'ride') return `${formatted}/seat`;
  if (item.category === 'stay') return `${formatted}/${item.billingPeriod || 'month'}`;
  return formatted;
}

export function ProviderListingsPage({
  exportTab = 'all',
  exportViewMode,
  exportMenuOpen = false,
  exportDeleteOpen = false,
}: {
  exportTab?: ListingStatus | 'all';
  exportViewMode?: 'populated' | 'empty';
  exportMenuOpen?: boolean;
  exportDeleteOpen?: boolean;
} = {}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();

  const isDevPreview = Boolean(
    (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV,
  );
  const [tab, setTab] = useState<ListingStatus | 'all'>(exportTab);
  const [devViewMode, setDevViewMode] = useState<'populated' | 'empty'>(
    exportViewMode ?? 'populated',
  );
  const [sampleOverrides, setSampleOverrides] = useState<
    Record<string, { status?: ListingStatus; deleted?: boolean }>
  >({});
  const [menuTarget, setMenuTarget] = useState<Listing | null>(() =>
    exportMenuOpen ? SAMPLE_PROVIDER_LISTINGS[0]! : null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(() =>
    exportDeleteOpen ? SAMPLE_PROVIDER_LISTINGS[0]! : null,
  );
  const [busy, setBusy] = useState(false);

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

  const realListings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);

  // Separate sample demo listings from real user listings; default populated in dev preview
  const sampleListings = useMemo(
    () =>
      SAMPLE_PROVIDER_LISTINGS.filter((item) => !sampleOverrides[item.id]?.deleted).map((item) => {
        const overrideStatus = sampleOverrides[item.id]?.status;
        return overrideStatus ? { ...item, status: overrideStatus } : item;
      }),
    [sampleOverrides],
  );

  const activeDataset: Listing[] = useMemo(() => {
    if (exportViewMode === 'empty') return [];
    if (exportViewMode === 'populated') {
      return realListings.length > 0 ? realListings : sampleListings;
    }
    if (isDevPreview && devViewMode === 'empty') return [];
    if (realListings.length > 0) return realListings;
    if (isDevPreview && devViewMode === 'populated') return sampleListings;
    return realListings;
  }, [exportViewMode, isDevPreview, devViewMode, realListings, sampleListings]);

  const filtered =
    tab === 'all' ? activeDataset : activeDataset.filter((listing) => listing.status === tab);

  const handleTogglePause = async (item: Listing) => {
    const nextStatus: ListingStatus = item.status === 'paused' ? 'active' : 'paused';
    if (item.id.startsWith('sample-')) {
      setSampleOverrides((prev) => ({
        ...prev,
        [item.id]: { ...prev[item.id], status: nextStatus },
      }));
      addToast({
        title: item.status === 'paused' ? 'Service resumed' : 'Service paused',
        variant: 'success',
      });
      setMenuTarget(null);
      return;
    }

    setBusy(true);
    try {
      await rahiService.updateListingStatus(item.id, nextStatus);
      await queryClient.invalidateQueries();
      addToast({
        title: item.status === 'paused' ? 'Service resumed' : 'Service paused',
        variant: 'success',
      });
      setMenuTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.id.startsWith('sample-')) {
      setSampleOverrides((prev) => ({
        ...prev,
        [deleteTarget.id]: { ...prev[deleteTarget.id], deleted: true },
      }));
      addToast({ title: 'Service deleted', variant: 'default' });
      setDeleteTarget(null);
      return;
    }

    setBusy(true);
    try {
      await rahiService.deleteListing(deleteTarget.id);
      await queryClient.invalidateQueries();
      addToast({ title: 'Service deleted', variant: 'default' });
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const isLoading = providerQuery.isLoading || (Boolean(provider) && listingsQuery.isLoading);

  return (
    <div className={cn('min-h-full bg-[#F5F6F8]', isPhoneFrame ? 'pb-28' : 'pb-12')}>
      <AppHeader
        variant="main"
        title="My Services"
        rightSlot={
          <Link
            to="/provider/services/new"
            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-[#1E3A8A] px-3 text-[14px] font-semibold text-white hover:bg-[#172D6E]"
          >
            <Plus size={16} />
            <span>Add</span>
          </Link>
        }
      />

      {/* Horizontal Filter Tabs */}
      <div className="bg-white px-4 py-2.5 shadow-[0_1px_0_#E5E7EB]">
        <div
          role="tablist"
          aria-label="Filter services by status"
          className="mx-auto flex max-w-3xl gap-2 overflow-x-auto no-scrollbar"
        >
          {STATUS_TABS.map((item) => {
            const selected = tab === item.id;
            const count =
              item.id === 'all'
                ? activeDataset.length
                : activeDataset.filter((l) => l.status === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer',
                  selected
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-[#F5F6F8] text-[#475569] hover:text-[#111827]',
                )}
              >
                <span>{item.label}</span>
                <span className={cn('text-[13px] tabular-nums', selected ? 'text-white/80' : 'text-[#374151]')}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Development-Only Populated / Empty State Toggle */}
      {isDevPreview && (
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-3">
          <span className="text-[14px] font-medium text-[#374151]">Dev Preview</span>
          <div className="inline-flex rounded-full bg-white p-0.5 shadow-2xs">
            {(
              [
                { id: 'populated', label: 'Populated' },
                { id: 'empty', label: 'Empty' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDevViewMode(opt.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-[14px] font-semibold transition-colors cursor-pointer',
                  devViewMode === opt.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'text-[#475569] hover:text-[#111827]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-4 pt-3.5">
        {isLoading && devViewMode !== 'populated' ? (
          <div className="space-y-3">
            <SkeletonLoader className="h-32 rounded-[16px]" />
            <SkeletonLoader className="h-32 rounded-[16px]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-[56dvh] flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#1E3A8A] shadow-[var(--rahi-shadow-card)]">
              <Store size={38} strokeWidth={1.65} />
            </div>
            <h2 className="text-[18px] font-bold text-[#111827]">No services yet</h2>
            <p className="mt-1 text-[14px] text-[#475569]">Add your first service.</p>
            <Button
              size="lg"
              onClick={() => navigate('/provider/services/new')}
              className="mt-5 min-h-[48px] bg-[#1E3A8A] px-6 text-white hover:bg-[#1E40AF]"
            >
              <Plus size={17} className="mr-1.5" />
              Add Service
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="rounded-[16px] bg-white p-[14px] shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)]"
              >
                <div className="flex items-start gap-3">
                  <Link to={`/provider/services/${item.id}`} className="shrink-0">
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="h-[74px] w-[74px] rounded-[12px] object-cover bg-[#F1F5F9]"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/provider/services/${item.id}`}
                        className="min-w-0 flex-1"
                      >
                        <h2 className="truncate text-[16px] leading-[22px] font-bold text-[#111827]">
                          {item.title}
                        </h2>
                      </Link>
                      <button
                        type="button"
                        aria-label={`More actions for ${item.title}`}
                        onClick={() => setMenuTarget(item)}
                        className="inline-flex h-8 w-8 -mr-1.5 -mt-1 shrink-0 items-center justify-center rounded-full text-[#475569] hover:bg-[#F1F5F9] hover:text-[#111827] cursor-pointer"
                      >
                        <MoreVertical size={18} />
                      </button>
                    </div>

                    <p className="text-[14px] font-semibold text-[#111827] tabular-nums">
                      {formatPriceWithUnit(item, language)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <StatusIndicator status={item.status} />
                      {item.status !== 'draft' && (
                        <span className="text-[14px] text-[#374151]">
                          {item.status === 'expired' ? 'Expired ' : 'Exp '}
                          {formatDateTime(item.expiresAt, 'dd MMM yyyy', language)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Compact Footer Metrics & Manage Service Action */}
                <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5 text-[14px]">
                  <div className="flex items-center gap-4 text-[#475569]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Eye size={14} className="text-[#475569]" />
                      {item.viewCount} views
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <KeyRound size={14} className="text-[#475569]" />
                      {item.unlockCount} unlocks
                    </span>
                  </div>
                  <Link
                    to={`/provider/services/${item.id}`}
                    className="inline-flex items-center gap-0.5 font-semibold text-[#1E3A8A] hover:underline"
                  >
                    <span>Manage Service</span>
                    <ChevronRight size={15} />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Three-Dot Action Sheet */}
      <BottomSheet
        open={Boolean(menuTarget)}
        onOpenChange={(open) => !open && setMenuTarget(null)}
        title={menuTarget?.title || 'Service Actions'}
      >
        {menuTarget && (
          <div className="divide-y divide-[#F1F5F9]">
            <button
              type="button"
              onClick={() => {
                const targetId = menuTarget.id;
                setMenuTarget(null);
                if (targetId.startsWith('sample-')) {
                  navigate(`/provider/services/${targetId}`);
                } else {
                  navigate(`/provider/services/${targetId}/edit`);
                }
              }}
              className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#111827] hover:text-[#1E3A8A] cursor-pointer"
            >
              <Pencil size={18} />
              <span>Edit Service</span>
            </button>

            {(menuTarget.status === 'active' || menuTarget.status === 'paused') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTogglePause(menuTarget)}
                className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#111827] hover:text-[#1E3A8A] cursor-pointer"
              >
                {menuTarget.status === 'paused' ? <Play size={18} /> : <Pause size={18} />}
                <span>{menuTarget.status === 'paused' ? 'Resume Service' : 'Pause Service'}</span>
              </button>
            )}

            {menuTarget.status !== 'draft' && (
              <button
                type="button"
                onClick={() => {
                  const targetId = menuTarget.id;
                  setMenuTarget(null);
                  navigate(`/provider/checkout/${targetId}?action=renew`);
                }}
                className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#111827] hover:text-[#1E3A8A] cursor-pointer"
              >
                <RefreshCw size={18} />
                <span>Renew Listing</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const target = menuTarget;
                setMenuTarget(null);
                setDeleteTarget(target);
              }}
              className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#DC2626] cursor-pointer"
            >
              <Trash2 size={18} />
              <span>Delete Service</span>
            </button>
          </div>
        )}
      </BottomSheet>

      {/* Delete Confirmation */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete service?"
        description="This permanently removes the listing. Payment receipts remain in Payment History."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            fullWidth
            loading={busy}
            onClick={() => void handleConfirmDelete()}
          >
            Delete Service
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
