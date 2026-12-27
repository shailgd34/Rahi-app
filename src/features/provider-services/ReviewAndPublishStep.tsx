import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, MapPin, Pencil, Shield } from 'lucide-react';
import type { Listing, ProviderProfile, ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { PROVIDER_PLANS } from './providerPlans';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { ServicePreviewContent } from './ServicePreviewContent';
import { BottomSheet } from '@/components/ui/Overlay';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';

interface ReviewAndPublishStepProps {
  category: ServiceCategory;
  listing: Listing;
  provider: ProviderProfile | null | undefined;
  isVerified: boolean;
  actionType?: 'publish' | 'paid_edit';
  missingAllergens?: boolean;
  onFixAllergens?: () => void;
  onEditDetails: () => void;
}

export function ReviewAndPublishStep({
  category,
  listing,
  provider,
  isVerified,
  missingAllergens = false,
  onFixAllergens,
  onEditDetails,
}: ReviewAndPublishStepProps) {
  const [previewOpen, setPreviewOpen] = useState(false);

  const theme = SERVICE_THEMES[category];
  const plan = PROVIDER_PLANS[category];
  const sellingPrice = formatCurrencyMinor(listing.priceMinor, listing.currency, 'en');

  const keyDetails: string[] = [];
  if (listing.category === 'food') {
    keyDetails.push(listing.dietary.includes('non_veg') ? 'Non-Veg' : 'Veg');
    keyDetails.push(`${listing.availableServings} left`);
    if (listing.portionSize) keyDetails.push(listing.portionSize);
  } else if (listing.category === 'ride') {
    keyDetails.push(`${listing.origin.area} to ${listing.destination.city}`);
    keyDetails.push(formatDateTime(listing.departureAt, 'dd MMM · h:mm a', 'en'));
    keyDetails.push(`${listing.availableSeats} seats left`);
  } else if (listing.category === 'stay') {
    const typeMap: Record<string, string> = {
      private_room: 'Room',
      '1bhk': 'Flat',
      '2bhk': 'House',
      pg: 'PG',
    };
    keyDetails.push(typeMap[listing.propertyType] ?? 'Stay');
    keyDetails.push(
      `${sellingPrice}/${listing.billingPeriod === 'month' ? 'month' : 'night'}`,
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Compact Service Preview Card */}
      <section className="rounded-[18px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5">
        <div className="flex items-start gap-3.5">
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="h-[72px] w-[72px] shrink-0 rounded-[14px] bg-[#F1F5F9] object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-[16px] leading-[22px] font-semibold text-[#111827]">
                {listing.title}
              </p>
              <span className="shrink-0 text-[15px] font-bold text-[#111827] tabular-nums">
                {sellingPrice}
                {listing.category === 'stay'
                  ? `/${listing.billingPeriod === 'month' ? 'mo' : 'nt'}`
                  : listing.category === 'ride'
                    ? '/seat'
                    : ''}
              </span>
            </div>

            <p className="flex items-center gap-1 truncate text-[14px] text-[#475569]">
              <MapPin size={13} className="shrink-0" />
              <span className="truncate">
                {listing.publicLocation.area}, {listing.publicLocation.city}
              </span>
            </p>

            <p className="truncate text-[14px] font-medium text-[#374151]">
              {keyDetails.join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
          <button
            type="button"
            onClick={onEditDetails}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] px-2 text-[14px] font-semibold text-[#374151] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            style={{ color: theme.primaryHex }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] px-2 text-[14px] font-semibold hover:bg-[#F5F6F8] cursor-pointer"
          >
            <Eye size={15} />
            Preview Listing
          </button>
        </div>
      </section>

      {/* 2. Compact Inline Commission Earnings Row */}
      <CommissionPricingPreviewCard
        category={category}
        basePriceRupees={listing.priceMinor / 100}
      />

      {/* 3. Operational Schedule Summary (Free to publish — commission applies on confirmed bookings) */}
      <div className="flex items-center gap-2.5 rounded-[14px] bg-[#F8FAFC] px-3.5 py-3 text-[13.5px] text-[#475569]">
        <CheckCircle2 size={16} className="shrink-0 text-[#15803D]" />
        <span>
          Free to publish · Active for {plan.validityDays} days · Commission applies only on customer bookings.
        </span>
      </div>

      {/* 4. Food Allergen Missing Action */}
      {category === 'food' && missingAllergens && onFixAllergens && (
        <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#FEF2F2] px-4 py-3 text-[#991B1B]">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold">Allergens missing</p>
            <p className="text-[14px]">Confirm allergens in Food details first.</p>
          </div>
          <button
            type="button"
            onClick={onFixAllergens}
            className="shrink-0 rounded-[10px] bg-white px-3 py-2 text-[14px] font-semibold text-[#991B1B] shadow-2xs cursor-pointer"
          >
            Complete
          </button>
        </div>
      )}

      {/* 5. Verification Gate Notice */}
      {!isVerified && (
        <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#FFFBEB] px-4 py-3.5 text-[#92400E]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
              <Shield size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold">Verification required to publish</p>
              <p className="text-[13px] text-[#B45309]">
                Your draft saves safely. Complete verification to go live.
              </p>
            </div>
          </div>
          <Link
            to="/provider/register?step=2"
            className="shrink-0 rounded-[10px] bg-[#1E3A8A] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#1E40AF]"
          >
            Verify
          </Link>
        </div>
      )}

      {/* Full Customer Detail Preview Sheet */}
      <BottomSheet
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title="Listing Preview"
        description="How customers will see your listing"
      >
        <div className="overflow-hidden rounded-[16px] border border-[#E5E7EB]">
          <ServicePreviewContent listing={listing} provider={provider} />
        </div>
      </BottomSheet>
    </div>
  );
}
