import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Eye, MessageSquare, Star, Unlock } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

type DateRangeFilter = '7d' | '30d' | 'all';

export function ServiceAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const [range, setRange] = useState<DateRangeFilter>('30d');

  const detailQuery = useQuery({
    queryKey: ['provider-analytics-listing', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  const provider = detailQuery.data?.provider;

  const reviewsQuery = useQuery({
    queryKey: ['provider-reviews', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderReviews(provider.id) : []),
    enabled: Boolean(provider),
  });

  const conversationsQuery = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listConversations(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Listing Performance" backTo={`/provider/services/${id}`} />
        <div className="mx-auto max-w-2xl px-4 pt-5 space-y-4">
          <SkeletonLoader className="h-40 rounded-[16px]" />
          <SkeletonLoader className="h-44 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Listing Performance" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState
            description="Could not load listing analytics."
            onRetry={() => void detailQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  const { listing } = detailQuery.data;
  const allListingReviews = (reviewsQuery.data ?? []).filter((r) => r.listingId === listing.id);
  const listingConvs = (conversationsQuery.data ?? []).filter((c) => c.listingId === listing.id);

  // Filter real reviews by selected window cleanly without inventing numbers
  const cutoffMs =
    range === '7d'
      ? Date.now() - 7 * 86400 * 1000
      : range === '30d'
        ? Date.now() - 30 * 86400 * 1000
        : 0;
  const filteredReviews = allListingReviews.filter(
    (r) => new Date(r.createdAt).getTime() >= cutoffMs,
  );

  // Use proportional window indicators only for all-time totals note
  const ratioNote =
    range === '7d'
      ? 'Cumulative counter shown below (hourly breakdown unavailable in demo mode).'
      : 'Totals recorded since listing went live.';

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader variant="internal" title="Listing Performance" backTo={`/provider/services/${listing.id}`} />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate text-[18px] font-bold text-[#111827]">{listing.title}</h2>
          <div className="flex shrink-0 gap-1 rounded-full bg-white p-1 shadow-[var(--rahi-shadow-card)]">
            {(
              [
                { id: '7d', label: '7d' },
                { id: '30d', label: '30d' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-[14px] font-semibold cursor-pointer',
                  range === opt.id ? 'bg-[#1E3A8A] text-white' : 'text-[#475569]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Real Activity Counters */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[14px] font-medium">Listing Views</span>
              <Eye size={18} className="text-[#1E3A8A]" />
            </div>
            <p className="mt-2 text-[26px] font-bold text-[#111827] tabular-nums">
              {listing.viewCount}
            </p>
          </div>

          <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[14px] font-medium">Contact Unlocks</span>
              <Unlock size={18} className="text-[#15803D]" />
            </div>
            <p className="mt-2 text-[26px] font-bold text-[#111827] tabular-nums">
              {listing.unlockCount}
            </p>
          </div>

          <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[14px] font-medium">Chat Enquiries</span>
              <MessageSquare size={18} className="text-[#1E3A8A]" />
            </div>
            <p className="mt-2 text-[26px] font-bold text-[#111827] tabular-nums">
              {listingConvs.length}
            </p>
          </div>

          <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[14px] font-medium">Saved by Users</span>
              <Bookmark size={18} className="text-amber-500" />
            </div>
            <p className="mt-2 text-[26px] font-bold text-[#111827] tabular-nums">
              {listing.saveCount}
            </p>
          </div>
        </section>

        <p className="px-1 text-[14px] text-[#374151]">{ratioNote}</p>

        {/* Customer Reviews for this Service */}
        <section className="space-y-3">
          <h3 className="text-[17px] font-semibold text-[#111827]">
            Customer Reviews ({filteredReviews.length})
          </h3>
          {filteredReviews.length === 0 ? (
            <div className="rounded-[16px] bg-white p-5 text-[14px] text-[#475569] shadow-[var(--rahi-shadow-card)]">
              No reviews recorded for this service in the selected period yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredReviews.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-semibold text-[#111827]">{rev.customerName}</p>
                    <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#111827]">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      {rev.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-[14px] text-[#374151]">{rev.comment}</p>
                  <p className="text-[14px] text-[#374151]">
                    {formatDateTime(rev.createdAt, 'dd MMM yyyy', language)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
