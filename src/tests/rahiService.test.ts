import { describe, expect, it } from 'vitest';
import { rahiService } from '@/services/mock/rahiService';
import { calculateHaversineKm, PRESET_INDIAN_LOCATIONS } from '@/utils/geo';

describe('Geo & Haversine Distance', () => {
  it('computes realistic Indore to Bhopal distance (~170-195 km)', () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const bhopal = PRESET_INDIAN_LOCATIONS[4]!;
    const km = calculateHaversineKm(indore.coordinates, bhopal.coordinates);
    expect(km).toBeGreaterThan(150);
    expect(km).toBeLessThan(210);
  });
});

describe('MockRahiService Core Marketplace Workflows', () => {
  it('masks private addresses before contact unlock and reveals them after ₹9 payment', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;
    const userId = 'usr-customer-1';

    // lst-stay-1 is locked initially for usr-customer-1
    const locked = await rahiService.getListingDetail('lst-stay-1', indore, userId);
    expect(locked?.isUnlocked).toBe(false);
    expect(locked?.listing.privateAddress).toBeUndefined();
    expect(locked?.provider.contactPhone).toBe('');

    // Process ₹9 contact unlock payment
    const payRes = await rahiService.processContactUnlockPayment({
      userId,
      listingId: 'lst-stay-1',
      method: 'upi_mock',
      idempotencyKey: 'test-idem-1',
    });
    expect(payRes.transaction.status).toBe('succeeded');
    expect(payRes.transaction.amountMinor).toBe(900);
    expect(payRes.entitlement).toBeDefined();

    // Subsequent call prevents duplicate charge and returns existing transaction
    const repeatPay = await rahiService.processContactUnlockPayment({
      userId,
      listingId: 'lst-stay-1',
      method: 'card_mock',
      idempotencyKey: 'test-idem-2',
    });
    expect(repeatPay.transaction.id).toBe(payRes.transaction.id);

    // Now private address and phone are revealed
    const unlocked = await rahiService.getListingDetail('lst-stay-1', indore, userId);
    expect(unlocked?.isUnlocked).toBe(true);
    expect(unlocked?.listing.privateAddress).toBeTruthy();
    expect(unlocked?.provider.contactPhone).toBeTruthy();
  });

  it('prevents contact unlock payment when listing is unavailable', async () => {
    await rahiService.updateListingStatus('lst-food-2', 'unavailable');
    await expect(
      rahiService.processContactUnlockPayment({
        userId: 'usr-customer-1',
        listingId: 'lst-food-2',
        method: 'upi_mock',
        idempotencyKey: 'test-unavail',
      }),
    ).rejects.toThrow(/unavailable/i);
  });

  it('connects Admin verification approval, ₹29 publishing, and Customer discovery', async () => {
    const indore = PRESET_INDIAN_LOCATIONS[0]!;

    // Admin approves pending food verification for usr-provider-2
    await rahiService.reviewVerificationRequest('ver-req-pending-1', 'approved', 'Approved in test');
    const prv2 = await rahiService.getProviderByUserId('usr-provider-2');
    expect(prv2?.categoryVerification.food).toBe('approved');

    // Provider creates draft and pays ₹29 publishing fee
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

    const pub = await rahiService.processListingPublishPayment({
      userId: 'usr-provider-2',
      listingId: draft.id,
      method: 'upi_mock',
      idempotencyKey: 'pub-test-1',
    });
    expect(pub.transaction.amountMinor).toBe(2900);
    expect(pub.listing.status).toBe('pending_review');

    // Admin approves listing live -> appears in customer discovery
    await rahiService.updateListingStatus(draft.id, 'active');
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

  it('interprets English and Hindi voice assistant intents deterministically', async () => {
    const veg = await rahiService.interpretVoiceQuery('Find vegetarian food near me', 'en');
    expect(veg.intent).toBe('search_food');
    expect(veg.filters?.dietary).toBe('veg');

    const hi = await rahiService.interpretVoiceQuery('Change my language to Hindi', 'en');
    expect(hi.intent).toBe('switch_language');
    expect(hi.languageChange).toBe('hi');

    const stay = await rahiService.interpretVoiceQuery('Show rooms under ₹5,000', 'en');
    expect(stay.intent).toBe('search_stay');
    expect(stay.filters?.maxPriceMinor).toBe(500000);
  });

  it('generates unique referral codes, blocks duplicate/self-referrals, and credits ₹100 after first booking', async () => {
    const custSummary = await rahiService.getReferralSummary('usr-customer-1');
    const provSummary = await rahiService.getReferralSummary('usr-provider-1');

    expect(custSummary.referralCode).toBe('RAAHI-AARAV72');
    expect(provSummary.referralCode).toBe('RAAHI-MEERA64');
    expect(custSummary.referralCode).not.toBe(provSummary.referralCode);
    expect(custSummary.totalEarningsMinor).toBe(20000);
    expect(custSummary.successfulReferrals).toBe(2);

    // Self-referral blocked (own phone number)
    await expect(
      rahiService.recordReferralInvite({
        userId: 'usr-customer-1',
        friendName: 'Aarav Copy',
        friendPhone: '9826011223',
      }),
    ).rejects.toThrow(/SELF_REFERRAL/i);

    // Valid new invite creates 'invited' state
    const invited = await rahiService.recordReferralInvite({
      userId: 'usr-customer-1',
      friendName: 'Tarun Gupta',
      friendPhone: '9893012345',
    });
    expect(invited.status).toBe('invited');

    // Duplicate referral blocked
    await expect(
      rahiService.recordReferralInvite({
        userId: 'usr-customer-1',
        friendName: 'Tarun Duplicate',
        friendPhone: '9893012345',
      }),
    ).rejects.toThrow(/DUPLICATE_REFERRAL/i);

    // Complete first eligible booking -> settles ₹100 reward into Raahi Wallet transaction history
    const settled = await rahiService.completeReferralReward({
      referralRecordId: invited.id,
    });
    expect(settled.record.status).toBe('rewarded');
    expect(settled.transaction.purpose).toBe('referral_reward');
    expect(settled.transaction.amountMinor).toBe(10000);

    const txHistory = await rahiService.listUserTransactions('usr-customer-1');
    expect(txHistory.some((tx) => tx.id === settled.transaction.id)).toBe(true);
  });
});
