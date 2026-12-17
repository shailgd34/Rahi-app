import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/Overlay';

interface GiveReviewModalsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  successOpen: boolean;
  onSuccessOpenChange: (open: boolean) => void;
  fixedListingTitle?: string;
  accentHex?: string;
  submitting?: boolean;
  onSubmit: (data: { listingTitle: string; rating: number; comment: string }) => Promise<void> | void;
}

export function GiveReviewModals({
  formOpen,
  onFormOpenChange,
  successOpen,
  onSuccessOpenChange,
  fixedListingTitle,
  accentHex = '#1E3A8A',
  submitting = false,
  onSubmit,
}: GiveReviewModalsProps) {
  const [listingTitle, setListingTitle] = useState(fixedListingTitle ?? '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveTitle = (fixedListingTitle ?? listingTitle).trim();

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixedListingTitle && effectiveTitle.length < 2) {
      setFormError('Please enter a service name.');
      return;
    }
    if (comment.trim().length < 5) {
      setFormError('Please write a short review (at least 5 characters).');
      return;
    }
    setFormError(null);
    await onSubmit({
      listingTitle: effectiveTitle || 'Service',
      rating,
      comment: comment.trim(),
    });
    if (!fixedListingTitle) setListingTitle('');
    setRating(5);
    setComment('');
    onFormOpenChange(false);
    onSuccessOpenChange(true);
  };

  return (
    <>
      <ModalDialog
        open={formOpen}
        onOpenChange={(open) => {
          onFormOpenChange(open);
          if (!open) setFormError(null);
        }}
        title="Give Review"
        description={fixedListingTitle ? `Rate your experience for ${fixedListingTitle}` : undefined}
      >
        <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-4">
          {!fixedListingTitle && (
            <TextField
              label="Service Name"
              value={listingTitle}
              onChange={(e) => setListingTitle(e.target.value)}
              placeholder="e.g. Homemade Veg Thali"
              required
            />
          )}

          <div>
            <p className="mb-2 text-[14px] font-medium text-[#111827]">Rating</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} stars`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#F5F6F8] transition-colors hover:bg-[#E2E8F0] cursor-pointer"
                >
                  <Star
                    size={20}
                    className={
                      star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#9CA3AF]'
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <TextAreaField
            label="Your Review"
            rows={3}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Share your experience..."
          />

          {formError && (
            <p role="alert" className="text-[14px] font-medium text-[#B91C1C]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => onFormOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              style={{ backgroundColor: accentHex, color: '#FFFFFF' }}
            >
              Submit Review
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Review Submitted Successfully Popup */}
      <ModalDialog open={successOpen} onOpenChange={onSuccessOpenChange} title="">
        <div className="flex flex-col items-center py-2 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#15803D]">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="mt-4 text-[18px] font-semibold text-[#111827]">
            Review submitted successfully
          </h3>
          <p className="mt-1.5 text-[14px] text-[#475569]">
            Thank you for sharing your feedback.
          </p>
          <Button
            fullWidth
            className="mt-5 min-h-[46px]"
            style={{ backgroundColor: accentHex, color: '#FFFFFF' }}
            onClick={() => onSuccessOpenChange(false)}
          >
            Done
          </Button>
        </div>
      </ModalDialog>
    </>
  );
}
