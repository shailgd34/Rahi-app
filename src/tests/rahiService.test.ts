import { beforeEach, describe, expect, it } from 'vitest';
import { rahiService } from '@/services/mock/rahiService';
import { mockDb } from '@/services/mock/mockDatabase';
import { calculateHaversineKm, PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import {
  calculateCustomerPriceBreakdown,
  getFoodDisplayPriceRange,
  getFoodFulfillmentPriceMinor,
} from '@/utils/pricing';
import { encodeBookingQrPayload, encodeQrMatrix } from '@/utils/qrCode';

describe('Geo, Pricing Engine & QR Matrix Helpers', () => {
  it('computes realistic Indore to Bhopal distance (~170-195 km)', () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const bhopal = PRESET_INDIAN_LOCATIONS[4]!;
    const km = calculateHaversineKm(indore.coordinates, bhopal.coordinates);
    expect(km).toBeGreaterThan(150);
    expect(km).toBeLessThan(210);
  });

  it('computes commission deduction model accurately (Selling price ₹90, 10% -> Customer pays ₹90, Raahi ₹9, Provider ₹81)', () => {
    const breakdown = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: 9000,
      category: 'food',
      quantity: 1,
      taxPct: 0,
    });
    expect(breakdown.commissionPct).toBe(10);
    expect(breakdown.customerUnitPriceMinor).toBe(9000);
    expect(breakdown.baseSubtotalMinor).toBe(9000);
    expect(breakdown.platformFeeMinor).toBe(900);
    expect(breakdown.totalPayableMinor).toBe(9000);
    expect(breakdown.providerEarningMinor).toBe(8100);

    // Multi-quantity & rounding check (₹75 Ride at 12% = ₹9 commission, ₹66 provider net)
    const ride = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: 7500,
      category: 'ride',
      quantity: 2,
      taxPct: 0,
    });
    expect(ride.customerUnitPriceMinor).toBe(7500);
    expect(ride.totalPayableMinor).toBe(15000);
    expect(ride.platformFeeMinor).toBe(1800);
    expect(ride.providerEarningMinor).toBe(13200);
  });

  it('generates deterministic scannable ISO QR matrix with standard finder patterns', () => {
    const payload = encodeBookingQrPayload('bkg-test-1', 'VRF-4829-TEST');
    const matrix = encodeQrMatrix(payload);
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    expect(matrix[0]![0]).toBe(true); // Top-left finder corner
    expect(matrix[0]![6]).toBe(true);
    expect(matrix[6]![0]).toBe(true);
  });
});

