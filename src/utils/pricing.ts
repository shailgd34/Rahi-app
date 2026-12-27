import type { CommissionConfigMap, FoodListing, ServiceCategory } from '@/types/domain';

export interface CustomerPriceBreakdown {
  unitBasePriceMinor: number;
  quantity: number;
  baseSubtotalMinor: number;
  commissionPct: number;
  platformFeeMinor: number;
  taxPct: number;
  taxMinor: number;
  discountMinor: number;
  customerUnitPriceMinor: number;
  customerSubtotalMinor: number;
  totalPayableMinor: number;
  providerEarningMinor: number;
}

export const DEFAULT_COMMISSION_CONFIG: CommissionConfigMap = {
  food: {
    category: 'food',
    percentage: 10,
    activationDate: '2026-01-01T00:00:00.000Z',
    status: 'active',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  ride: {
    category: 'ride',
    percentage: 12,
    activationDate: '2026-01-01T00:00:00.000Z',
    status: 'active',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  stay: {
    category: 'stay',
    percentage: 8,
    activationDate: '2026-01-01T00:00:00.000Z',
    status: 'active',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
};

export function getEffectiveCommissionPercentage(
  category: ServiceCategory,
  commissionConfig?: CommissionConfigMap,
  referenceTimeMs = Date.now(),
): number {
  const rule = commissionConfig?.[category] ?? DEFAULT_COMMISSION_CONFIG[category];
  if (!rule || rule.status !== 'active') return 0;
  const activationMs = Date.parse(rule.activationDate);
  if (!Number.isNaN(activationMs) && activationMs > referenceTimeMs) {
    return 0;
  }
  return Math.max(0, Math.min(50, Number(rule.percentage) || 0));
}

export function calculateCustomerPriceBreakdown(params: {
  unitBasePriceMinor: number;
  category: ServiceCategory;
  commissionConfig?: CommissionConfigMap;
  quantity?: number;
  taxPct?: number;
  discountMinor?: number;
  referenceTimeMs?: number;
}): CustomerPriceBreakdown {
  const unitBasePriceMinor = Math.max(0, Math.round(params.unitBasePriceMinor));
  const quantity = Math.max(1, Math.round(params.quantity ?? 1));
  const commissionPct = getEffectiveCommissionPercentage(
    params.category,
    params.commissionConfig,
    params.referenceTimeMs,
  );
  const taxPct = Math.max(0, Number(params.taxPct ?? 0) || 0);

  const unitPlatformFeeMinor = Math.round((unitBasePriceMinor * commissionPct) / 100);
  // Commission deduction model: customer pays the selling price; commission is deducted from provider payout
  const customerUnitPriceMinor = unitBasePriceMinor;

  const baseSubtotalMinor = unitBasePriceMinor * quantity;
  const platformFeeMinor =
    quantity === 1
      ? unitPlatformFeeMinor
      : Math.round((baseSubtotalMinor * commissionPct) / 100);
  const taxMinor = Math.round((baseSubtotalMinor * taxPct) / 100);
  const grossBeforeDiscount = baseSubtotalMinor + taxMinor;
  const discountMinor = Math.min(
    Math.max(0, Math.round(params.discountMinor ?? 0)),
    grossBeforeDiscount,
  );
  const totalPayableMinor = Math.max(0, grossBeforeDiscount - discountMinor);
  const providerEarningMinor = Math.max(0, baseSubtotalMinor - platformFeeMinor);

  return {
    unitBasePriceMinor,
    quantity,
    baseSubtotalMinor,
    commissionPct,
    platformFeeMinor,
    taxPct,
    taxMinor,
    discountMinor,
    customerUnitPriceMinor,
    customerSubtotalMinor: baseSubtotalMinor,
    totalPayableMinor,
    providerEarningMinor,
  };
}

/**
 * Returns the customer unit price (in integer minor paise) for a Food listing's
 * selected fulfillment mode (`pickup` vs `delivery`). Falls back safely to `priceMinor`.
 */
export function getFoodFulfillmentPriceMinor(
  listing: Pick<FoodListing, 'priceMinor' | 'pickupPriceMinor' | 'deliveryPriceMinor' | 'fulfillmentOptions'>,
  mode: 'pickup' | 'delivery',
): number {
  if (mode === 'delivery') {
    return listing.deliveryPriceMinor ?? listing.priceMinor;
  }
  return listing.pickupPriceMinor ?? listing.priceMinor;
}

/**
 * Computes the lowest available Food unit price and whether multiple fulfillment
 * options carry distinct prices (so listing cards can display `"From ₹XX"`).
 */
export function getFoodDisplayPriceRange(
  listing: Pick<FoodListing, 'priceMinor' | 'pickupPriceMinor' | 'deliveryPriceMinor' | 'fulfillmentOptions'>,
): { minMinor: number; hasDifferentPrices: boolean } {
  const hasPickup = listing.fulfillmentOptions.includes('pickup');
  const hasDelivery = listing.fulfillmentOptions.includes('local_delivery');

  const pickupMinor = hasPickup ? getFoodFulfillmentPriceMinor(listing, 'pickup') : undefined;
  const deliveryMinor = hasDelivery ? getFoodFulfillmentPriceMinor(listing, 'delivery') : undefined;

  if (pickupMinor !== undefined && deliveryMinor !== undefined) {
    return {
      minMinor: Math.min(pickupMinor, deliveryMinor),
      hasDifferentPrices: pickupMinor !== deliveryMinor,
    };
  }

  return {
    minMinor: pickupMinor ?? deliveryMinor ?? listing.priceMinor,
    hasDifferentPrices: false,
  };
}
