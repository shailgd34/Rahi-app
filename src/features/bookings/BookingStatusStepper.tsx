import { Check } from 'lucide-react';
import type { Booking, BookingStatus } from '@/types/domain';
import { cn } from '@/utils/cn';

const FOOD_PICKUP_STEPS: Array<{ key: string; label: string; matches: BookingStatus[] }> = [
  { key: 'confirmed', label: 'Order confirmed', matches: ['confirmed'] },
  { key: 'prep', label: 'Preparing', matches: ['preparing'] },
  { key: 'ready', label: 'Ready for pickup', matches: ['ready_for_pickup'] },
  { key: 'verified', label: 'OTP/QR verification', matches: ['otp_verified', 'handed_over'] },
  { key: 'completed', label: 'Completed', matches: ['completed'] },
];

const FOOD_DELIVERY_STEPS: Array<{ key: string; label: string; matches: BookingStatus[] }> = [
  { key: 'confirmed', label: 'Order confirmed', matches: ['confirmed'] },
  { key: 'prep', label: 'Preparing', matches: ['preparing'] },
  { key: 'delivery', label: 'Out for delivery', matches: ['out_for_delivery'] },
  {
    key: 'verified',
    label: 'Delivered with OTP/QR verification',
    matches: ['otp_verified', 'handed_over'],
  },
  { key: 'completed', label: 'Completed', matches: ['completed'] },
];

const RIDE_STEPS: Array<{ key: string; label: string; matches: BookingStatus[] }> = [
  { key: 'confirmed', label: 'Ride Confirmed', matches: ['confirmed'] },
  {
    key: 'arriving',
    label: 'Driver Arriving / Arrived',
    matches: ['driver_arriving', 'driver_arrived'],
  },
  { key: 'started', label: 'Verified · Ride Started', matches: ['ride_started'] },
  { key: 'completed', label: 'Ride Completed', matches: ['completed'] },
];

const STAY_STEPS: Array<{ key: string; label: string; matches: BookingStatus[] }> = [
  { key: 'confirmed', label: 'Stay Confirmed', matches: ['confirmed'] },
  { key: 'pending_checkin', label: 'Check-in Pending', matches: ['check_in_pending'] },
  { key: 'checked_in', label: 'Verified · Checked In', matches: ['checked_in'] },
  { key: 'checked_out', label: 'Checked Out', matches: ['checked_out'] },
  { key: 'completed', label: 'Stay Completed', matches: ['completed'] },
];

export function getBookingStatusMeta(booking: Booking): {
  label: string;
  description: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
} {
  if (booking.bookingStatus === 'cancelled') {
    return {
      label: 'Booking cancelled',
      description: booking.cancellationReason || 'Refund has been initiated.',
      tone: 'danger',
    };
  }
  if (booking.bookingStatus === 'completed') {
    return {
      label:
        booking.category === 'food'
          ? 'Order completed'
          : booking.category === 'ride'
            ? 'Ride completed'
            : 'Stay completed',
      description:
        booking.category === 'food'
          ? 'Enjoy your meal.'
          : booking.category === 'ride'
            ? 'Thank you for riding with Raahi.'
            : 'Hope you had a pleasant stay.',
      tone: 'success',
    };
  }
  const map: Record<BookingStatus, { label: string; description: string }> = {
    confirmed: {
      label:
        booking.category === 'food'
          ? 'Order confirmed'
          : booking.category === 'ride'
            ? 'Ride confirmed'
            : 'Stay confirmed',
      description:
        booking.category === 'food'
          ? 'Your kitchen has received the order.'
          : booking.category === 'ride'
            ? 'Your seat is reserved.'
            : 'Your stay reservation is confirmed.',
    },
    preparing: {
      label: 'Preparing your food',
      description: 'Your food is being prepared fresh.',
    },
    ready_for_pickup: {
      label: 'Ready for pickup',
      description: 'Your food is packed and ready for collection.',
    },
    out_for_delivery: {
      label: 'Out for delivery',
      description: booking.deliveryAddress
        ? `Heading to ${booking.deliveryAddress}.`
        : 'Your food order is on the way.',
    },
    driver_arriving: {
      label: 'Driver on the way',
      description: 'Driver is heading to your pickup point.',
    },
    driver_arrived: {
      label: 'Driver arrived',
      description: 'Meet at the pickup point to board.',
    },
    otp_verified: {
      label: booking.fulfillmentMode === 'delivery' ? 'Delivery verified' : 'Pickup verified',
      description:
        booking.fulfillmentMode === 'delivery'
          ? 'Code verified at delivery.'
          : 'Code verified. Collect your order.',
    },
    handed_over: {
      label: booking.fulfillmentMode === 'delivery' ? 'Order delivered' : 'Food handed over',
      description:
        booking.fulfillmentMode === 'delivery'
          ? 'Delivered with OTP/QR verification.'
          : 'Collected from the kitchen.',
    },
    ride_started: {
      label: 'Ride in progress',
      description: 'On the way to your destination.',
    },
    check_in_pending: {
      label: 'Ready for check-in',
      description: 'Share your check-in code with the host.',
    },
    checked_in: {
      label: 'Checked in',
      description: 'Your stay is currently active.',
    },
    checked_out: {
      label: 'Checked out',
      description: 'Check-out complete.',
    },
    completed: {
      label: 'Completed',
      description: 'Completed.',
    },
    cancelled: {
      label: 'Booking cancelled',
      description: 'Cancelled.',
    },
  };

  const isInProgress =
    booking.bookingStatus === 'ride_started' ||
    booking.bookingStatus === 'checked_in' ||
    booking.bookingStatus === 'out_for_delivery' ||
    booking.bookingStatus === 'otp_verified' ||
    booking.bookingStatus === 'handed_over' ||
    booking.bookingStatus === 'checked_out';

  const meta = map[booking.bookingStatus] ?? {
    label: booking.bookingStatus,
    description: '',
  };

  return {
    label: meta.label,
    description: meta.description,
    tone: isInProgress ? 'success' : 'info',
  };
}