describe('MockRahiService Commission, Booking & Verification Workflows', () => {
  beforeEach(() => {
    mockDb.reset();
  });

  it('protects private address & phone before booking and reveals them with OTP/QR after confirmed Stay booking', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const userId = 'usr-customer-1';

    // lst-stay-1 has no booking initially; customer sees selling price cleanly without commission added
    const locked = await rahiService.getListingDetail('lst-stay-1', indore, userId);
    expect(locked?.hasActiveBooking).toBe(false);
    expect(locked?.listing.privateAddress).toBeUndefined();
    expect(locked?.provider.contactPhone).toBe('');
    expect(locked?.pricing.customerUnitPriceMinor).toBe(locked?.listing.priceMinor);
    expect(locked?.pricing.providerEarningMinor).toBe(
      (locked?.listing.priceMinor ?? 0) - (locked?.pricing.platformFeeMinor ?? 0),
    );

    // Unauthorized or unauthenticated booking detail access must redact OTP, QR, phone & address
    const anonView = await rahiService.getBookingDetail('bkg-food-1');
    expect(anonView?.booking.verificationOtp).toBe('••••');
    expect(anonView?.booking.verificationQrToken).toBe('');
    expect(anonView?.listing.privateAddress).toBeUndefined();
    expect(anonView?.provider.contactPhone).toBe('');

    // Book Stay with idempotency protection
    const res = await rahiService.createBookingAndPay({
      userId,
      listingId: 'lst-stay-1',
      quantity: 1,
      guestsCount: 1,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'test-bkg-idem-1',
    });
    expect(res.transaction.status).toBe('succeeded');
    expect(res.booking).toBeDefined();
    expect(res.booking?.bookingStatus).toBe('confirmed');
    expect(res.booking?.verificationOtp).toMatch(/^\d{4}$/);

    // Retrying with same idempotencyKey prevents duplicate charge / booking
    const repeat = await rahiService.createBookingAndPay({
      userId,
      listingId: 'lst-stay-1',
      quantity: 1,
      guestsCount: 1,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      method: 'card_mock',
      idempotencyKey: 'test-bkg-idem-1',
    });
    expect(repeat.transaction.id).toBe(res.transaction.id);
    expect(repeat.booking?.id).toBe(res.booking?.id);

    // Confirmed booking detail reveals exact address, phone, OTP & QR token
    const detail = await rahiService.getBookingDetail(res.booking!.id, userId);
    expect(detail?.listing.privateAddress).toBeTruthy();
    expect(detail?.provider.contactPhone).toBeTruthy();

    // Admin changing Stay commission only affects NEW bookings, preserving existing snapshot
    await rahiService.updateCommissionRule('stay', {
      percentage: 15,
      activationDate: '2026-01-01',
      status: 'active',
    });
    const unchanged = await rahiService.getBookingDetail(res.booking!.id, userId);
    expect(unchanged?.booking.commissionPct).toBe(8);

    const newStayBooking = await rahiService.createBookingAndPay({
      userId,
      listingId: 'lst-stay-1',
      quantity: 1,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'test-bkg-new-rate',
    });
    expect(newStayBooking.booking?.commissionPct).toBe(15);
  });

  it('enforces single-use OTP & QR verification and module lifecycles for Food, Ride & Stay', async () => {
    // 1. Food: bkg-food-1 -> verify OTP -> otp_verified -> handed_over -> completed
    const invalidOtp = await rahiService.verifyBookingOtp({
      bookingId: 'bkg-food-1',
      otp: '0000',
      providerUserId: 'usr-provider-1',
    });
    expect(invalidOtp.verified).toBe(false);
    expect(invalidOtp.reason).toBe('invalid');

    const foodOk = await rahiService.verifyBookingOtp({
      bookingId: 'bkg-food-1',
      otp: '4829',
      providerUserId: 'usr-provider-1',
    });
    expect(foodOk.verified).toBe(true);
    expect(foodOk.booking?.bookingStatus).toBe('otp_verified');

    // Duplicate OTP/QR reuse is blocked cleanly
    const duplicateReuse = await rahiService.verifyBookingQr({
      qrPayload: encodeBookingQrPayload('bkg-food-1', 'VRF-4829-FD01'),
      providerUserId: 'usr-provider-1',
    });
    expect(duplicateReuse.verified).toBe(false);
    expect(duplicateReuse.reason).toBe('already_verified');

    // Handover -> completed settles provider earnings automatically
    await rahiService.advanceBookingStage({
      bookingId: 'bkg-food-1',
      nextStatus: 'handed_over',
      actorUserId: 'usr-provider-1',
    });
    const completedFood = await rahiService.advanceBookingStage({
      bookingId: 'bkg-food-1',
      nextStatus: 'completed',
      actorUserId: 'usr-provider-1',
    });
    expect(completedFood.bookingStatus).toBe('completed');
    expect(completedFood.settlementStatus).toBe('settled');

    // 2. Ride: bkg-ride-1 -> verify QR -> moves strictly to ride_started (NOT completed)
    const rideOk = await rahiService.verifyBookingQr({
      qrPayload: encodeBookingQrPayload('bkg-ride-1', 'VRF-7391-RD01'),
      providerUserId: 'usr-provider-2',
    });
    expect(rideOk.verified).toBe(true);
    expect(rideOk.booking?.bookingStatus).toBe('ride_started');
    expect(rideOk.booking?.bookingStatus).not.toBe('completed');

    // 3. New Stay booking -> verify OTP -> moves strictly to checked_in (NOT completed)
    const stayBooking = await rahiService.createBookingAndPay({
      userId: 'usr-customer-1',
      listingId: 'lst-stay-1',
      quantity: 1,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'stay-verify-cycle',
    });
    const stayOtp = await rahiService.verifyBookingOtp({
      bookingId: stayBooking.booking!.id,
      otp: stayBooking.booking!.verificationOtp,
      providerUserId: 'usr-provider-3',
    });
    expect(stayOtp.verified).toBe(true);
    expect(stayOtp.booking?.bookingStatus).toBe('checked_in');
  });

  it('rejects expired OTP, unauthorized providers, failed payments, and handles cancellation refunds', async () => {
    // Failed booking payment creates no booking and does not reduce food servings
    const failed = await rahiService.createBookingAndPay({
      userId: 'usr-customer-1',
      listingId: 'lst-food-1',
      quantity: 2,
      scheduledAt: new Date().toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'fail-pay-1',
      simulateOutcome: 'failed',
    });
    expect(failed.transaction.status).toBe('failed');
    expect(failed.booking).toBeUndefined();

    // Unavailable listing rejects booking
    await rahiService.updateListingStatus('lst-food-2', 'unavailable');
    await expect(
      rahiService.createBookingAndPay({
        userId: 'usr-customer-1',
        listingId: 'lst-food-2',
        quantity: 1,
        scheduledAt: new Date().toISOString(),
        method: 'upi_mock',
        idempotencyKey: 'test-unavail',
      }),
    ).rejects.toThrow(/unavailable/i);

    // Unauthorized provider cannot verify customer's Food booking
    const unauth = await rahiService.verifyBookingOtp({
      bookingId: 'bkg-food-1',
      otp: '4829',
      providerUserId: 'usr-provider-2',
    });
    expect(unauth.verified).toBe(false);
    expect(unauth.reason).toBe('unauthorized');

    // Cancellation before verification triggers refund & reverses settlement
    const cancelled = await rahiService.cancelBooking({
      bookingId: 'bkg-food-1',
      cancelledBy: 'customer',
      actorUserId: 'usr-customer-1',
      reason: 'Ordered by mistake',
    });
    expect(cancelled.booking.bookingStatus).toBe('cancelled');
    expect(cancelled.booking.paymentStatus).toBe('refunded');
    expect(cancelled.booking.settlementStatus).toBe('reversed');
    expect(cancelled.refundTransaction?.purpose).toBe('booking_refund');

    // Expired OTP verification check
    const expiredBooking = await rahiService.createBookingAndPay({
      userId: 'usr-customer-1',
      listingId: 'lst-stay-1',
      quantity: 1,
      scheduledAt: new Date().toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'exp-check-1',
    });
    mockDb.update((draft) => {
      const target = draft.bookings.find((b) => b.id === expiredBooking.booking!.id);
      if (target) target.verificationExpiresAt = new Date(Date.now() - 60000).toISOString();
    });
    const expResult = await rahiService.verifyBookingOtp({
      bookingId: expiredBooking.booking!.id,
      otp: expiredBooking.booking!.verificationOtp,
      providerUserId: 'usr-provider-3',
    });
    expect(expResult.verified).toBe(false);
    expect(expResult.reason).toBe('expired');
  });

  it('connects Admin verification approval, free publishing, and Customer discovery', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;

    await rahiService.reviewVerificationRequest('ver-req-pending-1', 'approved', 'Approved in test');
    const prv2 = await rahiService.getProviderByUserId('usr-provider-2');
    expect(prv2?.categoryVerification.food).toBe('approved');

    const draft = await rahiService.createOrUpdateListing({
      providerId: 'prv-2',
      category: 'food',
      title: 'Weekend Indori Dal Bafla',
      description: 'Freshly baked bafla with dal and churma.',
      images: ['/assets/food/food-thali.jpg'],
      publicLocation: indore,
      privateAddress: 'House 8, Scheme 54, Vijay Nagar',
      priceMinor: 18000,
      currency: 'INR',
      status: 'draft',
      viewCount: 0,
      unlockCount: 0,
      saveCount: 0,
      publishingFeePaid: false,
      contactPreferences: ['chat'],
      cuisine: 'Malwa',
      mealType: 'lunch',
      dietary: ['veg'],
      allergens: ['Dairy'],
      portionSize: '1 plate',
      availableServings: 10,
      prepTimeMinutes: 25,
      availableFrom: '12:00',
      availableUntil: '15:00',
      fulfillmentOptions: ['pickup'],
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });

    const published = await rahiService.publishProviderListing(draft.id, 'usr-provider-2');
    expect(published.status).toBe('active');
    expect(published.publishingFeePaid).toBe(false);

    const results = await rahiService.discoverListings({
      userLocation: indore,
      filters: {
        category: 'food',
        query: 'Bafla',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: true,
      },
      userId: 'usr-customer-1',
    });
    expect(results.some((r) => r.listing.id === draft.id)).toBe(true);
  });

  it('generates unique referral codes, blocks duplicate/self-referrals, and credits ₹100 after first booking', async () => {
    const custSummary = await rahiService.getReferralSummary('usr-customer-1');
    const provSummary = await rahiService.getReferralSummary('usr-provider-1');

    expect(custSummary.referralCode).toBe('RAAHI-AARAV72');
    expect(provSummary.referralCode).toBe('RAAHI-MEERA64');
    expect(custSummary.referralCode).not.toBe(provSummary.referralCode);

    await expect(
      rahiService.recordReferralInvite({
        userId: 'usr-customer-1',
        friendName: 'Aarav Copy',
        friendPhone: '9826011223',
      }),
    ).rejects.toThrow(/SELF_REFERRAL/i);

    const invited = await rahiService.recordReferralInvite({
      userId: 'usr-customer-1',
      friendName: 'Tarun Gupta',
      friendPhone: '9893012345',
    });
    expect(invited.status).toBe('invited');

    await expect(
      rahiService.recordReferralInvite({
        userId: 'usr-customer-1',
        friendName: 'Tarun Duplicate',
        friendPhone: '9893012345',
      }),
    ).rejects.toThrow(/DUPLICATE_REFERRAL/i);

    const settled = await rahiService.completeReferralReward({
      referralRecordId: invited.id,
    });
    expect(settled.record.status).toBe('rewarded');
    expect(settled.transaction.purpose).toBe('referral_reward');
    expect(settled.transaction.amountMinor).toBe(10000);

    const txHistory = await rahiService.listUserTransactions('usr-customer-1');
    expect(txHistory.some((tx) => tx.id === settled.transaction.id)).toBe(true);
  });

  it('supports Food separate Pickup & Delivery pricing, radius validation, delivery lifecycle, and enforces unbooked chat authorization', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const customerId = 'usr-customer-1';

    // 1. Unbooked Stay listing lst-stay-1 must reject chat creation in service authorization layer
    await expect(
      rahiService.getOrCreateConversation({
        customerId,
        providerId: 'prv-3',
        listingId: 'lst-stay-1',
      }),
    ).rejects.toThrow(/Complete a booking first/i);

    // 2. Provider creates a Food listing with separate Pickup (₹70) & Delivery (₹90) pricing
    const dualFood = await rahiService.createOrUpdateListing({
      providerId: 'prv-1',
      category: 'food',
      title: 'Paneer Tikka Thali',
      description: 'Fresh homemade paneer tikka thali.',
      images: ['/assets/food/food-thali.jpg'],
      publicLocation: indore,
      privateAddress: 'House 22, Lane 4, New Palasia, Indore',
      priceMinor: 7000,
      pickupPriceMinor: 7000,
      deliveryPriceMinor: 9000,
      deliveryRadiusKm: 4,
      deliveryFrom: '12:00 PM',
      deliveryUntil: '3:00 PM',
      currency: 'INR',
      status: 'active',
      viewCount: 0,
      unlockCount: 0,
      saveCount: 0,
      publishingFeePaid: false,
      contactPreferences: ['chat'],
      cuisine: 'North Indian',
      mealType: 'lunch',
      dietary: ['veg'],
      allergens: [],
      portionSize: '1 full thali',
      availableServings: 10,
      prepTimeMinutes: 15,
      availableFrom: '12:00 PM',
      availableUntil: '3:00 PM',
      fulfillmentOptions: ['pickup', 'local_delivery'],
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });

    if (dualFood.category !== 'food') throw new Error('Expected food listing');
    expect(getFoodFulfillmentPriceMinor(dualFood, 'pickup')).toBe(7000);
    expect(getFoodFulfillmentPriceMinor(dualFood, 'delivery')).toBe(9000);
    expect(getFoodDisplayPriceRange(dualFood)).toEqual({
      minMinor: 7000,
      hasDifferentPrices: true,
    });

    // Missing delivery address or out-of-radius must be rejected before charging
    await expect(
      rahiService.createBookingAndPay({
        userId: customerId,
        listingId: dualFood.id,
        quantity: 1,
        fulfillmentMode: 'delivery',
        scheduledAt: new Date().toISOString(),
        method: 'upi_mock',
        idempotencyKey: 'food-missing-addr',
      }),
    ).rejects.toThrow(/delivery address/i);

    await expect(
      rahiService.createBookingAndPay({
        userId: customerId,
        listingId: dualFood.id,
        quantity: 1,
        fulfillmentMode: 'delivery',
        deliveryAddress: '12 Main Road, Bhopal',
        deliveryDistanceKm: 18,
        scheduledAt: new Date().toISOString(),
        method: 'upi_mock',
        idempotencyKey: 'food-far-addr',
      }),
    ).rejects.toThrow(/radius/i);

    // Valid delivery booking charges ₹90 (without double-adding delivery fee) and computes ₹81 provider net (10% commission)
    const deliveryOrder = await rahiService.createBookingAndPay({
      userId: customerId,
      listingId: dualFood.id,
      quantity: 1,
      fulfillmentMode: 'delivery',
      deliveryAddress: 'Flat 3B, Saket Nagar, Indore',
      deliveryDistanceKm: 2.1,
      pickupOrDeliverySlot: '12:00 PM – 3:00 PM',
      scheduledAt: new Date().toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'food-delivery-ok',
    });

    expect(deliveryOrder.transaction.status).toBe('succeeded');
    expect(deliveryOrder.booking?.unitBasePriceMinor).toBe(9000);
    expect(deliveryOrder.booking?.totalPayableMinor).toBe(9000);
    expect(deliveryOrder.booking?.platformFeeMinor).toBe(900);
    expect(deliveryOrder.booking?.providerEarningMinor).toBe(8100);
    expect(deliveryOrder.booking?.fulfillmentMode).toBe('delivery');
    expect(deliveryOrder.booking?.deliveryAddress).toContain('Saket Nagar');

    // Delivery fulfillment lifecycle: preparing -> out_for_delivery -> OTP verify -> handed_over -> completed
    await rahiService.advanceBookingStage({
      bookingId: deliveryOrder.booking!.id,
      nextStatus: 'preparing',
      actorUserId: 'usr-provider-1',
    });
    const outForDel = await rahiService.advanceBookingStage({
      bookingId: deliveryOrder.booking!.id,
      nextStatus: 'out_for_delivery',
      actorUserId: 'usr-provider-1',
    });
    expect(outForDel.bookingStatus).toBe('out_for_delivery');

    const verified = await rahiService.verifyBookingOtp({
      bookingId: deliveryOrder.booking!.id,
      otp: deliveryOrder.booking!.verificationOtp,
      providerUserId: 'usr-provider-1',
    });
    expect(verified.verified).toBe(true);

    const delivered = await rahiService.advanceBookingStage({
      bookingId: deliveryOrder.booking!.id,
      nextStatus: 'handed_over',
      actorUserId: 'usr-provider-1',
    });
    expect(delivered.bookingStatus).toBe('handed_over');

    const completed = await rahiService.advanceBookingStage({
      bookingId: deliveryOrder.booking!.id,
      nextStatus: 'completed',
      actorUserId: 'usr-provider-1',
    });
    expect(completed.settlementStatus).toBe('settled');

    // Chat authorization succeeds once booking exists
    const unlockedConv = await rahiService.getOrCreateConversation({
      customerId,
      providerId: 'prv-1',
      listingId: dualFood.id,
    });
    const msg = await rahiService.sendMessage({
      conversationId: unlockedConv.id,
      senderId: customerId,
      text: 'Thank you for the quick delivery!',
    });
    expect(msg.text).toContain('Thank you');
  });

  it('supports multiple Food establishments per provider, storefront redaction, multi-item cart checkout, and atomic stock deduction & cancel restore', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const customerId = 'usr-customer-1';

    // 1. Provider prv-3 owns multiple distinct establishments (Annapurna Restaurant & Sunita Tiffin Service)
    const prv3Ests = await rahiService.listProviderFoodEstablishments('prv-3');
    expect(prv3Ests.length).toBeGreaterThanOrEqual(2);
    expect(new Set(prv3Ests.map((e) => e.id)).size).toBe(prv3Ests.length);

    // 2. Storefront redacts private address & phone before booking
    const lockedStorefront = await rahiService.getFoodEstablishmentDetail(
      'est-food-annapurna',
      indore,
      customerId,
    );
    expect(lockedStorefront).not.toBeNull();
    expect(lockedStorefront!.hasActiveBooking).toBe(false);
    expect(lockedStorefront!.establishment.privateAddress).toBeUndefined();
    expect(lockedStorefront!.provider.contactPhone).toBe('');

    // 3. Reject mixing items from two different establishments in one order
    await expect(
      rahiService.createBookingAndPay({
        userId: customerId,
        listingId: 'lst-food-8', // est-food-annapurna
        establishmentId: 'est-food-annapurna',
        items: [
          { listingId: 'lst-food-8', quantity: 1 },
          { listingId: 'lst-food-7', quantity: 1 }, // est-food-palasia-cloud
        ],
        quantity: 2,
        fulfillmentMode: 'delivery',
        deliveryAddress: 'Plot 8, Bhawarkua, Indore',
        deliveryDistanceKm: 1.5,
        scheduledAt: new Date().toISOString(),
        method: 'upi_mock',
        idempotencyKey: 'mix-est-reject',
      }),
    ).rejects.toThrow(/CART_MIXED_ESTABLISHMENT/i);

    // 4. Multi-item Food order from Annapurna Restaurant: 2 × Idli Sambar (₹75 del = ₹150) + 1 × Paneer Butter Masala & Naan (₹175 del) = ₹325 total
    const beforeIdli = (await rahiService.getListingDetail('lst-food-8', indore, customerId))!.listing;
    const beforePaneer = (await rahiService.getListingDetail('lst-food-9', indore, customerId))!.listing;
    if (beforeIdli.category !== 'food' || beforePaneer.category !== 'food') {
      throw new Error('Expected food items');
    }

    const multiOrder = await rahiService.createBookingAndPay({
      userId: customerId,
      listingId: 'lst-food-8',
      establishmentId: 'est-food-annapurna',
      items: [
        { listingId: 'lst-food-8', quantity: 2 },
        { listingId: 'lst-food-9', quantity: 1 },
      ],
      quantity: 3,
      fulfillmentMode: 'delivery',
      deliveryAddress: 'Room 12, Vishnupuri, Indore',
      deliveryDistanceKm: 1.0,
      pickupOrDeliverySlot: '12:00 PM – 2:00 PM',
      scheduledAt: new Date().toISOString(),
      method: 'upi_mock',
      idempotencyKey: 'multi-food-order-1',
    });

    expect(multiOrder.transaction.status).toBe('succeeded');
    expect(multiOrder.booking?.establishmentId).toBe('est-food-annapurna');
    expect(multiOrder.booking?.items?.length).toBe(2);
    expect(multiOrder.booking?.quantity).toBe(3);
    expect(multiOrder.booking?.totalPayableMinor).toBe(32500);
    expect(multiOrder.booking?.platformFeeMinor).toBe(3250); // 10%
    expect(multiOrder.booking?.providerEarningMinor).toBe(29250); // ₹292.50

    // Stock deducted for BOTH items
    const afterIdli = (await rahiService.getListingDetail('lst-food-8', indore, customerId))!.listing;
    const afterPaneer = (await rahiService.getListingDetail('lst-food-9', indore, customerId))!.listing;
    if (afterIdli.category !== 'food' || afterPaneer.category !== 'food') throw new Error('Expected food');
    expect(afterIdli.availableServings).toBe(beforeIdli.availableServings - 2);
    expect(afterPaneer.availableServings).toBe(beforePaneer.availableServings - 1);

    // Private storefront details now unlocked after payment confirmation
    const unlockedStorefront = await rahiService.getFoodEstablishmentDetail(
      'est-food-annapurna',
      indore,
      customerId,
    );
    expect(unlockedStorefront!.hasActiveBooking).toBe(true);
    expect(unlockedStorefront!.establishment.privateAddress).toBeTruthy();

    // Cancel multi-item order -> restores stock on ALL line items + reverses settlement + issues full refund
    const cancelRes = await rahiService.cancelBooking({
      bookingId: multiOrder.booking!.id,
      cancelledBy: 'customer',
      actorUserId: customerId,
      reason: 'Ordered wrong items',
    });
    expect(cancelRes.booking.paymentStatus).toBe('refunded');
    expect(cancelRes.refundTransaction?.amountMinor).toBe(32500);

    const restoredIdli = (await rahiService.getListingDetail('lst-food-8', indore, customerId))!.listing;
    const restoredPaneer = (await rahiService.getListingDetail('lst-food-9', indore, customerId))!.listing;
    if (restoredIdli.category !== 'food' || restoredPaneer.category !== 'food') throw new Error('Expected food');
    expect(restoredIdli.availableServings).toBe(beforeIdli.availableServings);
    expect(restoredPaneer.availableServings).toBe(beforePaneer.availableServings);
  });

  it('supports multi-room Stay properties, blocked dates, overlap inventory protection, and cancellation restore', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const customerId = 'usr-customer-1';

    // 1. Property detail redacts private address & phone before booking
    const lockedProp = await rahiService.getStayPropertyDetail('stp-stay-indore-palace', indore, customerId);
    expect(lockedProp).not.toBeNull();
    expect(lockedProp!.property.privateAddress).toBeUndefined();
    expect(lockedProp!.provider.contactPhone).toBe('Hidden until booking');
    expect(lockedProp!.roomTypes.length).toBeGreaterThanOrEqual(2);

    // 2. Create a new StayProperty + room type with a blocked date & 2 rooms inventory
    const prop = await rahiService.createOrUpdateStayProperty({
      providerId: 'prv-3',
      name: 'Ujjain Heritage Suites',
      propertyType: 'hotel',
      description: 'Boutique suites near Freeganj',
      publicLocation: indore,
      privateAddress: 'Plot 12, Freeganj',
      propertyAmenities: ['Wi-Fi', 'Parking', 'Reception'],
      checkInTime: '12:00 PM',
      checkOutTime: '11:00 AM',
      houseRules: ['Valid ID required'],
      status: 'active',
    });

    const roomType = await rahiService.createOrUpdateListing({
      providerId: 'prv-3',
      propertyId: prop.id,
      propertyBusinessName: prop.name,
      roomTypeName: 'Suite Room',
      category: 'stay',
      title: 'Suite Room — Ujjain Heritage Suites',
      description: 'Spacious AC suite',
      images: ['/assets/stays/stay-studio.jpg'],
      publicLocation: indore,
      privateAddress: 'Plot 12, Freeganj',
      priceMinor: 200000,
      currency: 'INR',
      status: 'active',
      viewCount: 0,
      unlockCount: 0,
      saveCount: 0,
      publishingFeePaid: true,
      contactPreferences: ['chat', 'phone'],
      propertyType: 'hotel',
      totalRooms: 2,
      availableRooms: 2,
      maxAdults: 2,
      maxChildren: 1,
      blockedDates: ['2027-01-15'],
      billingPeriod: 'night',
      depositMinor: 0,
      furnishing: 'furnished',
      amenities: ['Wi-Fi', 'AC'],
      availableFrom: '2027-01-01',
      minStayLabel: '1 night minimum',
      bedrooms: 1,
      bathrooms: 1,
      houseRules: ['Valid ID required'],
      preferredTenants: 'anyone',
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    });

    // Reject blocked date booking
    await expect(
      rahiService.createBookingAndPay({
        userId: customerId,
        listingId: roomType.id,
        quantity: 1,
        roomsCount: 1,
        adultsCount: 2,
        childrenCount: 0,
        nightsCount: 1,
        scheduledAt: '2027-01-15T12:00:00.000Z',
        checkOutAt: '2027-01-16T11:00:00.000Z',
        method: 'upi_mock',
        idempotencyKey: `tx-stay-blocked-${Date.now()}`,
      }),
    ).rejects.toThrow(/blocked\/unavailable/i);

    // Book 2 rooms for 2 nights on unblocked dates -> total = ₹2000 * 2 * 2 = ₹8000 (800000 paise)
    const bookingRes = await rahiService.createBookingAndPay({
      userId: customerId,
      listingId: roomType.id,
      quantity: 4,
      roomsCount: 2,
      adultsCount: 3,
      childrenCount: 1,
      nightsCount: 2,
      scheduledAt: '2027-01-20T12:00:00.000Z',
      checkOutAt: '2027-01-22T11:00:00.000Z',
      method: 'upi_mock',
      idempotencyKey: `tx-stay-ok-${Date.now()}`,
    });
    expect(bookingRes.booking?.propertyId).toBe(prop.id);
    expect(bookingRes.booking?.roomsCount).toBe(2);
    expect(bookingRes.booking?.nightsCount).toBe(2);
    expect(bookingRes.booking?.totalPayableMinor).toBe(800000);

    // Overlapping date booking for 1 room fails cleanly because 2/2 rooms are occupied
    await expect(
      rahiService.createBookingAndPay({
        userId: customerId,
        listingId: roomType.id,
        quantity: 1,
        roomsCount: 1,
        adultsCount: 1,
        scheduledAt: '2027-01-21T12:00:00.000Z',
        checkOutAt: '2027-01-23T11:00:00.000Z',
        method: 'upi_mock',
        idempotencyKey: `tx-stay-overlap-${Date.now()}`,
      }),
    ).rejects.toThrow(/No rooms of this type remain available/i);

    // Property private address unlocks post-booking
    const unlockedProp = await rahiService.getStayPropertyDetail(prop.id, indore, customerId);
    expect(unlockedProp?.property.privateAddress).toBe('Plot 12, Freeganj');

    // Cancel booking restores room availability cleanly
    await rahiService.cancelBooking({
      bookingId: bookingRes.booking!.id,
      cancelledBy: 'customer',
      actorUserId: customerId,
      reason: 'Trip postponed',
    });
    const afterCancelRoom = (await rahiService.getListingDetail(roomType.id, indore, customerId))!.listing;
    if (afterCancelRoom.category !== 'stay') throw new Error('Expected stay');
    expect(afterCancelRoom.availableRooms).toBe(2);
    expect(afterCancelRoom.status).toBe('active');
  });
});
