import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Flag, MessageSquareReply, Star } from 'lucide-react';
import type { ProviderReview } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Overlay';
import { TextAreaField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';

type ReviewsTabId = 'all' | 'empty';

const REVIEW_AVATARS = [
  '/assets/avatars/user-aarav.jpg',
  '/assets/providers/provider-sunita.jpg',
  '/assets/providers/provider-rohan.jpg',
];

function getCustomerAvatar(name: string, idx: number): string {
  const lower = name.toLowerCase();
  if (lower.includes('aditi') || lower.includes('sneha') || lower.includes('meera') || lower.includes('ananya')) {
    return '/assets/providers/provider-sunita.jpg';
  }
  if (lower.includes('pranav') || lower.includes('rohit') || lower.includes('rohan')) {
    return '/assets/providers/provider-rohan.jpg';
  }
  return REVIEW_AVATARS[idx % REVIEW_AVATARS.length]!;
}

const FALLBACK_SAMPLE_REVIEWS: ProviderReview[] = [
  {
    id: 'rev-preview-1',
    providerId: 'prv-preview',
    listingId: 'lst-preview-1',
    category: 'food',
    listingTitle: 'Homemade Meal',
    customerName: 'Aditi Kulkarni',
    rating: 5,
    comment: 'Prompt response, clean packaging and warm home-style food.',
    verifiedContact: true,
    createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
  },
  {
    id: 'rev-preview-2',
    providerId: 'prv-preview',
    listingId: 'lst-preview-2',
    category: 'food',
    listingTitle: 'Homemade Meal',
    customerName: 'Pranav Mehta',
    rating: 4.7,
    comment: 'Generous portion and punctual coordination for pickup.',
    verifiedContact: true,
    createdAt: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
  },
];

export function ProviderReviewsPage({
  exportTab = 'all',
  exportOverlay,
}: {
  exportTab?: ReviewsTabId;
  exportOverlay?: 'reply' | 'report';
} = {}) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ReviewsTabId>(exportTab);
  const [replyTarget, setReplyTarget] = useState<ProviderReview | null>(() =>
    exportOverlay === 'reply' ? FALLBACK_SAMPLE_REVIEWS[0]! : null,
  );
  const [replyText, setReplyText] = useState('');
  const [reportTarget, setReportTarget] = useState<ProviderReview | null>(() =>
    exportOverlay === 'report' ? FALLBACK_SAMPLE_REVIEWS[0]! : null,
  );
  const [reportReason, setReportReason] = useState('Abusive or irrelevant comment');
  const [submitting, setSubmitting] = useState(false);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const reviewsQuery = useQuery({
    queryKey: ['provider-reviews', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderReviews(provider.id) : []),
    enabled: Boolean(provider),
  });
  const storedReviews = useMemo(() => reviewsQuery.data ?? [], [reviewsQuery.data]);
  const reviews = storedReviews.length > 0 ? storedReviews : FALLBACK_SAMPLE_REVIEWS;

  const averageRating = useMemo(() => {
    if (provider && storedReviews.length > 0) {
      return provider.ratingAverage.toFixed(1);
    }
    const avg =
      reviews.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, reviews.length);
    return avg.toFixed(1);
  }, [provider, storedReviews.length, reviews]);

  const totalCount =
    provider && storedReviews.length > 0 ? Math.max(provider.reviewCount, storedReviews.length) : reviews.length;

  const breakdown = useMemo(() => {
    const counts = new Map<number, number>([
      [5, 0],
      [4, 0],
      [3, 0],
      [2, 0],
      [1, 0],
    ]);
    for (const r of reviews) {
      const bucket = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
    return [5, 4, 3, 2, 1].map((star) => {
      const count = counts.get(star) ?? 0;
      return {
        star,
        pct: reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0,
      };
    });
  }, [reviews]);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget || replyText.trim().length < 2) return;
    if (replyTarget.id.startsWith('rev-preview-')) {
      setReplyTarget(null);
      setReplyText('');
      addToast({ title: 'Sample review preview only', variant: 'default' });
      return;
    }
    setSubmitting(true);
    try {
      await rahiService.replyToProviderReview(replyTarget.id, replyText.trim());
      await queryClient.invalidateQueries({ queryKey: ['provider-reviews', provider?.id] });
      addToast({ title: 'Reply posted', variant: 'success' });
      setReplyTarget(null);
      setReplyText('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportReview = async () => {
    if (!reportTarget) return;
    if (reportTarget.id.startsWith('rev-preview-')) {
      setReportTarget(null);
      addToast({ title: 'Sample review preview only', variant: 'default' });
      return;
    }
    setSubmitting(true);
    try {
      await rahiService.reportProviderReview(reportTarget.id, reportReason);
      await queryClient.invalidateQueries({ queryKey: ['provider-reviews', provider?.id] });
      addToast({ title: 'Review flagged for moderation', variant: 'default' });
      setReportTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader variant="internal" title="Reviews" backTo="/provider/account" />

      {/* Clean Two-Tab Switcher */}
      <div className="bg-white px-4 shadow-[0_1px_0_#E5E7EB]">
        <div role="tablist" aria-label="Review states" className="mx-auto flex max-w-2xl gap-6">
          {(
            [
              { id: 'all', label: 'All Reviews' },
              { id: 'empty', label: 'Empty State' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative min-h-[44px] py-2.5 text-[14.5px] transition-colors cursor-pointer',
                  active ? 'font-semibold text-[#1E3A8A]' : 'font-medium text-[#475569] hover:text-[#111827]',
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'provider-reviews-tab-underline'}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#1E3A8A]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-5">
        <AnimatePresence mode="wait">
          {activeTab === 'all' ? (
            <motion.div
              key="all"
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="space-y-4"
            >
              {reviewsQuery.isLoading || providerQuery.isLoading ? (
                <SkeletonLoader className="h-44 rounded-[16px]" />
              ) : (
                <>
                  {/* Clean Review Summary Card */}
                  <section
                    aria-label="Rating summary"
                    className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]"
                  >
                    <div className="flex items-center gap-5">
                      <div className="shrink-0 space-y-1">
                        <p className="text-[36px] leading-[40px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                          {averageRating}
                        </p>
                        <div className="flex items-center gap-0.5" aria-label={`${averageRating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              size={14}
                              className={
                                n <= Math.round(Number(averageRating))
                                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                                  : 'fill-[#E5E7EB] text-[#E5E7EB]'
                              }
                            />
                          ))}
                        </div>
                        <p className="text-[14px] font-medium text-[#475569] tabular-nums">
                          {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
                        </p>
                      </div>

                      {/* Compact Horizontal Rating Breakdown */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {breakdown.map((row) => (
                          <div key={row.star} className="flex items-center gap-2 text-[14px]">
                            <span className="w-3 text-right font-medium text-[#475569] tabular-nums">
                              {row.star}
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F5F9]">
                              <div
                                className="h-full rounded-full bg-[#F59E0B]"
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Single White Surface for Individual Reviews with Subtle Dividers */}
                  <section
                    aria-label="Customer reviews"
                    className="overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)] divide-y divide-[#F1F5F9]"
                  >
                    {reviews.map((rev, idx) => {
                      const starsFilled = Math.min(5, Math.max(1, Math.round(rev.rating)));
                      return (
                        <article key={rev.id} className="p-4 space-y-2.5">
                          <div className="flex items-start gap-3">
                            <img
                              src={getCustomerAvatar(rev.customerName, idx)}
                              alt={rev.customerName}
                              className="h-10 w-10 shrink-0 rounded-full object-cover object-top bg-[#F1F5F9]"
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h2 className="truncate text-[16px] leading-[22px] font-bold text-[#111827]">
                                  {rev.customerName}
                                </h2>
                                <span className="shrink-0 text-[14px] text-[#374151] tabular-nums">
                                  {formatDateTime(rev.createdAt, 'dd MMM yyyy')}
                                </span>
                              </div>

                              <div className="mt-1 flex items-center gap-2">
                                <span
                                  className="inline-flex items-center gap-0.5"
                                  aria-label={`${rev.rating} stars`}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      size={13}
                                      className={
                                        n <= starsFilled
                                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                                          : 'fill-[#E5E7EB] text-[#E5E7EB]'
                                      }
                                    />
                                  ))}
                                </span>
                                <span className="truncate text-[14px] font-medium text-[#475569]">
                                  {rev.listingTitle}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p className="text-[14.5px] leading-[21px] font-normal text-[#374151]">
                            {rev.comment}
                          </p>

                          {rev.providerReply && (
                            <div className="rounded-[12px] bg-[#F8FAFC] p-3 text-[14px] text-[#374151]">
                              <p className="font-semibold text-[#111827]">Your Reply</p>
                              <p className="mt-0.5">{rev.providerReply}</p>
                            </div>
                          )}

                          {!rev.id.startsWith('rev-preview-') && (
                            <div className="flex items-center justify-between pt-0.5">
                              {!rev.providerReply ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyTarget(rev);
                                    setReplyText('');
                                  }}
                                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                                >
                                  <MessageSquareReply size={14} />
                                  Reply
                                </button>
                              ) : (
                                <span className="text-[14px] font-medium text-[#15803D]">
                                  Replied
                                </span>
                              )}

                              {rev.reportedReason ? (
                                <span className="text-[14px] text-[#374151]">
                                  Reported for review
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setReportTarget(rev)}
                                  className="inline-flex items-center gap-1 text-[14px] font-medium text-[#374151] hover:text-[#B91C1C] cursor-pointer"
                                >
                                  <Flag size={12.5} />
                                  Report
                                </button>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </section>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="flex min-h-[58dvh] flex-col items-center justify-center px-6 text-center"
            >
              <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-[#FEF3C7]/70 text-[#D97706]">
                <Star size={52} strokeWidth={1.6} />
              </div>
              <h2 className="text-[18px] font-bold text-[#111827]">
                No customer reviews yet
              </h2>
              <p className="mt-1.5 max-w-[260px] text-[14px] leading-[20px] text-[#475569]">
                Verified customer ratings and feedback for your services will appear here.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ModalDialog
        open={Boolean(replyTarget)}
        onOpenChange={(open) => !open && setReplyTarget(null)}
        title="Reply to review"
        description={
          replyTarget
            ? `Respond politely to ${replyTarget.customerName}. Ratings cannot be edited.`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleSubmitReply(e)} className="space-y-3 pt-2">
          <TextAreaField
            label="Your Reply"
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Thank you for your feedback..."
            required
          />
          <Button type="submit" fullWidth loading={submitting}>
            Post Reply
          </Button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(reportTarget)}
        onOpenChange={(open) => !open && setReportTarget(null)}
        title="Report review"
        description="Flag abusive, spam, or off-topic reviews for Rahi admin review."
      >
        <div className="space-y-3.5 pt-2">
          <SelectField
            label="Reason"
            value={reportReason}
            onValueChange={setReportReason}
            options={[
              { value: 'Abusive or irrelevant comment', label: 'Abusive or irrelevant comment' },
              { value: 'Fake or spam review', label: 'Fake or spam review' },
              { value: 'Contains private personal info', label: 'Contains private info' },
            ]}
          />
          <Button
            variant="destructive"
            fullWidth
            loading={submitting}
            onClick={() => void handleReportReview()}
          >
            Submit Report
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