export function BookingHorizontalProgress({
  booking,
  accentHex = '#1E3A8A',
}: {
  booking: Booking;
  accentHex?: string;
}) {
  if (booking.bookingStatus === 'cancelled') {
    return (
      <div className="flex items-center gap-1.5" aria-label="Booking cancelled">
        <span className="h-[4px] flex-1 rounded-full bg-[#DC2626]" />
      </div>
    );
  }

  const steps =
    booking.category === 'food'
      ? booking.fulfillmentMode === 'delivery'
        ? FOOD_DELIVERY_STEPS
        : FOOD_PICKUP_STEPS
      : booking.category === 'ride'
        ? RIDE_STEPS
        : STAY_STEPS;

  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.matches.includes(booking.bookingStatus)),
  );
  const isCompleted = booking.bookingStatus === 'completed';

  return (
    <div
      className="flex items-center gap-1.5"
      role="progressbar"
      aria-label="Booking progress"
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={isCompleted ? steps.length : activeIdx + 1}
    >
      {steps.map((step, idx) => {
        const done = idx < activeIdx || isCompleted;
        const current = idx === activeIdx && !isCompleted;
        return (
          <span
            key={step.key}
            title={step.label}
            className="relative h-[4px] flex-1 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-700"
          >
            {(done || current) && (
              <span
                style={{ backgroundColor: done ? '#16A34A' : accentHex }}
                className={cn(
                  'block h-full w-full rounded-full transition-all duration-500 ease-out',
                  current && 'opacity-95',
                )}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

export function BookingStatusStepper({
  booking,
  accentHex,
}: {
  booking: Booking;
  accentHex: string;
}) {
  if (booking.bookingStatus === 'cancelled') {
    return (
      <div className="rounded-[12px] bg-[#FEF2F2] px-3.5 py-3 text-[13.5px] font-medium text-[#B91C1C]">
        Booking cancelled
        {booking.cancellationReason ? ` — ${booking.cancellationReason}` : '.'}
      </div>
    );
  }

  const steps =
    booking.category === 'food'
      ? booking.fulfillmentMode === 'delivery'
        ? FOOD_DELIVERY_STEPS
        : FOOD_PICKUP_STEPS
      : booking.category === 'ride'
        ? RIDE_STEPS
        : STAY_STEPS;

  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.matches.includes(booking.bookingStatus)),
  );

  return (
    <ol className="space-y-3" aria-label="Booking progress">
      {steps.map((step, idx) => {
        const done = idx < activeIdx || booking.bookingStatus === 'completed';
        const current = idx === activeIdx && booking.bookingStatus !== 'completed';

        return (
          <li key={step.key} className="flex items-center gap-3">
            <span
              style={
                done || current
                  ? { backgroundColor: done ? '#15803D' : accentHex }
                  : undefined
              }
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold transition-colors',
                done || current
                  ? 'text-white'
                  : 'bg-[#E5E7EB] text-[#64748B]',
              )}
            >
              {done ? <Check size={14} strokeWidth={2.6} /> : idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  'text-[14px] leading-[19px]',
                  current
                    ? 'font-semibold text-[var(--rahi-fg)]'
                    : done
                      ? 'font-medium text-[#15803D]'
                      : 'font-normal text-[var(--rahi-fg-muted)]',
                )}
              >
                {step.label}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
