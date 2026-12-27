import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor } from '@/utils/format';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

function isoTodayOffset(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

export function StayPropertyDetailPage() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = !isAuthenticated || !currentUser;
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const theme = SERVICE_THEMES.stay;

  const [checkIn, setCheckIn] = useState(() => isoTodayOffset(1));
  const [checkOut, setCheckOut] = useState(() => isoTodayOffset(2));
  const [roomsCount, setRoomsCount] = useState(1);
  const [adultsCount, setAdultsCount] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);

  const propQuery = useQuery({
    queryKey: ['stay-property-detail', propertyId, currentLocation.id, currentUser?.id],
    queryFn: () =>
      propertyId
        ? rahiService.getStayPropertyDetail(propertyId, currentLocation, currentUser?.id)
        : null,
    enabled: Boolean(propertyId),
  });

  const customerBookingsQuery = useQuery({
    queryKey: ['customer-bookings', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listCustomerBookings(currentUser.id) : []),
    enabled: Boolean(currentUser) && !isGuest,
  });

  const nightsCount = useMemo(() => {
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
    return Math.max(1, Math.round((end - start) / 86400000));
  }, [checkIn, checkOut]);

  if (propQuery.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8] p-4 space-y-4">
        <SkeletonLoader className="h-60 w-full rounded-[16px]" />
        <SkeletonLoader className="h-28 w-full rounded-[16px]" />
        <SkeletonLoader className="h-44 w-full rounded-[16px]" />
      </div>
    );
  }

  const data = propQuery.data;
  if (!data) {
    return (
      <div className="min-h-full bg-[#F5F6F8] p-6 text-center space-y-3">
        <p className="text-[17px] font-bold text-[#111827]">Property not found</p>
        <button
          type="button"
          onClick={() => navigate('/app/stay')}
          style={{ backgroundImage: theme.gradientCss }}
          className="inline-flex h-10 items-center rounded-xl px-4 text-[14px] font-semibold text-white cursor-pointer"
        >
          Back to Stays
        </button>
      </div>
    );
  }

  const { property, provider, roomTypes, distanceKm, hasActiveBooking } = data;
  const activePropertyBooking = (customerBookingsQuery.data ?? []).find(
    (b) =>
      (b.propertyId === property.id || roomTypes.some((r) => r.listing.id === b.listingId)) &&
      b.paymentStatus === 'paid' &&
      b.bookingStatus !== 'cancelled' &&
      b.bookingStatus !== 'completed',
  );

  const handleBookRoom = (listingId: string) => {
    const query = new URLSearchParams({
      checkIn,
      checkOut,
      rooms: String(roomsCount),
      adults: String(adultsCount),
      children: String(childrenCount),
      nights: String(nightsCount),
    }).toString();
    const target = `/app/checkout/${listingId}?${query}`;
    if (isGuest) {
      openAuthSheet(target, `Sign in to reserve a room at ${property.name}.`);
      return;
    }
    navigate(target);
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-28 dark:bg-slate-950">
      {/* Hero Cover */}
      <div className="relative h-60 w-full bg-slate-800 sm:h-72">
        <img
          src={property.coverImage || property.galleryImages?.[0] || '/assets/stays/hotel-lobby.webp'}
          alt={property.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30" />

        <div className="absolute top-3 inset-x-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md cursor-pointer"
          >
            <ArrowLeft size={19} />
          </button>

          <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-md">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            {property.ratingAverage.toFixed(1)} · {property.reviewCount} reviews
          </span>
        </div>

        <div className="absolute bottom-4 inset-x-4 text-white">
          <span
            className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
            style={{ backgroundColor: theme.primaryHex }}
          >
            {property.propertyType.replace(/_/g, ' ')}
          </span>
          <h1 className="mt-1.5 text-[22px] font-bold leading-tight">{property.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-white/90">
            <MapPin size={14} />
            {property.publicLocation.area}, {property.publicLocation.city} · {distanceKm.toFixed(1)} km away
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Protected Location / Contact Banner */}
        <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF1F2] text-[#BE185D]">
              {hasActiveBooking ? <CheckCircle2 size={18} /> : <Lock size={18} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-bold text-[#111827] dark:text-white">
                {hasActiveBooking ? 'Confirmed Property Access' : 'Protected Address & Host Contact'}
              </p>
              <p className="mt-0.5 text-[13px] text-[#475569] dark:text-slate-400">
                {hasActiveBooking
                  ? `${property.privateAddress || `${property.publicLocation.area}, ${property.publicLocation.city}`} · Host: ${provider.displayName}`
                  : 'Exact address and host call/chat unlock automatically after booking confirmation.'}
              </p>
            </div>
            {activePropertyBooking && (
              <button
                type="button"
                onClick={() => navigate(`/app/bookings/${activePropertyBooking.id}`)}
                style={{ backgroundImage: theme.gradientCss }}
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12.5px] font-semibold text-white cursor-pointer"
              >
                View Booking
              </button>
            )}
          </div>
        </div>

        {/* Property Summary & Shared Amenities */}
        <section className="space-y-3 rounded-[16px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[14px] leading-relaxed text-[#334155] dark:text-slate-300">
            {property.description}
          </p>

          <div className="flex flex-wrap gap-3 border-t border-[#F1F5F9] pt-3 text-[13px] text-[#475569] dark:border-slate-800 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} className="text-[#BE185D]" />
              Check-in {property.checkInTime} · Out {property.checkOutTime}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-600" />
              Verified Partner
            </span>
          </div>

          {property.propertyAmenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {property.propertyAmenities.map((am) => (
                <span
                  key={am}
                  className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#334155] dark:bg-slate-800 dark:text-slate-200"
                >
                  {am}
                </span>
              ))}
            </div>
          )}

          {property.cancellationPolicy && (
            <p className="text-[12.5px] text-emerald-700 dark:text-emerald-400">
              {property.cancellationPolicy}
            </p>
          )}
        </section>

        {/* Interactive Stay Dates, Rooms & Guests Selector */}
        <section
          aria-label="Stay dates and guests"
          className="space-y-3 rounded-[16px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
              Select Dates &amp; Guests
            </h2>
            <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[12px] font-semibold text-[#BE185D]">
              {nightsCount} {nightsCount === 1 ? 'night' : 'nights'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="stay-checkin-date"
                className="mb-1 flex items-center gap-1 text-[12.5px] font-semibold text-[#475569]"
              >
                <Calendar size={13} /> Check-in
              </label>
              <input
                id="stay-checkin-date"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#E2E8F0] bg-white px-2.5 text-[13.5px] dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="stay-checkout-date"
                className="mb-1 flex items-center gap-1 text-[12.5px] font-semibold text-[#475569]"
              >
                <Calendar size={13} /> Checkout
              </label>
              <input
                id="stay-checkout-date"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#E2E8F0] bg-white px-2.5 text-[13.5px] dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { label: 'Rooms', value: roomsCount, min: 1, set: setRoomsCount },
              { label: 'Adults', value: adultsCount, min: 1, set: setAdultsCount },
              { label: 'Children', value: childrenCount, min: 0, set: setChildrenCount },
            ].map((ctl) => (
              <div
                key={ctl.label}
                className="flex flex-col items-center rounded-[12px] border border-[#E5E7EB] p-2 dark:border-slate-800"
              >
                <span className="text-[11.5px] font-medium text-[#64748B]">{ctl.label}</span>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${ctl.label}`}
                    onClick={() => ctl.set((v) => Math.max(ctl.min, v - 1))}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#111827] cursor-pointer"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="min-w-[2ch] text-center text-[14px] font-bold tabular-nums">
                    {ctl.value}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${ctl.label}`}
                    onClick={() => ctl.set((v) => v + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#111827] cursor-pointer"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Room Types List */}
        <section aria-label="Available Room Types" className="space-y-3">
          <h2 className="text-[17px] font-bold text-[#111827] dark:text-white">
            Choose a Room Type ({roomTypes.length})
          </h2>

          {roomTypes
            .filter(
              (rt): rt is typeof rt & { listing: import('@/types/domain').StayListing } =>
                rt.listing.category === 'stay',
            )
            .map(({ listing, pricing, hasActiveBooking: roomBooked }) => {
            const availRooms = listing.availableRooms ?? listing.totalRooms ?? 1;
            const totalAdultsAllowed = (listing.maxAdults ?? 2) * roomsCount;
            const totalChildrenAllowed = (listing.maxChildren ?? 0) * roomsCount;
            const capacityOk =
              adultsCount <= totalAdultsAllowed && childrenCount <= totalChildrenAllowed;
            const blockedSet = new Set(listing.blockedDates ?? []);
            const isDateBlocked = blockedSet.has(checkIn);
            const totalEstimateMinor =
              pricing.customerUnitPriceMinor *
              (listing.billingPeriod === 'night' ? roomsCount * nightsCount : 1);

            return (
              <div
                key={listing.id}
                className="overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex gap-3">
                  <img
                    src={listing.images[0] || '/assets/stays/hotel-deluxe-king.webp'}
                    alt={listing.roomTypeName || listing.title}
                    className="h-24 w-24 shrink-0 rounded-[12px] object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[16px] font-bold text-[#111827] dark:text-white">
                        {listing.roomTypeName || listing.title}
                      </h3>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          availRooms > 0 && !isDateBlocked
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700',
                        )}
                      >
                        {isDateBlocked ? 'Blocked date' : `${availRooms} rooms left`}
                      </span>
                    </div>

                    <p className="text-[12.5px] text-[#475569] dark:text-slate-400">
                      <BedDouble size={12} className="mr-1 inline" />
                      {listing.bedType ? `${listing.bedType} bed` : 'Furnished room'} ·{' '}
                      {listing.acAvailable !== false ? 'AC' : 'Non-AC'} ·{' '}
                      {listing.bathroomType === 'shared' ? 'Shared bath' : 'Attached bath'}
                      {listing.roomSizeSqFt ? ` · ${listing.roomSizeSqFt} sq ft` : ''}
                    </p>

                    <p className="text-[12.5px] text-[#475569] dark:text-slate-400">
                      <Users size={12} className="mr-1 inline" />
                      Up to {listing.maxAdults ?? 2} adults
                      {(listing.maxChildren ?? 0) > 0 ? `, ${listing.maxChildren} children` : ''}{' '}
                      per room
                      {listing.mealPlan && listing.mealPlan !== 'room_only'
                        ? ` · ${listing.mealPlan.replace(/_/g, ' ')}`
                        : ''}
                    </p>

                    {listing.roomAmenities && listing.roomAmenities.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {listing.roomAmenities.slice(0, 4).map((am) => (
                          <span
                            key={am}
                            className="rounded-md bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:bg-slate-800 dark:text-slate-300"
                          >
                            {am}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {!capacityOk && (
                  <p className="text-[12px] font-medium text-amber-700">
                    Increase rooms count to accommodate {adultsCount} adults &amp; {childrenCount} children.
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3 dark:border-slate-800">
                  <div>
                    <p className="text-[18px] font-bold text-[#111827] tabular-nums dark:text-white">
                      {formatCurrencyMinor(pricing.customerUnitPriceMinor, 'INR', language)}
                      <span className="text-[13px] font-normal text-[#64748B]">
                        /{listing.billingPeriod}
                      </span>
                    </p>
                    <p className="text-[12px] text-[#475569]">
                      Est. {formatCurrencyMinor(totalEstimateMinor, 'INR', language)} for {roomsCount}{' '}
                      {roomsCount === 1 ? 'room' : 'rooms'}, {nightsCount}{' '}
                      {nightsCount === 1 ? 'night' : 'nights'}
                    </p>
                  </div>

                  {roomBooked && activePropertyBooking ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/app/bookings/${activePropertyBooking.id}`)}
                      style={{ backgroundImage: theme.gradientCss }}
                      className="h-11 rounded-[12px] px-4 text-[13.5px] font-semibold text-white cursor-pointer"
                    >
                      View Booking
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={availRooms < roomsCount || !capacityOk || isDateBlocked}
                      onClick={() => handleBookRoom(listing.id)}
                      style={
                        availRooms >= roomsCount && capacityOk && !isDateBlocked
                          ? { backgroundImage: theme.gradientCss }
                          : undefined
                      }
                      className="h-11 rounded-[12px] bg-slate-200 px-5 text-[13.5px] font-semibold text-white disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Reserve Room
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
