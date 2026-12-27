import { useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  useTaxiPrototypeStore,
  type TaxiRideRequest,
  type TaxiServiceItem,
  type TaxiTripTypeId,
} from '@/stores/useTaxiPrototypeStore';
import { useUIStore } from '@/stores/useUIStore';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { StepperField } from '@/features/provider-services/StepperField';
import { cn } from '@/utils/cn';

const TRIP_TYPE_NAMES: Record<TaxiTripTypeId, string> = {
  local: 'Local Trips',
  outstation: 'Outstation',
  hourly: 'Hourly Rental',
  airport: 'Airport Pickup',
};

export function TaxiRequestSheet({
  open,
  onOpenChange,
  taxi,
  initialMode = 'details',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxi: TaxiServiceItem | null;
  initialMode?: 'details' | 'form';
}) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const addToast = useUIStore((s) => s.addToast);
  const { submitRideRequest, sendQuotation, confirmAndPayQuotation, rideRequests } =
    useTaxiPrototypeStore();

  const [viewMode, setViewMode] = useState<'details' | 'form'>(initialMode);
  const [pickupLocation, setPickupLocation] = useState('Vijay Nagar Square, Indore');
  const [destination, setDestination] = useState('Devi Ahilyabai Holkar Airport');
  const [travelDate, setTravelDate] = useState(() =>
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [travelTime, setTravelTime] = useState('08:30');
  const [passengers, setPassengers] = useState('2');
  const [tripStyle, setTripStyle] = useState<'one_way' | 'round_trip'>('one_way');
  const [notes, setNotes] = useState('');
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open || !taxi) return;
    setViewMode(initialMode);
    setActiveRequestId(null);
    setFieldErrors({});
    setPickupLocation(`${taxi.serviceArea.split('&')[0]?.trim() || taxi.serviceCity}, ${taxi.serviceCity}`);
    setPassengers(String(Math.min(2, taxi.passengerCapacity)));
  }, [open, taxi, initialMode]);

  if (!taxi) return null;

  const activeRequest: TaxiRideRequest | undefined = activeRequestId
    ? rideRequests.find((r) => r.id === activeRequestId)
    : undefined;

  const estimatedQuoteAmount =
    (taxi.rates.airportPrice ??
      (taxi.rates.localPerKm ? taxi.rates.localPerKm * 18 : undefined) ??
      (taxi.rates.outstationPerKm ? taxi.rates.outstationPerKm * 45 : undefined) ??
      taxi.rates.hourlyRate ??
      550) * (tripStyle === 'round_trip' ? 1.8 : 1);

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (pickupLocation.trim().length < 2) errs.pickup = 'Enter pickup location.';
    if (destination.trim().length < 2) errs.destination = 'Enter destination.';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const req = submitRideRequest({
      taxiServiceId: taxi.id,
      taxiBusinessName: taxi.businessOrDriverName,
      vehicleName: taxi.vehicleName,
      customerName: currentUser?.name || 'Guest Customer',
      pickupLocation: pickupLocation.trim(),
      destination: destination.trim(),
      travelDate,
      travelTime,
      passengers: Math.max(1, Number(passengers) || 1),
      tripStyle,
      notes: notes.trim() || undefined,
    });
    setActiveRequestId(req.id);
    addToast({ title: 'Trip request sent to taxi provider', variant: 'success' });
  };

  const handleConfirmAndPay = () => {
    if (!activeRequest) return;
    if (!currentUser) {
      openAuthSheet('/app/ride', `Sign in to confirm & pay for ${taxi.vehicleName}.`);
      return;
    }
    confirmAndPayQuotation(activeRequest.id);
    addToast({ title: 'Taxi booking confirmed! Driver contact unlocked.', variant: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullHeightOnMobile
      title={viewMode === 'details' && !activeRequest ? taxi.vehicleName : `Request ${taxi.vehicleName}`}
      description={`${taxi.businessOrDriverName} · ${taxi.serviceCity}`}
    >
      {!activeRequest && viewMode === 'details' ? (
        /* Detailed Taxi Screen (moved badges, business name, hours & facilities here) */
        <div className="space-y-4 pb-2">
          <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-[#F8FAFC]">
            <img
              src={taxi.photoUrl}
              alt={taxi.vehicleName}
              className="h-44 w-full object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#F5F3FF] px-2.5 py-0.5 text-[13px] font-semibold text-[#4C1D95]">
                  <Car size={13.5} />
                  Taxi for Hire
                </span>
                {taxi.verified && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#15803D]">
                    <ShieldCheck size={14} /> Verified
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-[#0F172A]">
                <Star size={15} className="fill-[#F59E0B] text-[#F59E0B]" />
                {taxi.rating.toFixed(1)}
              </span>
            </div>

            <p className="flex items-center gap-1.5 text-[15px] font-medium text-[#334155]">
              <Briefcase size={15} className="text-[#4C1D95]" />
              {taxi.businessOrDriverName}
            </p>
            <p className="flex items-center gap-1.5 text-[14.5px] text-[#475569]">
              <MapPin size={15} className="text-[#4C1D95]" />
              {taxi.serviceArea}, {taxi.serviceCity}
            </p>
            <p className="flex items-center gap-1.5 text-[14.5px] text-[#475569]">
              <Clock size={15} className="text-[#4C1D95]" />
              {taxi.available24Hours
                ? 'Open 24 hours · Daily service'
                : `${taxi.workingHoursFrom} – ${taxi.workingHoursUntil}`}
            </p>
            <p className="flex items-center gap-1.5 text-[14.5px] text-[#475569]">
              <Calendar size={15} className="text-[#4C1D95]" />
              {taxi.availableDays.join(', ')}
            </p>
          </div>

          {/* All Trip Types & Applicable Pricing */}
          <div className="space-y-2 border-t border-[#E5E7EB] pt-3">
            <h3 className="text-[16px] font-semibold text-[#0F172A]">Trip types &amp; fares</h3>
            <div className="grid grid-cols-2 gap-2">
              {taxi.tripTypes.map((tt) => {
                const rateText =
                  tt === 'local'
                    ? `₹${taxi.rates.localPerKm}/km`
                    : tt === 'outstation'
                      ? `₹${taxi.rates.outstationPerKm}/km`
                      : tt === 'hourly'
                        ? `₹${taxi.rates.hourlyRate}/hr`
                        : `₹${taxi.rates.airportPrice} flat`;
                return (
                  <div
                    key={tt}
                    className="rounded-[10px] border border-[#DDD6FE] bg-[#F5F3FF]/60 px-3 py-2"
                  >
                    <p className="text-[13.5px] font-semibold text-[#4C1D95]">{TRIP_TYPE_NAMES[tt]}</p>
                    <p className="text-[15px] font-semibold text-[#0F172A] tabular-nums">{rateText}</p>
                  </div>
                );
              })}
            </div>
            {taxi.rates.tollsPolicy && (
              <p className="text-[13.5px] text-[#475569]">{taxi.rates.tollsPolicy}</p>
            )}
          </div>

          {/* Vehicle Facilities & Capacity */}
          <div className="space-y-2 border-t border-[#E5E7EB] pt-3">
            <h3 className="text-[16px] font-semibold text-[#0F172A]">Vehicle facilities</h3>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[13.5px] font-medium text-[#334155]">
                <Users size={14} className="text-[#4C1D95]" />
                {taxi.passengerCapacity} passengers
              </span>
              {taxi.facilities.map((fac) => (
                <span
                  key={fac}
                  className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[13.5px] font-medium text-[#334155]"
                >
                  {fac}
                </span>
              ))}
            </div>
          </div>

          <Button
            type="button"
            fullWidth
            size="lg"
            onClick={() => setViewMode('form')}
            style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
          >
            Request Ride
          </Button>
        </div>
      ) : !activeRequest ? (
        <form noValidate onSubmit={handleSubmitRequest} className="space-y-4 pb-2">
          <TextField
            label="Pickup location"
            value={pickupLocation}
            error={fieldErrors.pickup}
            onChange={(e) => {
              setPickupLocation(e.target.value);
              if (fieldErrors.pickup) setFieldErrors((p) => ({ ...p, pickup: '' }));
            }}
          />

          <TextField
            label="Destination"
            value={destination}
            error={fieldErrors.destination}
            onChange={(e) => {
              setDestination(e.target.value);
              if (fieldErrors.destination) setFieldErrors((p) => ({ ...p, destination: '' }));
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Travel date"
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
            />
            <TextField
              label="Pickup time"
              type="time"
              value={travelTime}
              onChange={(e) => setTravelTime(e.target.value)}
            />
          </div>

          <StepperField
            accent="ride"
            label="Passengers"
            value={passengers}
            onChange={setPassengers}
            min={1}
            max={taxi.passengerCapacity}
            step={1}
            unitLabel="guests"
          />

          <div className="space-y-1.5">
            <p className="text-[14px] font-medium text-[#111827] dark:text-slate-100">
              Trip preference
            </p>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Trip preference">
              {[
                { id: 'one_way' as const, label: 'One-way' },
                { id: 'round_trip' as const, label: 'Round-trip' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={tripStyle === opt.id}
                  onClick={() => setTripStyle(opt.id)}
                  className={cn(
                    'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                    tripStyle === opt.id
                      ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <TextAreaField
            label="Optional requirements (luggage, AC, child seat)"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., 2 suitcases, highway pickup"
          />

          <div className="flex items-center gap-2 rounded-[12px] border border-[#DDD6FE] bg-[#F5F3FF]/60 px-3 py-2 text-[12.5px] text-[#4C1D95]">
            <Lock size={14} className="shrink-0" />
            <span>Direct driver call and chat unlock after quote confirmation &amp; payment.</span>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
          >
            Send Trip Request
          </Button>
        </form>
      ) : activeRequest.status === 'requested' ? (
        /* Step 2A: Waiting for Provider Quotation + Interactive Prototype Quote Preview */
        <div className="space-y-4 pb-2">
          <div className="space-y-2 rounded-[14px] border border-[#DDD6FE] bg-[#F5F3FF]/70 p-4">
            <div className="flex items-center gap-2 text-[#4C1D95]">
              <Clock size={18} />
              <h3 className="text-[15.5px] font-bold">Request Sent to {taxi.businessOrDriverName}</h3>
            </div>
            <p className="text-[13.5px] text-[#334155]">
              {activeRequest.pickupLocation} → {activeRequest.destination} · {activeRequest.travelDate} at {activeRequest.travelTime}
            </p>
            <p className="text-[12.5px] text-[#475569]">
              {activeRequest.passengers} passengers · {activeRequest.tripStyle === 'round_trip' ? 'Round-trip' : 'One-way'}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[12.5px] text-[#64748B]">
            <Lock size={14} />
            <span>Phone &amp; chat remain hidden until payment confirmation.</span>
          </div>

          <Button
            type="button"
            fullWidth
            size="lg"
            onClick={() =>
              sendQuotation(
                activeRequest.id,
                Math.round(estimatedQuoteAmount / 10) * 10,
                `Quoted by ${taxi.businessOrDriverName} · ${taxi.vehicleName} (${taxi.tripTypes[0] || 'taxi'})`,
              )
            }
            style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
          >
            <Sparkles size={16} className="mr-1.5" />
            Simulate Provider Quote Received
          </Button>
        </div>
      ) : activeRequest.status === 'quoted' ? (
        /* Step 2B: Quotation Review & Confirmation before Payment */
        <div className="space-y-4 pb-2">
          <div className="space-y-2 rounded-[14px] border border-[#DDD6FE] bg-white p-4">
            <span className="inline-flex rounded-full bg-[#F5F3FF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#4C1D95]">
              Quotation Ready
            </span>
            <div className="flex items-baseline justify-between gap-2 pt-1">
              <p className="text-[15px] font-bold text-[#111827]">{taxi.businessOrDriverName}</p>
              <p className="text-[22px] font-bold text-[#4C1D95] tabular-nums">
                ₹{activeRequest.quotedFareRupees}
              </p>
            </div>
            <p className="text-[13px] text-[#475569]">
              {activeRequest.pickupLocation} → {activeRequest.destination}
            </p>
            {activeRequest.quoteNote && (
              <p className="text-[12.5px] text-[#475569]">{activeRequest.quoteNote}</p>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-[10px] border border-[#E5E7EB] px-3 py-2 text-[12.5px] text-[#475569]">
            <Lock size={14} className="text-[#4C1D95]" />
            <span>Direct call &amp; chat unlock after confirming payment.</span>
          </div>

          <Button
            type="button"
            fullWidth
            size="lg"
            onClick={handleConfirmAndPay}
            style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
          >
            Confirm &amp; Pay ₹{activeRequest.quotedFareRupees}
          </Button>
        </div>
      ) : (
        /* Step 3: Paid & Confirmed — Call & Chat Authorized */
        <div className="space-y-4 pb-2">
          <div className="space-y-2 rounded-[14px] border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-center gap-2 text-[#15803D]">
              <CheckCircle2 size={20} />
              <h3 className="text-[16px] font-bold">Taxi Booking Confirmed</h3>
            </div>
            <p className="text-[13.5px] font-medium text-[#111827]">
              {taxi.vehicleName} · {taxi.driverName}
            </p>
            <p className="text-[13px] text-[#334155]">
              {activeRequest.pickupLocation} → {activeRequest.destination}
            </p>
            <p className="text-[13px] font-bold text-[#4C1D95]">
              Ride OTP: {activeRequest.otpCode} · Paid ₹{activeRequest.quotedFareRupees}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={`tel:${taxi.driverPhone}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border border-[#4C1D95] bg-[#F5F3FF] text-[14px] font-semibold text-[#4C1D95]"
            >
              <Phone size={16} />
              Call Driver
            </a>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                addToast({ title: `Opened chat with ${taxi.driverName}`, variant: 'success' });
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border border-[#4C1D95] bg-white text-[14px] font-semibold text-[#4C1D95] cursor-pointer"
            >
              <MessageSquare size={16} />
              Chat
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[12px] text-[#475569]">
            <ShieldCheck size={14} className="text-[#15803D]" />
            <span>Share Ride OTP {activeRequest.otpCode} only with {taxi.driverName} at pickup.</span>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
