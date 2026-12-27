import { beforeEach, describe, expect, it } from 'vitest';
import { rahiService } from '@/services/mock/rahiService';
import { mockDb } from '@/services/mock/mockDatabase';
import { isProfileComplete } from '@/features/auth/profileCompleteness';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import type { User } from '@/types/domain';

describe('Guest-first backend authorization & profile completeness', () => {
  beforeEach(() => {
    mockDb.reset();
  });

  it('allows guests to discover sanitized listings without private contact or exact addresses', async () => {
    const items = await rahiService.discoverListings({
      userLocation: PRESET_INDIAN_LOCATIONS[0]!,
      filters: { query: '', sortBy: 'distance', verifiedOnly: false, maxDistanceKm: 25 },
      userId: undefined,
    });

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.hasActiveBooking).toBe(false);
      expect(item.listing.privateAddress).toBeUndefined();
    }
  });

  it('provides sanitized public listing previews without private contact or addresses', async () => {
    const loc = PRESET_INDIAN_LOCATIONS[0]!;
    const preview = await rahiService.getPublicListingPreview('lst-stay-1', loc);
    expect(preview).not.toBeNull();
    expect(preview!.hasActiveBooking).toBe(false);
    expect(preview!.listing.privateAddress).toBeUndefined();
    expect(preview!.provider.contactPhone).toBe('');
    expect(preview!.provider.contactWhatsApp).toBeUndefined();
    expect(preview!.provider.contactEmail).toBeUndefined();
    expect(preview!.provider.bio).toBe('');
  });

  it('rejects unauthenticated requests to restricted listing details and actions', async () => {
    const loc = PRESET_INDIAN_LOCATIONS[0]!;
    await expect(rahiService.getListingDetail('lst-stay-1', loc, undefined)).rejects.toThrow(
      /UNAUTHORIZED/i,
    );
    await expect(
      rahiService.getListingDetail('lst-stay-1', loc, 'non-existent-user'),
    ).rejects.toThrow(/UNAUTHORIZED/i);
    await expect(
      rahiService.createBookingAndPay({
        userId: '',
        listingId: 'lst-stay-1',
        quantity: 1,
        scheduledAt: new Date().toISOString(),
        method: 'upi_mock',
        idempotencyKey: 'idem-guest-test',
      }),
    ).rejects.toThrow(/UNAUTHORIZED/i);
  });

  it('validates required profile completeness fields (name, contact, location)', () => {
    const now = new Date().toISOString();
    const incompleteUser: User = {
      id: 'usr-new',
      name: 'Rahi Member',
      phone: '9826099000',
      roles: ['customer'],
      activeRole: 'customer',
      preferredLanguage: 'en',
      savedAddresses: [],
      blockedUserIds: [],
      onboardingCompleted: true,
      profileCompleted: false,
      isDemoAccount: false,
      createdAt: now,
      updatedAt: now,
    };

    expect(isProfileComplete(incompleteUser)).toBe(false);
    expect(
      isProfileComplete({
        ...incompleteUser,
        name: 'Aarti Sharma',
        homeLocation: PRESET_INDIAN_LOCATIONS[0],
        profileCompleted: true,
      }),
    ).toBe(true);
  });
});
