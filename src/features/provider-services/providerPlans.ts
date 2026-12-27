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
    priceMinor: 0,
    validityDays: 30,
    paidEditFeeMinor: 0,
    headline: 'Free Food Publishing',
    freeEditsNote: 'Publish free — Raahi deducts commission only when customers confirm a booking.',
    paidEditsNote: 'Update dish availability, servings, prices, or pause anytime free of charge.',
  },
  ride: {
    priceMinor: 0,
    validityDays: 14,
    paidEditFeeMinor: 0,
    headline: 'Free Ride Publishing',
    freeEditsNote: 'Publish free — Raahi deducts commission only on confirmed ride bookings.',
    paidEditsNote: 'Update seats, departure timing, route stops, or fare anytime free of charge.',
  },
  stay: {
    priceMinor: 0,
    validityDays: 30,
    paidEditFeeMinor: 0,
    headline: 'Free Stay Publishing',
    freeEditsNote: 'Publish free — Raahi deducts commission only on confirmed stay bookings.',
    paidEditsNote: 'Update rooms, availability dates, rules, or tariff anytime free of charge.',
  },
};
