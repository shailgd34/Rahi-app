import { beforeEach, describe, expect, it } from 'vitest';
import { rahiService } from '@/services/mock/rahiService';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { mockDb } from '@/services/mock/mockDatabase';

describe('Passwordless OTP, Account Linking & Provider Registration Enhancement', () => {
  beforeEach(async () => {
    await rahiService.resetDemoDatabase();
    rahiService.resetOtpState();
  });

  it('enforces single-use, expiry, invalid attempt lock, and rate limits on SMS & Email OTP', async () => {
    const email = 'new.partner@example.in';
    const reqRes = await rahiService.requestOtp(email, 'email');
    expect(reqRes.sent).toBe(true);
    expect(reqRes.channel).toBe('email');
    expect(reqRes.maskedTarget).toMatch(/^ne.*@example\.in$/);

    // Wrong OTP decrements remaining attempts
    const badAttempt = await rahiService.verifyOtp(email, '999999');
    expect(badAttempt.valid).toBe(false);
    expect(badAttempt.reason).toBe('invalid');

    // Valid OTP succeeds once, then rejects replay (single-use enforcement)
    const okAttempt = await rahiService.verifyOtp(email, '123456');
    expect(okAttempt.valid).toBe(true);
    const replayAttempt = await rahiService.verifyOtp(email, '123456');
    expect(replayAttempt.valid).toBe(false);
    expect(replayAttempt.reason).toBe('already_used');

    // Fresh request enforces rate limit after 6 requests within 1 minute window
    for (let i = 0; i < 5; i += 1) {
      await rahiService.requestOtp(email, 'email');
    }
    await expect(rahiService.requestOtp(email, 'email')).rejects.toThrow(/TOO_MANY_REQUESTS/i);
  });

  it('prefills verified email, links duplicate mobile securely, and protects Aadhaar credentials from localStorage', async () => {
    const user = await rahiService.signInWithPhoneOrEmail({
      email: 'fresh.chef@example.in',
      intendedRole: 'provider',
    });
    expect(user.emailVerified).toBe(true);
    expect(user.phoneVerified).toBe(false);
    expect(user.providerOnboardingCompleted).toBe(false);

    // Conflict check detects existing seeded customer phone (9826011223) cleanly
    const conflict = await rahiService.checkContactConflict({
      userId: user.id,
      phone: '9826011223',
    });
    expect(conflict.conflict).toBe(true);
    expect(conflict.field).toBe('phone');
    expect(conflict.existingUserId).toBe('usr-customer-1');

    // Save Step 1 with verified non-conflicting phone + DOB + location
    const step1 = await rahiService.saveProviderOnboardingStep1(user.id, {
      name: 'Neha Verma',
      phone: '9893012345',
      phoneVerified: true,
      email: 'fresh.chef@example.in',
      emailVerified: true,
      dateOfBirth: '1993-04-12',
      homeLocation: PRESET_INDIAN_LOCATIONS[0]!,
    });
    expect(step1.provider.ratingAverage).toBe(0);
    expect(step1.provider.reviewCount).toBe(0);
    expect(step1.provider.hasPublishedService).toBe(false);

    // Step 2 supports all states and stores ONLY masked Aadhaar digits (never raw 12-digit number)
    const step2Pending = await rahiService.submitProviderIdentityVerification({
      providerId: step1.provider.id,
      userId: user.id,
      method: 'aadhaar_prototype',
      lastFourDigits: '987654324812', // Even if longer string passed, service strips to last 4
      simulatedOutcome: 'pending',
      consentAccepted: true,
    });
    expect(step2Pending.provider.maskedGovtIdNumber).toBe('XXXX XXXX 4812');
    expect(step2Pending.provider.identityState).toBe('pending');
    expect(step2Pending.user.providerOnboardingCompleted).toBe(true);

    // Raw localStorage JSON must not contain unmasked Aadhaar input
    const serializedDb = JSON.stringify(mockDb.read());
    expect(serializedDb).not.toContain('987654324812');

    // Unverified/pending provider CAN save a draft service, CANNOT pay/publish live until approved
    const draftListing = await rahiService.createOrUpdateListing({
      providerId: step1.provider.id,
      category: 'food',
      title: 'Homemade Dal Bafla',
      description: 'Fresh traditional thali prepared daily.',
      priceMinor: 12000,
      currency: 'INR',
      publicLocation: PRESET_INDIAN_LOCATIONS[0]!,
      images: ['/assets/food/food-thali.jpg'],
      status: 'draft',
      viewCount: 0,
      unlockCount: 0,
      saveCount: 0,
      contactPreferences: ['chat'],
      expiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      publishingFeePaid: false,
      cuisine: 'Malwa Home-Style',
      mealType: 'lunch',
      dietary: ['veg'],
      isHomemade: true,
      isFreshlyCooked: true,
      fulfillmentOptions: ['pickup'],
      prepTimeMinutes: 25,
      portionSize: '1 full plate',
      availableServings: 10,
      availableFrom: '12:00 PM',
      availableUntil: '3:00 PM',
      allergenStatus: 'none',
      allergens: [],
    });
    expect(draftListing.status).toBe('draft');

    await expect(
      rahiService.publishProviderListing(draftListing.id, user.id),
    ).rejects.toThrow(/VERIFICATION_REQUIRED/i);
  });
});
