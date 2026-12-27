import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  IndianRupee,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import { useTaxiPrototypeStore } from '@/stores/useTaxiPrototypeStore';
import { useUIStore } from '@/stores/useUIStore';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { cn } from '@/utils/cn';

/**
 * Shared Taxi & Ride Dispatch overview rendered on both Mobile Provider Dashboard
 * and Desktop Web Business Portal (Ride category).
 */
export function TaxiDispatchPanel({
  variant = 'mobile',
}: {
  variant?: 'mobile' | 'desktop';
}) {
  const {
    taxiServices,
    taxiDrivers,
    rideRequests,
    sendQuotation,
    rejectQuotation,
    markTripCompleted,
    toggleTaxiAvailability,
  } = useTaxiPrototypeStore();
  const addToast = useUIStore((s) => s.addToast);

  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});

  const newRequests = rideRequests.filter((r) => r.status === 'requested');
  const sentQuotes = rideRequests.filter((r) => r.status === 'quoted' || r.status === 'rejected');
  const confirmedTrips = rideRequests.filter(
    (r) => r.status === 'confirmed' || r.status === 'paid',
  );
  const completedTrips = rideRequests.filter((r) => r.status === 'completed');
  const totalTaxiEarnings = [...confirmedTrips, ...completedTrips].reduce(
    (sum, r) => sum + (r.quotedFareRupees ?? 0) * 0.88,
    0,
  );

  const handleSendQuote = (reqId: string, defaultAmount: number) => {
    const raw = quoteAmounts[reqId];
    const fare = Math.max(100, Number(raw || defaultAmount) || 550);
    sendQuotation(reqId, fare, 'Includes driver & fuel allowance. Clean AC cab.');
    addToast({ title: `Quotation ₹${fare} sent to customer`, variant: 'success' });
  };

  return (
    <section
      aria-label="Taxi & Ride Operations"
      className={cn(
        'space-y-4',
        variant === 'desktop' ? 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900' : '',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[20px] leading-[28px] font-semibold text-[#0F172A] dark:text-slate-100">
            Taxi Dispatch &amp; Requests
          </h2>
          <p className="text-[14px] leading-[20px] text-[#475569] dark:text-slate-300">
            Manage ride requests, quotations, fleet &amp; earnings
          </p>
        </div>
        <Link
          to={variant === 'desktop' ? '/business/ride/add' : '/provider/services/new/ride'}
          style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-3.5 text-[13.5px] font-semibold text-white"
        >
          <Plus size={14} /> Add Taxi / Ride
        </Link>
      </div>

      {/* Summary Grid: Upcoming Trips + Taxi Earnings */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[12px] border border-[#DDD6FE] bg-[#F5F3FF]/60 p-3 dark:border-violet-900/50 dark:bg-violet-950/30">
          <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#4C1D95] dark:text-violet-200">
            <Calendar size={14} />
            <span>Upcoming Trips</span>
          </div>
          <p className="mt-1 text-[20px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
            {confirmedTrips.length}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#15803D] dark:text-emerald-400">
            <IndianRupee size={14} />
            <span>Taxi Earnings (Net)</span>
          </div>
          <p className="mt-1 text-[20px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
            ₹{Math.round(totalTaxiEarnings).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* 1. New Ride Requests */}
      <div className="space-y-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
        <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
          New ride requests ({newRequests.length})
        </h3>
        {newRequests.length === 0 ? (
          <p className="text-[14px] text-[#64748B] dark:text-slate-400">No pending requests right now.</p>
        ) : (
          <ul className="space-y-2">
            {newRequests.map((req) => (
              <li
                key={req.id}
                className="rounded-[12px] border border-[#DDD6FE] bg-white p-3 space-y-2 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                      {req.customerName} · {req.vehicleName}
                    </p>
                    <p className="text-[14px] leading-[20px] text-[#334155] dark:text-slate-300">
                      {req.pickupLocation} → {req.destination}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-[#64748B] dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} /> {req.travelDate} · {req.travelTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={13} /> {req.passengers} pax ({req.tripStyle === 'round_trip' ? 'Round-trip' : 'One-way'})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={`Quote amount for ${req.customerName}`}
                    placeholder="650"
                    value={quoteAmounts[req.id] ?? ''}
                    onChange={(e) =>
                      setQuoteAmounts((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className="h-9 w-24 rounded-[8px] border border-[#E5E7EB] px-2.5 text-[15px] font-normal tabular-nums dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendQuote(req.id, 650)}
                    style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-[13.5px] font-semibold text-white cursor-pointer"
                  >
                    <Send size={13} />
                    Send Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      rejectQuotation(req.id, 'Driver unavailable for this slot');
                      addToast({ title: 'Request declined', variant: 'default' });
                    }}
                    className="inline-flex h-9 items-center rounded-[8px] border border-rose-200 px-2.5 text-[13px] font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 2. Quotations (Accepted / Pending / Rejected) */}
      <div className="space-y-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
        <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
          Quotations ({sentQuotes.length})
        </h3>
        {sentQuotes.length === 0 ? (
          <p className="text-[14px] text-[#64748B] dark:text-slate-400">No awaiting or declined quotations.</p>
        ) : (
          <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
            {sentQuotes.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
                    {q.customerName} · {q.pickupLocation.split(',')[0]} → {q.destination.split(',')[0]}
                  </p>
                  <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                    {q.travelDate} · {q.status === 'rejected' ? 'Rejected' : 'Awaiting confirmation'}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold tabular-nums',
                    q.status === 'rejected'
                      ? 'bg-rose-50 text-[#DC2626]'
                      : 'bg-[#F5F3FF] text-[#4C1D95] dark:bg-violet-950/60 dark:text-violet-200',
                  )}
                >
                  {q.quotedFareRupees ? `₹${q.quotedFareRupees}` : 'Declined'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 3. Confirmed & Completed Bookings */}
      <div className="space-y-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
        <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
          Confirmed bookings ({confirmedTrips.length}) · Completed ({completedTrips.length})
        </h3>
        <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
          {confirmedTrips.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
                  <CheckCircle2 size={14} className="shrink-0 text-[#15803D]" />
                  {b.customerName} · {b.vehicleName}
                </p>
                <p className="truncate text-[13.5px] text-[#475569] dark:text-slate-300">
                  {b.pickupLocation} → {b.destination} · {b.travelDate}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[14px] font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                  ₹{b.quotedFareRupees}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    markTripCompleted(b.id);
                    addToast({ title: `Trip with ${b.customerName} completed`, variant: 'success' });
                  }}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[12px] font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                >
                  Complete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* 4. Vehicles, Drivers & Availability */}
      <div className="space-y-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
        <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
          Vehicles and availability ({taxiServices.length} · {taxiDrivers.length} drivers)
        </h3>
        <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
          {taxiServices.map((veh) => (
            <li key={veh.id} className="flex items-center justify-between gap-2.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={veh.photoUrl}
                  alt={veh.vehicleName}
                  className="h-10 w-12 shrink-0 rounded-[8px] object-cover"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
                    <Car size={14} className="shrink-0 text-[#4C1D95]" />
                    <span className="truncate">{veh.vehicleName}</span>
                  </p>
                  <p className="truncate text-[13px] text-[#64748B] dark:text-slate-400">
                    {veh.driverName} · {veh.serviceCity} · {veh.passengerCapacity} pax
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleTaxiAvailability(veh.id)}
                className={cn(
                  'shrink-0 rounded-full border px-2.5 py-1 text-[13px] font-semibold cursor-pointer',
                  veh.isAvailable
                    ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                    : 'border-amber-200 bg-amber-50 text-[#B45309]',
                )}
              >
                {veh.isAvailable ? 'Available' : 'Paused'}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
