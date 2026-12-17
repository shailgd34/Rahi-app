import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { GiveReviewModals } from '@/components/shared/GiveReviewModals';
import { AccountPageHeader } from './AccountPageHeader';

interface SubmittedReview {
  id: string;
  listingId: string;
  listingTitle: string;
  providerName: string;
  category: 'food' | 'ride' | 'stay';
  rating: number;
  date: string;
  comment: string;
}

const INITIAL_REVIEWS: SubmittedReview[] = [
  {
    id: 'my-rev-1',
    listingId: 'lst-food-1',
    listingTitle: 'Rajma Chawal',
    providerName: 'Meera Joshi',
    category: 'food',
    rating: 5,
    date: '12 Dec 2026',
    comment: 'Clean homemade taste, generous portion, and packed warm for pickup.',
  },
  {
    id: 'my-rev-2',
    listingId: 'lst-ride-1',
    listingTitle: 'Indore to Bhopal',
    providerName: 'Rohan Verma',
    category: 'ride',
    rating: 5,
    date: '08 Dec 2026',
    comment: 'Punctual departure from Vijay Nagar and smooth drive on the bypass.',
  },
];

export function MyReviewsPage() {
  const [reviews, setReviews] = useState<SubmittedReview[]>(INITIAL_REVIEWS);
  const [addOpen, setAddOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader
        title="My Reviews"
        rightSlot={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[40px] rounded-[8px] px-3 text-[14px] font-semibold text-[#1E3A8A] hover:bg-[#F5F6F8] cursor-pointer"
          >
            Give Review
          </button>
        }
      />

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-3">
        {reviews.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)]">
            <p className="text-[16px] font-semibold text-[#111827]">No reviews yet</p>
            <p className="mt-1 text-[14px] text-[#475569]">
              Your ratings and feedback on Food, Ride, and Stay listings will appear here.
            </p>
          </div>
        ) : (
          reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/app/listings/${rev.listingId}`}
                    className="text-[16px] font-semibold text-[#111827] hover:underline"
                  >
                    {rev.listingTitle}
                  </Link>
                  <p className="text-[14px] text-[#475569]">
                    {rev.providerName} · {rev.date}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-[8px] bg-[#F5F6F8] px-2.5 py-1 text-[14px] font-semibold text-[#111827]">
                  <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                  {rev.rating.toFixed(1)}
                </span>
              </div>

              <p className="text-[14px] leading-[21px] text-[#374151]">{rev.comment}</p>
            </article>
          ))
        )}
      </div>

      <GiveReviewModals
        formOpen={addOpen}
        onFormOpenChange={setAddOpen}
        successOpen={successOpen}
        onSuccessOpenChange={setSuccessOpen}
        onSubmit={({ listingTitle, rating, comment }) => {
          setReviews((prev) => [
            {
              id: `my-rev-${Date.now()}`,
              listingId: 'lst-food-1',
              listingTitle,
              providerName: 'Rahi Provider',
              category: 'food',
              rating,
              date: 'Today',
              comment,
            },
            ...prev,
          ]);
        }}
      />
    </div>
  );
}
