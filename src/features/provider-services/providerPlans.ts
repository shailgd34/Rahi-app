import type { ServiceCategory } from '@/types/domain';

export const PROVIDER_PLANS: Record<
  ServiceCategory,
  {
    priceMinor: number;
    validityDays: number;
    paidEditFeeMinor: number;
    headline: string;
    freeEditsNote: string;
    paidEditsNote: string;
  }
> = {
  food: {
    priceMinor: 5000, // ₹50
    validityDays: 30,
    paidEditFeeMinor: 2500, // ₹25
    headline: 'Standard Food Listing Plan',
    freeEditsNote: 'Update portions left, availability window, or pause listing anytime for free.',
    paidEditsNote: 'Changing dish title, price, cuisine, or neighbourhood triggers review.',
  },
  ride: {
    priceMinor: 4900, // ₹49
    validityDays: 14,
    paidEditFeeMinor: 2500, // ₹25
    headline: 'Standard Ride Listing Plan',
    freeEditsNote: 'Update seats left, departure timing, or pause trip anytime for free.',
    paidEditsNote: 'Changing pickup/destination cities, fare, or vehicle requires plan fee.',
  },
  stay: {
    priceMinor: 9900, // ₹99
    validityDays: 30,
    paidEditFeeMinor: 4900, // ₹49
    headline: 'Standard Stay Listing Plan',
    freeEditsNote: 'Update move-in date, rules, or pause occupancy anytime for free.',
    paidEditsNote: 'Changing property title, rent, deposit, or location requires plan fee.',
  },
};
