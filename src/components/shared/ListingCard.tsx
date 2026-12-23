import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkSimple,
  Car,
  ForkKnife,
  House,
  MapPin,
  SpeakerHigh,
  Star,
} from '@phosphor-icons/react';
import type { DiscoveryListingResult } from '@/services/interfaces';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { formatCurrencyMinor, formatDateTime, formatDistanceKm } from '@/utils/format';
import { speakText, stopSpeaking } from '@/utils/speech';
import { cn } from '@/utils/cn';

interface ListingCardProps {
  item: DiscoveryListingResult;
  isSaved: boolean;
  onToggleSave: (listingId: string) => void;
  layout?: 'vertical' | 'compact' | 'carousel' | 'grid2' | 'rideFull' | 'sideImage';
}

export function ListingCard({
  item,
  isSaved,
  onToggleSave,
  layout = 'vertical',
}: ListingCardProps) {
  const { listing, provider, distanceKm, isUnlocked } = item;
  const language = usePreferencesStore((s) => s.language);
  const a11y = usePreferencesStore((s) => s.accessibility);
  const longPressTimer = useRef<number | null>(null);

  const CategoryIcon =
    listing.category === 'food' ? ForkKnife : listing.category === 'ride' ? Car : House;

  const priceLabel = formatCurrencyMinor(listing.priceMinor, listing.currency, language);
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
    'group overflow-hidden rounded-[14px] bg-[var(--rahi-surface-elevated)] shadow-[var(--rahi-shadow-card)] transition-[box-shadow,transform] duration-200 ease-out hover:shadow-[var(--rahi-shadow-card-hover)] active:scale-[0.985] [&:has(:focus-visible)]:ring-2 [&:has(:focus-visible)]:ring-[#1E3A8A] [&:has(:focus-visible)]:ring-offset-2';

  const saveButtonClass =
    'inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/85 text-[#111827] shadow-xs backdrop-blur-md transition-colors duration-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] cursor-pointer';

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
                className="block text-[16px] font-bold leading-[22px] text-[#111827] line-clamp-1 focus:outline-none"
              >
                {listing.title}
              </Link>
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#111827]">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 text-[14px] font-medium leading-[20px] text-[#374151] truncate">
              {listing.category === 'food'
                ? listing.portionSize
                : listing.category === 'ride'
                  ? `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`
                  : `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-medium leading-[20px] text-[#374151]">
              <MapPin className="h-4 w-4 shrink-0 text-[#374151]" />
              <span className="truncate">
                {listing.publicLocation.area}
                {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
              </span>
            </p>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div className="truncate">
              <span className="text-[19px] leading-[24px] font-bold text-[#111827]">
                {priceLabel}
              </span>
              {priceSuffix && (
                <span className="text-[14px] font-medium text-[#374151]">{priceSuffix}</span>
              )}
            </div>
            <span className="shrink-0 text-[14px] font-semibold text-[#15803D]">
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
              src={listing.images[0] || '/assets/rides/ride-sedan.jpg'}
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
                className="block text-[16px] font-bold leading-[22px] text-[#111827] line-clamp-1 focus:outline-none"
              >
                {listing.origin.area} → {listing.destination.area}
              </Link>
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#111827]">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 flex items-center gap-1.5 text-[14px] font-medium leading-[20px] text-[#374151] truncate">
              <Car className="h-4 w-4 shrink-0 text-[#374151]" />
              <span className="truncate">
                {formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · {listing.vehicle.makeModel}
              </span>
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-medium leading-[20px] text-[#374151] truncate">
              <MapPin className="h-4 w-4 shrink-0 text-[#374151]" />
              <span className="truncate">
                {listing.routeStops.length > 0
                  ? `Via ${listing.routeStops.slice(0, 2).join(', ')}`
                  : listing.origin.city}
              </span>
            </p>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[19px] leading-[24px] font-bold text-[#111827]">
                {priceLabel}
              </span>
              <span className="text-[14px] font-medium text-[#374151]">{priceSuffix}</span>
            </div>
            <span className="shrink-0 text-[14px] font-semibold text-[#15803D]">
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
                className="block text-[16px] font-bold leading-[22px] text-[#111827] line-clamp-1 focus:outline-none"
              >
                {listing.title}
              </Link>
              <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#111827]">
                <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 text-[14px] font-medium leading-[20px] text-[#374151] truncate">
              {listing.category === 'food'
                ? listing.portionSize
                : listing.category === 'ride'
                  ? `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`
                  : `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-medium leading-[20px] text-[#374151]">
              <MapPin className="h-4 w-4 shrink-0 text-[#374151]" />
              <span className="truncate">
                {listing.publicLocation.area}
                {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
              </span>
            </p>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[19px] leading-[24px] font-bold text-[#111827]">
                {priceLabel}
              </span>
              {priceSuffix && (
                <span className="text-[14px] font-medium text-[#374151]">{priceSuffix}</span>
              )}
            </div>
            <span className="shrink-0 text-[14px] font-semibold text-[#15803D]">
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
            className="mt-1 block text-[16px] font-bold text-[#111827] truncate focus:outline-none"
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
                {isUnlocked ? 'Unlocked' : availabilityText}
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
              className="block text-[17px] font-bold leading-[23px] text-[#111827] line-clamp-1 focus:outline-none"
            >
              {listing.title}
            </Link>
            <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#111827]">
              <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
              {provider.ratingAverage.toFixed(1)}
            </span>
          </div>

          <p className="mt-1.5 text-[14px] font-medium leading-[20px] text-[#374151] truncate">
            {listing.category === 'food' && listing.portionSize}
            {listing.category === 'ride' &&
              `${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)} · ${listing.vehicle.makeModel}`}
            {listing.category === 'stay' &&
              `${listing.propertyType.replace('_', ' ')} · ${listing.furnishing.replace('_', ' ')}`}
          </p>

          <p className="mt-1 flex items-center gap-1.5 text-[14px] font-medium leading-[20px] text-[#374151]">
            <MapPin className="h-4 w-4 shrink-0 text-[#374151]" />
            <span className="truncate">
              {listing.publicLocation.area}
              {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
            </span>
          </p>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-[19px] leading-[24px] font-bold text-[#111827]">
              {priceLabel}
            </span>
            {priceSuffix && (
              <span className="text-[14px] font-medium text-[#374151]">{priceSuffix}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-[#15803D]">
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
