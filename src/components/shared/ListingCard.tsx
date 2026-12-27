import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkSimple,
  Car,
  Clock,
  ForkKnife,
  House,
  MapPin,
  ShieldCheck,
  SpeakerHigh,
  Star,
} from '@phosphor-icons/react';
import type { DiscoveryListingResult } from '@/services/interfaces';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { formatCurrencyMinor, formatDateTime, formatDistanceKm } from '@/utils/format';
import { getFoodDisplayPriceRange } from '@/utils/pricing';
import { speakText, stopSpeaking } from '@/utils/speech';
import { cn } from '@/utils/cn';

interface ListingCardProps {
  item: DiscoveryListingResult;
  isSaved: boolean;
  onToggleSave: (listingId: string) => void;
  layout?: 'vertical' | 'compact' | 'carousel' | 'grid2' | 'rideFull' | 'rideHorizontal' | 'sideImage';
}

export function ListingCard({
  item,
  isSaved,
  onToggleSave,
  layout = 'vertical',
}: ListingCardProps) {
  const { listing, provider, distanceKm, hasActiveBooking, pricing } = item;
  const language = usePreferencesStore((s) => s.language);
  const a11y = usePreferencesStore((s) => s.accessibility);
  const longPressTimer = useRef<number | null>(null);

  const CategoryIcon =
    listing.category === 'food' ? ForkKnife : listing.category === 'ride' ? Car : House;

  const customerUnitMinor = pricing?.customerUnitPriceMinor ?? listing.priceMinor;
  const foodPriceRange =
    listing.category === 'food' ? getFoodDisplayPriceRange(listing) : null;
  const priceLabel =
    foodPriceRange && foodPriceRange.hasDifferentPrices
      ? `From ${formatCurrencyMinor(foodPriceRange.minMinor, listing.currency, language)}`
      : formatCurrencyMinor(
          foodPriceRange ? foodPriceRange.minMinor : customerUnitMinor,
          listing.currency,
          language,
        );
  const priceSuffix =
    listing.category === 'stay'
      ? `/${listing.billingPeriod === 'month' ? (language === 'hi' ? 'माह' : 'mo') : language === 'hi' ? 'रात' : 'night'}`
      : listing.category === 'ride'
        ? language === 'hi'
          ? ' / सीट'
          : ' / seat'
        : '';

  const availabilityText =
    listing.category === 'food'
      ? `${listing.availableServings} left`
      : listing.category === 'ride'
        ? layout === 'rideFull'
          ? `${listing.availableSeats} seats left`
          : `${listing.availableSeats} seats`
        : 'Available';

  const cardSurfaceClass =
    'service-card group overflow-hidden rounded-[14px] border border-[#E5E7EB]/85 bg-[var(--rahi-surface-elevated)] dark:border-slate-800 [&:has(:focus-visible)]:ring-2 [&:has(:focus-visible)]:ring-[#1E3A8A] [&:has(:focus-visible)]:ring-offset-2';

  const saveButtonClass =
    'inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/90 text-[#111827] backdrop-blur-md transition-colors duration-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] cursor-pointer';

  const summarySpeech = `${listing.title}. ${priceLabel}${priceSuffix}. ${listing.publicLocation.label}, ${formatDistanceKm(distanceKm, language)}.`;

  const startLongPress = () => {
    if (!a11y.longPressToRead || !a11y.readAloudEnabled) return;
    longPressTimer.current = window.setTimeout(() => {
      speakText(summarySpeech, {
        lang: a11y.preferredVoiceLang,
        rate: a11y.speechRate,
      });
    }, 650);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  if (layout === 'rideHorizontal' && listing.category === 'ride') {
    const vehicleTypeLabel =
      listing.vehicle.fuelType === 'electric'
        ? `Electric · ${listing.vehicle.makeModel}`
        : `${listing.vehicle.vehicleType.charAt(0).toUpperCase()}${listing.vehicle.vehicleType.slice(1)} · ${listing.vehicle.makeModel}`;
    const pickupLabel = listing.pickupPoints[0] || listing.origin.label;

    return (
      <article
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className={cn(
          cardSurfaceClass,
          'relative w-full rounded-[16px]',
        )}
      >
        <Link
          to={`/app/listings/${listing.id}`}
          aria-label={`${listing.origin.label} to ${listing.destination.label}, ${priceLabel} per seat`}
          className="block p-4 focus:outline-none"
        >
          {/* Top row: Vehicle thumbnail + Departure time & Vehicle type + Bookmark offset */}
          <div className="flex items-center gap-3 pr-10">
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#F5F3FF] dark:bg-slate-800">
              <img
                src={listing.images[0] || '/assets/rides/ac-sedan.webp'}
                loading={isFigmaExportActive() ? 'eager' : 'lazy'}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#4C1D95] dark:text-[#DDD6FE]">
                <GradientIcon
                  icon={({ size, strokeWidth, className }) => (
                    <Clock size={size} weight="bold" strokeWidth={strokeWidth} className={className} />
                  )}
                  variant="ride"
                  size={15}
                  strokeWidth={2}
                />
                <span>{formatDateTime(listing.departureAt, 'h:mm a · dd MMM', language)}</span>
              </div>

              <span className="inline-flex max-w-full items-center gap-1 rounded-[8px] bg-[#F5F3FF] px-2 py-0.5 text-[12.5px] font-medium text-[#4C1D95] dark:bg-[#4C1D95]/30 dark:text-[#DDD6FE]">
                <Car className="h-3.5 w-3.5 shrink-0" weight="bold" />
                <span className="truncate">{vehicleTypeLabel}</span>
              </span>
            </div>
          </div>

          {/* Route Origin -> Destination with compact visual route indicator */}
          <div className="mt-3 flex items-stretch gap-2.5">
            <div aria-hidden="true" className="flex flex-col items-center py-1">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#7C3AED] bg-white dark:bg-slate-900" />
              <span className="my-0.5 w-[1.5px] flex-1 bg-gradient-to-b from-[#7C3AED] to-[#4C1D95]" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#4C1D95] dark:bg-[#A78BFA]" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--rahi-fg)] break-words">
                {listing.origin.label} → {listing.destination.label}
              </h3>
              <p className="flex items-start gap-1.5 text-[13.5px] font-medium leading-[19px] text-[var(--rahi-fg-muted)]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" weight="fill" />
                <span className="break-words">Pickup: {pickupLabel}</span>
              </p>
            </div>
          </div>

          {/* Footer: Driver, verification, rating + Price per seat & seats left */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--rahi-divider)] pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src={provider.avatarUrl || '/assets/providers/provider-rohan.jpg'}
                alt={provider.displayName}
                className="h-8 w-8 shrink-0 rounded-full object-cover object-top bg-[var(--rahi-surface)]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-[13.5px] font-semibold text-[var(--rahi-fg)]">
                    {provider.displayName}
                  </span>
                  {provider.verificationStatus === 'approved' && (
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-[#15803D]"
                      weight="fill"
                      aria-label="Verified driver"
                    />
                  )}
                </div>
                <p className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--rahi-fg-muted)]">
                  <Star className="h-3.5 w-3.5 text-[#F59E0B]" weight="fill" />
                  <span className="font-semibold text-[var(--rahi-fg)] tabular-nums">
                    {provider.ratingAverage.toFixed(1)}
                  </span>
                  <span>· {provider.reviewCount} trips</span>
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[18px] leading-[22px] font-bold text-[var(--rahi-fg)] tabular-nums">
                {priceLabel}
                <span className="text-[13px] font-medium text-[var(--rahi-fg-muted)]">
                  {priceSuffix}
                </span>
              </p>
              <p className="mt-0.5 text-[13px] font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                {listing.availableSeats} {listing.availableSeats === 1 ? 'seat left' : 'seats left'}
              </p>
            </div>
          </div>
        </Link>

        <button
          type="button"
          aria-label={isSaved ? 'Remove from saved' : 'Save ride'}
          aria-pressed={isSaved}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          className={cn(
            saveButtonClass,
            'absolute right-3.5 top-3.5 border border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
          )}
        >
          <BookmarkSimple
            className={cn('h-4 w-4', isSaved && 'text-[#7C3AED] dark:text-[#C4B5FD]')}
            weight={isSaved ? 'fill' : 'regular'}
          />
        </button>
      </article>
    );
  }

  if (layout === 'grid2') {
    return (
      <article
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className={cn(cardSurfaceClass, 'flex h-full w-full flex-col')}
      >
        <div className="relative h-[126px] w-full shrink-0 overflow-hidden bg-[var(--rahi-surface)]">
          <Link to={`/app/listings/${listing.id}`} className="block h-full w-full focus:outline-none">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
              loading={isFigmaExportActive() ? 'eager' : 'lazy'}
            />
          </Link>

          <button
            type="button"
            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
            aria-pressed={isSaved}
            onClick={() => onToggleSave(listing.id)}
            className={cn(saveButtonClass, 'absolute right-2.5 top-2.5')}
          >
            <BookmarkSimple
              className={cn('h-4 w-4', isSaved && 'text-[#F59E0B]')}
              weight={isSaved ? 'fill' : 'regular'}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/app/listings/${listing.id}`}
                className="min-w-0 flex-1 text-[16px] font-semibold leading-[22px] text-[#0F172A] line-clamp-2 focus:outline-none dark:text-slate-100"
              >
                {listing.title}
              </Link>
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 text-[14.5px] font-normal leading-[21px] text-[#475569] truncate dark:text-slate-300">
              {listing.category === 'food'
                ? listing.portionSize
                : listing.category === 'ride'
                  ? `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`
                  : `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-normal leading-[20px] text-[#475569] dark:text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />
              <span className="truncate">
                {listing.publicLocation.area}
                {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
              </span>
            </p>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div className="truncate">
              <span className="text-[18px] leading-[24px] font-semibold text-[#0F172A] dark:text-white">
                {priceLabel}
              </span>
              {priceSuffix && (
                <span className="text-[14px] font-normal text-[#475569] dark:text-slate-300">{priceSuffix}</span>
              )}
            </div>
            <span className="shrink-0 text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
              {availabilityText}
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (layout === 'rideFull' && listing.category === 'ride') {
    return (
      <article
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className={cn(cardSurfaceClass, 'flex h-full w-full flex-col')}
      >
        <div className="relative h-[112px] w-full shrink-0 overflow-hidden bg-[var(--rahi-surface)]">
          <Link to={`/app/listings/${listing.id}`} className="block h-full w-full focus:outline-none">
            <img
              src={listing.images[0] || '/assets/rides/ac-sedan.webp'}
              alt={listing.vehicle.makeModel}
              className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
              loading={isFigmaExportActive() ? 'eager' : 'lazy'}
            />
          </Link>
          <button
            type="button"
            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
            aria-pressed={isSaved}
            onClick={() => onToggleSave(listing.id)}
            className={cn(saveButtonClass, 'absolute right-2.5 top-2.5')}
          >
            <BookmarkSimple
              className={cn('h-4 w-4', isSaved && 'text-[#F59E0B]')}
              weight={isSaved ? 'fill' : 'regular'}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/app/listings/${listing.id}`}
                className="min-w-0 flex-1 text-[16px] font-semibold leading-[22px] text-[#0F172A] line-clamp-2 focus:outline-none dark:text-slate-100"
              >
                {listing.origin.area} → {listing.destination.area}
              </Link>
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 flex items-center gap-1.5 text-[14.5px] font-normal leading-[21px] text-[#475569] truncate dark:text-slate-300">
              <Car className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />
              <span className="truncate">
                {formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · {listing.vehicle.makeModel}
              </span>
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-normal leading-[20px] text-[#475569] truncate dark:text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />
              <span className="truncate">
                {listing.routeStops.length > 0
                  ? `Via ${listing.routeStops.slice(0, 2).join(', ')}`
                  : listing.origin.city}
              </span>
            </p>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[18px] leading-[24px] font-semibold text-[#0F172A] dark:text-white">
                {priceLabel}
              </span>
              <span className="text-[14px] font-normal text-[#475569] dark:text-slate-300">{priceSuffix}</span>
            </div>
            <span className="shrink-0 text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
              {availabilityText}
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (layout === 'sideImage') {
    return (
      <article
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className={cn(cardSurfaceClass, 'flex w-full items-stretch gap-3 p-3')}
      >
        <div className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-[10px] bg-[var(--rahi-surface)]">
          <Link to={`/app/listings/${listing.id}`} className="block h-full w-full focus:outline-none">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
              loading={isFigmaExportActive() ? 'eager' : 'lazy'}
            />
          </Link>

          <button
            type="button"
            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
            aria-pressed={isSaved}
            onClick={() => onToggleSave(listing.id)}
            className={cn(saveButtonClass, 'absolute right-1.5 top-1.5')}
          >
            <BookmarkSimple
              className={cn('h-4 w-4', isSaved && 'text-[#F59E0B]')}
              weight={isSaved ? 'fill' : 'regular'}
            />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/app/listings/${listing.id}`}
                className="min-w-0 flex-1 text-[16px] font-semibold leading-[22px] text-[#0F172A] line-clamp-2 focus:outline-none dark:text-slate-100"
              >
                {listing.title}
              </Link>
              <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 text-[14.5px] font-normal leading-[21px] text-[#475569] truncate dark:text-slate-300">
              {listing.category === 'food'
                ? listing.portionSize
                : listing.category === 'ride'
                  ? `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`
                  : `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-normal leading-[20px] text-[#475569] dark:text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />
              <span className="truncate">
                {listing.publicLocation.area}
                {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
              </span>
            </p>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[18px] leading-[24px] font-semibold text-[#0F172A] dark:text-white">
                {priceLabel}
              </span>
              {priceSuffix && (
                <span className="text-[14px] font-normal text-[#475569] dark:text-slate-300">{priceSuffix}</span>
              )}
            </div>
            <span className="shrink-0 text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
              {availabilityText}
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (layout === 'compact') {
    return (
      <article
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className={cn(cardSurfaceClass, 'flex items-center gap-3 p-3')}
      >
        <Link
          to={`/app/listings/${listing.id}`}
          className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[10px] bg-[var(--rahi-surface)] focus:outline-none"
        >
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[14px] text-[#374151]">
            <span className="inline-flex items-center gap-1 font-medium capitalize text-[#374151]">
              <CategoryIcon className="h-4 w-4" />
              {listing.category}
            </span>
            <span className="truncate">
              · {listing.publicLocation.area}
              {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
            </span>
          </div>
          <Link
            to={`/app/listings/${listing.id}`}
            className="mt-1 text-[16px] font-semibold text-[#0F172A] line-clamp-2 focus:outline-none dark:text-slate-100"
          >
            {listing.title}
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[17px] font-bold text-[#111827]">
              {priceLabel}
              <span className="text-[14px] font-medium text-[#374151]">{priceSuffix}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-semibold text-[#15803D]">
                {hasActiveBooking ? 'Booked' : availabilityText}
              </span>
              <button
                type="button"
                aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
                aria-pressed={isSaved}
                onClick={() => onToggleSave(listing.id)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] hover:bg-[var(--rahi-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] cursor-pointer"
              >
                <BookmarkSimple
                  className={cn('h-4.5 w-4.5', isSaved ? 'text-[#F59E0B]' : 'text-[#374151]')}
                  weight={isSaved ? 'fill' : 'regular'}
                />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onPointerDown={startLongPress}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      className={cn(
        cardSurfaceClass,
        'flex w-full flex-col',
        layout === 'carousel' && 'w-[272px] shrink-0 snap-start',
      )}
    >
      <div className="relative h-[156px] w-full overflow-hidden bg-[var(--rahi-surface)]">
        <Link to={`/app/listings/${listing.id}`} className="block h-full w-full focus:outline-none">
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        </Link>

        <button
          type="button"
          aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
          aria-pressed={isSaved}
          onClick={() => onToggleSave(listing.id)}
          className={cn(saveButtonClass, 'absolute top-2.5 right-2.5')}
        >
          <BookmarkSimple
            className={cn('h-4 w-4', isSaved && 'text-[#F59E0B]')}
            weight={isSaved ? 'fill' : 'regular'}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/app/listings/${listing.id}`}
              className="min-w-0 flex-1 text-[16px] font-semibold leading-[22px] text-[#0F172A] line-clamp-2 focus:outline-none dark:text-slate-100"
            >
              {listing.title}
            </Link>
            <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
              <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
              {provider.ratingAverage.toFixed(1)}
            </span>
          </div>

          <p className="mt-1.5 text-[14.5px] font-normal leading-[21px] text-[#475569] truncate dark:text-slate-300">
            {listing.category === 'food' && listing.portionSize}
            {listing.category === 'ride' &&
              `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`}
            {listing.category === 'stay' &&
              `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
          </p>

          <p className="mt-1 flex items-center gap-1.5 text-[14px] font-normal leading-[20px] text-[#475569] dark:text-slate-300">
            <MapPin className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />
            <span className="truncate">
              {listing.publicLocation.area}
              {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
            </span>
          </p>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-[18px] leading-[24px] font-semibold text-[#0F172A] dark:text-white">
              {priceLabel}
            </span>
            {priceSuffix && (
              <span className="text-[14px] font-normal text-[#475569] dark:text-slate-300">{priceSuffix}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
              {availabilityText}
            </span>
            {a11y.readAloudEnabled && (
              <button
                type="button"
                aria-label={`Read ${listing.title} aloud`}
                onClick={() => {
                  stopSpeaking();
                  speakText(summarySpeech, {
                    lang: a11y.preferredVoiceLang,
                    rate: a11y.speechRate,
                  });
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#374151] hover:bg-[var(--rahi-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] cursor-pointer"
              >
                <SpeakerHigh className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
