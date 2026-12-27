import { Bookmark, Car, Clock, MapPin, ShieldCheck, Star, Users } from 'lucide-react';
import { useState } from 'react';
import type { TaxiServiceItem, TaxiTripTypeId } from '@/stores/useTaxiPrototypeStore';

const TRIP_TYPE_LABELS: Record<TaxiTripTypeId, string> = {
  local: 'Local Trips',
  outstation: 'Outstation',
  hourly: 'Hourly Rental',
  airport: 'Airport Pickup',
};

function getStartingKmRateLabel(taxi: TaxiServiceItem): string {
  if (taxi.rates.localPerKm) return `From ₹${taxi.rates.localPerKm}/km`;
  if (taxi.rates.outstationPerKm) return `From ₹${taxi.rates.outstationPerKm}/km`;
  if (taxi.rates.hourlyRate) return `From ₹${taxi.rates.hourlyRate}/hr`;
  if (taxi.rates.airportPrice) return `From ₹${taxi.rates.airportPrice}`;
  return 'Quote on request';
}

export function TaxiServiceCard({
  taxi,
  onRequestRide,
  onViewDetails,
  compact = false,
  isSaved: controlledSaved,
  onToggleSave,
}: {
  taxi: TaxiServiceItem;
  onRequestRide: (taxi: TaxiServiceItem) => void;
  onViewDetails?: (taxi: TaxiServiceItem) => void;
  compact?: boolean;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}) {
  const [localSaved, setLocalSaved] = useState(false);
  const isSaved = controlledSaved ?? localSaved;
  const startingRate = getStartingKmRateLabel(taxi);

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(taxi.id);
    } else {
      setLocalSaved((prev) => !prev);
    }
  };

  if (compact) {
    return (
      <article className="service-card flex w-[252px] shrink-0 snap-start flex-col overflow-hidden rounded-[16px] border border-[#E5E7EB]/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Large Real Vehicle Photograph + Over-Photo Bookmark */}
        <div className="relative h-[132px] w-full shrink-0 overflow-hidden bg-[#F5F3FF] dark:bg-slate-800">
          <img
            src={taxi.photoUrl}
            alt={taxi.vehicleName}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
          />
          <button
            type="button"
            aria-label={isSaved ? `Remove ${taxi.vehicleName} from saved` : `Save ${taxi.vehicleName}`}
            aria-pressed={isSaved}
            onClick={handleBookmarkClick}
            className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#0F172A] shadow-xs transition-transform active:scale-95 cursor-pointer dark:bg-slate-900/90 dark:text-slate-100"
          >
            <Bookmark
              size={16}
              className={isSaved ? 'fill-[#7C3AED] text-[#7C3AED]' : 'text-[#0F172A] dark:text-slate-100'}
            />
          </button>
        </div>

        {/* Minimal Clean Body */}
        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="min-w-0 flex-1 text-[16px] leading-[22px] font-semibold text-[#0F172A] line-clamp-2 dark:text-white">
                {taxi.vehicleName}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                {taxi.rating.toFixed(1)}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[14.5px] leading-[20px] font-normal text-[#475569] dark:text-slate-300">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin size={14} className="shrink-0 text-[#4C1D95] dark:text-[#C4B5FD]" />
                <span className="truncate">{taxi.serviceCity}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1">
                <Users size={14} className="text-[#4C1D95] dark:text-[#C4B5FD]" />
                {taxi.passengerCapacity} seats
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2 pt-1">
              <p className="text-[15.5px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
                {startingRate}
              </p>
              <span className="shrink-0 text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
                {taxi.isAvailable ? 'Available' : 'Paused'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (onViewDetails ? onViewDetails(taxi) : onRequestRide(taxi))}
            style={{ backgroundImage: 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)' }}
            className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center rounded-[12px] px-4 text-[16px] font-semibold text-white cursor-pointer hover:opacity-95"
          >
            View Details
          </button>
        </div>
      </article>
    );
  }

  /* Expanded Full Search Card (CategoryDiscoveryPage) */
  return (
    <article className="service-card flex w-full flex-col justify-between rounded-[16px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="flex items-start gap-3">
          <img
            src={taxi.photoUrl}
            alt={taxi.vehicleName}
            loading="lazy"
            className="h-18 w-24 shrink-0 rounded-[12px] bg-[#F5F3FF] object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate text-[17px] leading-[23px] font-semibold text-[#0F172A] dark:text-white">
                {taxi.vehicleName}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                {taxi.rating.toFixed(1)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[14.5px] leading-[20px] text-[#475569] dark:text-slate-300">
              {taxi.businessOrDriverName}
              {taxi.verified && (
                <ShieldCheck size={14} className="ml-1.5 inline text-[#15803D]" aria-label="Verified taxi" />
              )}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[#334155] dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} className="text-[#4C1D95]" />
                {taxi.serviceCity}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users size={14} className="text-[#4C1D95]" />
                {taxi.passengerCapacity} passengers
              </span>
              <span className="inline-flex items-center gap-1 text-[#15803D] font-medium dark:text-emerald-400">
                <Clock size={13.5} />
                {taxi.available24Hours ? 'Available 24 hrs' : `${taxi.workingHoursFrom} – ${taxi.workingHoursUntil}`}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {taxi.tripTypes.map((tt) => (
            <span
              key={tt}
              className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] px-2.5 py-0.5 text-[13px] font-semibold text-[#4C1D95] dark:bg-violet-950/50 dark:text-violet-200"
            >
              <Car size={12.5} />
              {TRIP_TYPE_LABELS[tt]}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3 dark:border-slate-800">
        <p className="text-[16px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
          {startingRate}
        </p>

        <button
          type="button"
          onClick={() => onRequestRide(taxi)}
          style={{ backgroundImage: 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)' }}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[12px] px-4 text-[15px] font-semibold text-white cursor-pointer hover:opacity-95"
        >
          Request Ride
        </button>
      </div>
    </article>
  );
}
