import type {
  AppSettings,
  ContactEntitlement,
  Conversation,
  Listing,
  ListingFilterState,
  ListingStatus,
  Location,
  Message,
  Notification,
  PaymentMethod,
  ProviderProfile,
  ProviderReview,
  ReferralRecord,
  ReferralSummary,
  Report,
  ServiceCategory,
  SupportedLanguage,
  SupportRequest,
  Transaction,
  User,
  VehicleInfo,
  VerificationRequest,
  VerificationStatus,
} from '@/types/domain';
import type { DiscoveryListingResult, IRahiService, ListingInput, VoiceIntentResult } from '@/services/interfaces';
import { mockDb } from './mockDatabase';
import { calculateHaversineKm } from '@/utils/geo';
import { useUIStore } from '@/stores/useUIStore';
import { getExportRuntime } from '@/stores/exportSupport';
import { SAMPLE_PROVIDER_LISTINGS } from '@/features/listings/sampleProviderListings';

const DEMO_OTP = '123456';
const REFERRAL_REWARD_MINOR = 10000; // ₹100 wallet reward

function normalizePhoneDigits(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return undefined;
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function maskIndianPhone(phone?: string): string | undefined {
  const norm = normalizePhoneDigits(phone);
  if (!norm || norm.length < 6) return undefined;
  return `+91 ${norm.slice(0, 2)}••• ••${norm.slice(-3)}`;
}

function buildUserReferralCode(user: Pick<User, 'id' | 'name'>): string {
  if (user.id === 'usr-customer-1') return 'RAAHI-AARAV72';
  if (user.id === 'usr-provider-1') return 'RAAHI-MEERA64';
  const alpha = user.name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5) || 'RAHI';
  let sum = 0;
  for (let i = 0; i < user.id.length; i += 1) {
    sum = (sum * 31 + user.id.charCodeAt(i)) % 900;
  }
  const suffix = String((sum % 90) + 10);
  return `RAAHI-${alpha}${suffix}`;
}

function creditReferralRewardInDraft(
  draft: ReturnType<typeof mockDb.read>,
  rec: ReferralRecord,
  now: string,
): Transaction {
  const rewardMinor = rec.rewardMinor || REFERRAL_REWARD_MINOR;
  const tx: Transaction = {
    id: `tx-ref-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    userId: rec.referrerUserId,
    purpose: 'referral_reward',
    listingId: '',
    listingTitle: `Referral Reward — ${rec.referredName}`,
    category: 'food',
    amountMinor: rewardMinor,
    currency: draft.appSettings.currency,
    method: 'wallet_mock',
    status: 'succeeded',
    receiptNumber: `RHI-REF-${Math.floor(10000 + Math.random() * 90000)}`,
    createdAt: now,
    updatedAt: now,
  };

  rec.status = 'rewarded';
  rec.completedBookingAt = rec.completedBookingAt ?? now;
  rec.rewardedAt = now;
  rec.walletTransactionId = tx.id;

  draft.transactions.unshift(tx);
  draft.notifications.unshift({
    id: `ntf-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    userId: rec.referrerUserId,
    targetRole: 'customer',
    type: 'wallet_credit',
    title: '₹100 referral reward credited',
    body: `${rec.referredName} completed their first booking. ₹100 was added to your Rahi Wallet.`,
    relatedId: rec.id,
    actionRoute: '/app/account/refer/history',
    isRead: false,
    createdAt: now,
  });

  return tx;
}

async function simulateNetworkDelay(): Promise<void> {
  const exp = getExportRuntime();
  if (exp) {
    if (exp.holdLoading) {
      return new Promise<void>(() => {});
    }
    if (exp.offlineSimulated) {
      throw new Error('OFFLINE: You appear to be offline. Check your connection and retry.');
    }
    if (exp.serverErrorSimulated) {
      throw new Error('SERVER_ERROR: Simulated service error occurred. Please try again.');
    }
    return;
  }

  const { isOfflineSimulated, isSlowNetworkSimulated, isServerErrorSimulated } =
    useUIStore.getState();

  if (isOfflineSimulated) {
    throw new Error('OFFLINE: You appear to be offline. Check your connection and retry.');
  }
  if (isServerErrorSimulated) {
    throw new Error('SERVER_ERROR: Simulated service error occurred. Please try again.');
  }

  const delayMs = isSlowNetworkSimulated ? 1400 : 180;
  await new Promise((resolve) => setTimeout(resolve, delayMs));
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class MockRahiService implements IRahiService {
  async requestOtp(target: string): Promise<{ sent: boolean; demoOtpHint: string; expiresInSec: number }> {
    await simulateNetworkDelay();
    if (!target.trim()) {
      throw new Error('Phone or email is required');
    }
    return {
      sent: true,
      demoOtpHint: DEMO_OTP,
      expiresInSec: 300,
    };
  }

  async verifyOtp(_target: string, code: string): Promise<{ valid: boolean; reason?: 'invalid' | 'expired' }> {
    await simulateNetworkDelay();
    if (code === '000000') {
      return { valid: false, reason: 'expired' };
    }
    if (code === '999999') {
      return { valid: false, reason: 'invalid' };
    }
    if (/^\d{6}$/.test(code)) {
      return { valid: true };
    }
    return { valid: false, reason: 'invalid' };
  }

  async signInWithPhoneOrEmail(params: {
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
  }): Promise<User> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const existing = db.users.find(
      (u) =>
        (params.phone && u.phone === params.phone) ||
        (params.email && u.email?.toLowerCase() === params.email.toLowerCase()),
    );
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const created: User = {
      id: makeId('usr'),
      name: params.name?.trim() || 'Rahi Member',
      phone: params.phone,
      email: params.email,
      roles: ['customer'],
      activeRole: 'customer',
      preferredLanguage: 'en',
      savedAddresses: [],
      blockedUserIds: [],
      onboardingCompleted: true,
      profileCompleted: Boolean(params.name?.trim()),
      isDemoAccount: true,
      createdAt: now,
      updatedAt: now,
    };

    mockDb.update((draft) => {
      draft.users.push(created);
      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: created.id,
        targetRole: 'customer',
        type: 'support_update',
        title: 'Welcome to Rahi',
        body: 'Explore nearby homemade food, shared rides, and stays around you.',
        actionRoute: '/app',
        isRead: false,
        createdAt: now,
      });
    });

    return created;
  }

  async signInWithSocial(provider: 'google' | 'apple' | 'facebook'): Promise<User> {
    await simulateNetworkDelay();
    const label = provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Facebook';
    return this.signInWithPhoneOrEmail({
      email: `rahi.${provider}@example.in`,
      name: `Rahi ${label} User`,
      isNewAccount: true,
    });
  }

  async signInDemoUser(preset: 'customer' | 'provider'): Promise<User> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const targetId = preset === 'provider' ? 'usr-provider-1' : 'usr-customer-1';
    const found = db.users.find((u) => u.id === targetId);
    if (!found) {
      throw new Error('Demo account not found. Try resetting demo data.');
    }
    return found;
  }

  async signInDemoAdmin(passcode: string): Promise<boolean> {
    await simulateNetworkDelay();
    return passcode === 'RAHI-ADMIN-2026' || passcode === 'admin123';
  }

  async getUserById(userId: string): Promise<User | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return db.users.find((u) => u.id === userId) ?? null;
  }

  async updateUserProfile(userId: string, patch: Partial<User>): Promise<User> {
    await simulateNetworkDelay();
    let updated: User | null = null;
    mockDb.update((draft) => {
      const idx = draft.users.findIndex((u) => u.id === userId);
      if (idx === -1) return;
      const prev = draft.users[idx]!;
      updated = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      draft.users[idx] = updated;
    });
    if (!updated) throw new Error('User not found');
    return updated;
  }

  async getProviderByUserId(userId: string): Promise<ProviderProfile | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return db.providers.find((p) => p.userId === userId) ?? null;
  }

  async ensureProviderProfile(
    userId: string,
    preferredCategory?: ServiceCategory,
  ): Promise<ProviderProfile> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const existing = db.providers.find((p) => p.userId === userId);
    if (existing) {
      if (preferredCategory && !existing.categories.includes(preferredCategory)) {
        let updatedExisting: ProviderProfile = existing;
        mockDb.update((draft) => {
          const idx = draft.providers.findIndex((p) => p.id === existing.id);
          if (idx !== -1) {
            updatedExisting = {
              ...draft.providers[idx]!,
              categories: [...draft.providers[idx]!.categories, preferredCategory],
              updatedAt: new Date().toISOString(),
            };
            draft.providers[idx] = updatedExisting;
          }
        });
        return updatedExisting;
      }
      return existing;
    }

    const now = new Date().toISOString();
    const user = db.users.find((u) => u.id === userId);
    const created: ProviderProfile = {
      id: makeId('prv'),
      userId,
      displayName: user?.name || 'Rahi Provider',
      providerType: 'individual',
      bio: 'Local service provider on Rahi.',
      avatarUrl: user?.avatarUrl || '/assets/avatars/user-aarav.jpg',
      city: 'Indore',
      countryCode: 'IN',
      categories: preferredCategory ? [preferredCategory] : ['food'],
      verificationStatus: 'unverified',
      categoryVerification: {
        food: 'unverified',
        ride: 'unverified',
        stay: 'unverified',
      },
      contactPhone: user?.phone || '9826000000',
      preferredContactMethods: ['chat', 'phone'],
      ratingAverage: 4.9,
      reviewCount: 2,
      completedConnections: 4,
      createdAt: now,
      updatedAt: now,
    };

    const sampleTitle =
      preferredCategory === 'ride'
        ? 'Shared City Ride'
        : preferredCategory === 'stay'
          ? 'Furnished Room Stay'
          : 'Homemade Meal';

    mockDb.update((draft) => {
      draft.providers.push(created);
      draft.providerReviews.unshift(
        {
          id: makeId('rev'),
          providerId: created.id,
          listingId: 'lst-demo-1',
          category: preferredCategory ?? 'food',
          listingTitle: sampleTitle,
          customerName: 'Rohit Sharma',
          rating: 5,
          comment: 'Prompt response, clean quality, and very smooth coordination.',
          verifiedContact: true,
          createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
        },
        {
          id: makeId('rev'),
          providerId: created.id,
          listingId: 'lst-demo-2',
          category: preferredCategory ?? 'food',
          listingTitle: sampleTitle,
          customerName: 'Sneha Verma',
          rating: 4.8,
          comment: 'Helpful and punctual experience. Would happily recommend.',
          verifiedContact: true,
          createdAt: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
        },
      );
      const u = draft.users.find((item) => item.id === userId);
      if (u && !u.roles.includes('provider')) {
        u.roles.push('provider');
      }
    });

    return created;
  }

  async getProviderById(providerId: string): Promise<ProviderProfile | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return db.providers.find((p) => p.id === providerId) ?? null;
  }

  async listAllProviders(): Promise<ProviderProfile[]> {
    await simulateNetworkDelay();
    return mockDb.read().providers;
  }

  async listAllUsers(): Promise<User[]> {
    await simulateNetworkDelay();
    return mockDb.read().users;
  }

  async updateProviderProfile(
    providerId: string,
    patch: Partial<ProviderProfile>,
  ): Promise<ProviderProfile> {
    await simulateNetworkDelay();
    let updated: ProviderProfile | null = null;
    mockDb.update((draft) => {
      const idx = draft.providers.findIndex((p) => p.id === providerId);
      if (idx === -1) return;
      updated = {
        ...draft.providers[idx]!,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      draft.providers[idx] = updated;
    });
    if (!updated) throw new Error('Provider not found');
    return updated;
  }

  async saveProviderVehicle(
    providerId: string,
    vehicle: Omit<VehicleInfo, 'id'> & { id?: string },
  ): Promise<VehicleInfo> {
    await simulateNetworkDelay();
    const saved: VehicleInfo = {
      ...vehicle,
      id: vehicle.id || makeId('veh'),
    };
    mockDb.update((draft) => {
      const provider = draft.providers.find((p) => p.id === providerId);
      if (!provider) throw new Error('Provider not found');
      const existing = provider.savedVehicles ?? [];
      const idx = existing.findIndex((v) => v.id === saved.id);
      if (idx !== -1) {
        existing[idx] = saved;
      } else {
        existing.unshift(saved);
      }
      provider.savedVehicles = existing;
      provider.updatedAt = new Date().toISOString();
    });
    return saved;
  }

  async deleteProviderVehicle(providerId: string, vehicleId: string): Promise<void> {
    await simulateNetworkDelay();
    mockDb.update((draft) => {
      const provider = draft.providers.find((p) => p.id === providerId);
      if (!provider) return;
      provider.savedVehicles = (provider.savedVehicles ?? []).filter((v) => v.id !== vehicleId);
      provider.updatedAt = new Date().toISOString();
    });
  }

  async listProviderReviews(providerId: string): Promise<ProviderReview[]> {
    await simulateNetworkDelay();
    return mockDb
      .read()
      .providerReviews.filter((r) => r.providerId === providerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async submitCustomerReview(payload: {
    providerId: string;
    listingId: string;
    listingTitle: string;
    category: ServiceCategory;
    customerName: string;
    rating: number;
    comment: string;
  }): Promise<ProviderReview> {
    await simulateNetworkDelay();
    const created: ProviderReview = {
      id: makeId('rev'),
      providerId: payload.providerId,
      listingId: payload.listingId,
      listingTitle: payload.listingTitle,
      category: payload.category,
      customerName: payload.customerName,
      rating: Math.min(5, Math.max(1, payload.rating)),
      comment: payload.comment.trim(),
      verifiedContact: true,
      createdAt: new Date().toISOString(),
    };

    mockDb.update((draft) => {
      draft.providerReviews.unshift(created);
      const provider = draft.providers.find((p) => p.id === payload.providerId);
      if (provider) {
        const providerRevs = draft.providerReviews.filter((r) => r.providerId === provider.id);
        const total = providerRevs.reduce((acc, r) => acc + r.rating, 0);
        provider.reviewCount = Math.max(provider.reviewCount + 1, providerRevs.length);
        provider.ratingAverage = Number((total / Math.max(1, providerRevs.length)).toFixed(1));
        provider.updatedAt = new Date().toISOString();
      }
    });

    return created;
  }

  async replyToProviderReview(reviewId: string, replyText: string): Promise<ProviderReview> {
    await simulateNetworkDelay();
    let updated: ProviderReview | null = null;
    mockDb.update((draft) => {
      const rev = draft.providerReviews.find((r) => r.id === reviewId);
      if (!rev) return;
      rev.providerReply = replyText.trim();
      rev.providerRepliedAt = new Date().toISOString();
      updated = rev;
    });
    if (!updated) throw new Error('Review not found');
    return updated;
  }

  async reportProviderReview(reviewId: string, reason: string): Promise<ProviderReview> {
    await simulateNetworkDelay();
    let updated: ProviderReview | null = null;
    mockDb.update((draft) => {
      const rev = draft.providerReviews.find((r) => r.id === reviewId);
      if (!rev) return;
      rev.reportedReason = reason.trim();
      draft.reports.unshift({
        id: makeId('rep'),
        reporterId: rev.providerId,
        targetType: 'listing',
        targetId: rev.listingId,
        targetLabel: `Review by ${rev.customerName} on ${rev.listingTitle}`,
        reason: reason.trim(),
        details: rev.comment,
        status: 'open',
        createdAt: new Date().toISOString(),
      });
      updated = rev;
    });
    if (!updated) throw new Error('Review not found');
    return updated;
  }

  async submitVerificationRequest(
    payload: Omit<VerificationRequest, 'id' | 'status' | 'submittedAt'>,
  ): Promise<VerificationRequest> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    const req: VerificationRequest = {
      ...payload,
      id: makeId('ver-req'),
      status: 'pending',
      submittedAt: now,
    };

    mockDb.update((draft) => {
      let provider = draft.providers.find((p) => p.id === payload.providerId || p.userId === payload.userId);
      if (!provider) {
        provider = {
          id: payload.providerId || makeId('prv'),
          userId: payload.userId,
          displayName: payload.applicantName,
          providerType: payload.providerType,
          businessName: payload.businessName,
          bio: `Local ${payload.category} provider on Rahi.`,
          avatarUrl: payload.profilePhotoUrl,
          city: 'Indore',
          countryCode: payload.countryCode || 'IN',
          dateOfBirth: payload.dateOfBirth,
          address: payload.addressSummary,
          govtIdType: payload.govtIdType,
          maskedGovtIdNumber: payload.maskedGovtIdNumber,
          categories: [payload.category],
          verificationStatus: 'pending',
          categoryVerification: {
            food: payload.category === 'food' ? 'pending' : 'unverified',
            ride: payload.category === 'ride' ? 'pending' : 'unverified',
            stay: payload.category === 'stay' ? 'pending' : 'unverified',
          },
          contactPhone:
            draft.users.find((u) => u.id === payload.userId)?.phone || '9826000000',
          preferredContactMethods: ['chat', 'phone'],
          ratingAverage: 5.0,
          reviewCount: 0,
          completedConnections: 0,
          createdAt: now,
          updatedAt: now,
        };
        draft.providers.push(provider);
        req.providerId = provider.id;
      } else {
        provider.verificationStatus =
          provider.verificationStatus === 'approved' ? 'approved' : 'pending';
        provider.categoryVerification[payload.category] = 'pending';
        if (payload.dateOfBirth) provider.dateOfBirth = payload.dateOfBirth;
        if (payload.addressSummary) provider.address = payload.addressSummary;
        if (payload.profilePhotoUrl) provider.avatarUrl = payload.profilePhotoUrl;
        if (payload.govtIdType) provider.govtIdType = payload.govtIdType;
        if (payload.maskedGovtIdNumber) provider.maskedGovtIdNumber = payload.maskedGovtIdNumber;
        if (!provider.categories.includes(payload.category)) {
          provider.categories.push(payload.category);
        }
        provider.updatedAt = now;
      }

      const user = draft.users.find((u) => u.id === payload.userId);
      if (user) {
        if (!user.roles.includes('provider')) user.roles.push('provider');
        if (payload.dateOfBirth) user.dateOfBirth = payload.dateOfBirth;
        if (payload.addressSummary) user.address = payload.addressSummary;
        if (payload.profilePhotoUrl) user.avatarUrl = payload.profilePhotoUrl;
      }

      draft.verificationRequests.unshift(req);
      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: payload.userId,
        targetRole: 'provider',
        type: 'verification_update',
        title: 'Verification submitted for review',
        body: `Your ${payload.category} documents are queued for admin verification.`,
        actionRoute: '/provider/verification',
        isRead: false,
        createdAt: now,
      });
    });

    return req;
  }

  async getVerificationRequestsForProvider(providerId: string): Promise<VerificationRequest[]> {
    await simulateNetworkDelay();
    return mockDb.read().verificationRequests.filter((v) => v.providerId === providerId);
  }

  async listAllVerificationRequests(): Promise<VerificationRequest[]> {
    await simulateNetworkDelay();
    return mockDb.read().verificationRequests;
  }

  async reviewVerificationRequest(
    requestId: string,
    decision: Extract<VerificationStatus, 'approved' | 'rejected' | 'expired' | 'info_required'>,
    reviewerNote?: string,
  ): Promise<VerificationRequest> {
    await simulateNetworkDelay();
    let updatedReq: VerificationRequest | null = null;
    const now = new Date().toISOString();

    mockDb.update((draft) => {
      const idx = draft.verificationRequests.findIndex((r) => r.id === requestId);
      if (idx === -1) return;
      const req = draft.verificationRequests[idx]!;
      req.status = decision;
      req.reviewerNote = reviewerNote;
      req.reviewedAt = now;
      if (decision === 'approved') {
        req.expiresAt = new Date(Date.now() + 180 * 86400 * 1000).toISOString();
      }
      req.documents = req.documents.map((doc) => ({
        ...doc,
        status: decision === 'approved' ? 'verified' : decision === 'rejected' ? 'rejected' : doc.status,
      }));
      updatedReq = req;

      const provider = draft.providers.find((p) => p.id === req.providerId);
      if (provider) {
        provider.categoryVerification[req.category] = decision;
        const anyApproved = Object.values(provider.categoryVerification).includes('approved');
        provider.verificationStatus = anyApproved ? 'approved' : decision;
        if (decision === 'approved') {
          provider.verifiedAt = now;
          provider.verificationExpiresAt = req.expiresAt;
        }
        provider.updatedAt = now;
      }

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: req.userId,
        targetRole: 'provider',
        type: 'verification_update',
        title:
          decision === 'approved'
            ? `Verification approved (${req.category})`
            : decision === 'rejected'
              ? `Verification needs attention (${req.category})`
              : `Verification expired (${req.category})`,
        body:
          reviewerNote ||
          (decision === 'approved'
            ? 'You can now publish listings in this category.'
            : 'Please review the feedback and resubmit documents.'),
        actionRoute: '/provider/verification',
        isRead: false,
        createdAt: now,
      });
    });

    if (!updatedReq) throw new Error('Verification request not found');
    return updatedReq;
  }

  async discoverListings(params: {
    userLocation: Location;
    filters: ListingFilterState;
    userId?: string;
  }): Promise<DiscoveryListingResult[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const userEntitlements = new Set(
      params.userId
        ? db.entitlements
            .filter((e) => e.userId === params.userId && !e.revokedAt)
            .map((e) => e.listingId)
        : [],
    );

    const { filters, userLocation } = params;
    const q = filters.query.trim().toLowerCase();

    const results: DiscoveryListingResult[] = [];

    for (const listing of db.listings) {
      if (listing.status !== 'active') continue;
      if (filters.category && listing.category !== filters.category) continue;

      const provider = db.providers.find((p) => p.id === listing.providerId);
      if (!provider) continue;

      const distanceKm = calculateHaversineKm(
        userLocation.coordinates,
        listing.publicLocation.coordinates,
      );

      if (distanceKm > filters.maxDistanceKm) continue;
      if (filters.maxPriceMinor && listing.priceMinor > filters.maxPriceMinor) continue;
      if (filters.verifiedOnly && provider.verificationStatus !== 'approved') continue;

      if (q) {
        const haystack = [
          listing.title,
          listing.description,
          listing.publicLocation.label,
          listing.publicLocation.city,
          provider.displayName,
          listing.category === 'food' ? listing.cuisine : '',
          listing.category === 'ride'
            ? `${listing.origin.label} ${listing.destination.label} ${listing.routeStops.join(' ')}`
            : '',
          listing.category === 'stay' ? `${listing.propertyType} ${listing.amenities.join(' ')}` : '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      if (listing.category === 'food') {
        if (filters.cuisine && !listing.cuisine.toLowerCase().includes(filters.cuisine.toLowerCase())) {
          continue;
        }
        if (filters.dietary && !listing.dietary.includes(filters.dietary as never)) {
          continue;
        }
        if (filters.fulfillment && !listing.fulfillmentOptions.includes(filters.fulfillment)) {
          continue;
        }
      }

      if (listing.category === 'ride') {
        if (
          filters.rideDestination &&
          !listing.destination.label.toLowerCase().includes(filters.rideDestination.toLowerCase()) &&
          !listing.routeStops.some((s) =>
            s.toLowerCase().includes(filters.rideDestination!.toLowerCase()),
          )
        ) {
          continue;
        }
        if (filters.minSeats && listing.availableSeats < filters.minSeats) {
          continue;
        }
      }

      if (listing.category === 'stay') {
        if (filters.propertyType && listing.propertyType !== filters.propertyType) {
          continue;
        }
        if (filters.furnishing && listing.furnishing !== filters.furnishing) {
          continue;
        }
        if (
          filters.amenity &&
          !listing.amenities.some((a) => a.toLowerCase().includes(filters.amenity!.toLowerCase()))
        ) {
          continue;
        }
      }

      const isUnlocked = userEntitlements.has(listing.id);
      const safeListing: Listing = isUnlocked
        ? listing
        : { ...listing, privateAddress: undefined };

      results.push({
        listing: safeListing,
        provider: isUnlocked
          ? provider
          : {
              ...provider,
              contactPhone: '',
              contactWhatsApp: undefined,
              contactEmail: undefined,
            },
        distanceKm,
        isUnlocked,
      });
    }

    results.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return a.listing.priceMinor - b.listing.priceMinor;
        case 'price_desc':
          return b.listing.priceMinor - a.listing.priceMinor;
        case 'newest':
          return new Date(b.listing.createdAt).getTime() - new Date(a.listing.createdAt).getTime();
        case 'distance':
        default:
          return a.distanceKm - b.distanceKm;
      }
    });

    return results;
  }

  async getPublicListingPreview(
    listingId: string,
    userLocation: Location,
  ): Promise<DiscoveryListingResult | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const dbListing = db.listings.find((l) => l.id === listingId);
    const isDevMode = Boolean(
      (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV,
    );
    const sampleListing =
      !dbListing && isDevMode
        ? SAMPLE_PROVIDER_LISTINGS.find((l) => l.id === listingId)
        : undefined;
    const listing = dbListing ?? sampleListing;
    if (!listing) return null;
    const provider =
      db.providers.find((p) => p.id === listing.providerId) ??
      (sampleListing ? db.providers[0] : undefined);
    if (!provider) return null;

    const distanceKm = calculateHaversineKm(
      userLocation.coordinates,
      listing.publicLocation.coordinates,
    );

    return {
      listing: { ...listing, privateAddress: undefined },
      provider: {
        ...provider,
        contactPhone: '',
        contactWhatsApp: undefined,
        contactEmail: undefined,
        bio: '',
      },
      distanceKm,
      isUnlocked: false,
    };
  }

  async getListingDetail(
    listingId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<DiscoveryListingResult | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    if (!userId && !getExportRuntime()) {
      throw new Error('UNAUTHORIZED: Please sign in to view complete service details.');
    }
    if (userId && !getExportRuntime() && !db.users.some((u) => u.id === userId)) {
      throw new Error('UNAUTHORIZED: Valid authenticated account required.');
    }
    const dbListing = db.listings.find((l) => l.id === listingId);
    const isDevMode = Boolean(
      (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV,
    );
    const sampleListing =
      !dbListing && isDevMode
        ? SAMPLE_PROVIDER_LISTINGS.find((l) => l.id === listingId)
        : undefined;
    const listing = dbListing ?? sampleListing;
    if (!listing) return null;
    const provider =
      db.providers.find((p) => p.id === listing.providerId) ??
      (sampleListing ? db.providers[0] : undefined);
    if (!provider) return null;

    const isOwner = Boolean(sampleListing || (userId && provider.userId === userId));
    const hasEntitlement = Boolean(
      userId &&
        db.entitlements.some(
          (e) => e.userId === userId && e.listingId === listing.id && !e.revokedAt,
        ),
    );
    const isUnlocked = isOwner || hasEntitlement;
    const distanceKm = calculateHaversineKm(
      userLocation.coordinates,
      listing.publicLocation.coordinates,
    );

    return {
      listing: isUnlocked ? listing : { ...listing, privateAddress: undefined },
      provider: isUnlocked
        ? provider
        : {
            ...provider,
            contactPhone: '',
            contactWhatsApp: undefined,
            contactEmail: undefined,
          },
      distanceKm,
      isUnlocked,
    };
  }

  async listProviderListings(providerId: string): Promise<Listing[]> {
    await simulateNetworkDelay();
    return mockDb
      .read()
      .listings.filter((l) => l.providerId === providerId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async listAllListingsForAdmin(): Promise<Listing[]> {
    await simulateNetworkDelay();
    return mockDb.read().listings;
  }

  async createOrUpdateListing(payload: ListingInput): Promise<Listing> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let saved!: Listing;

    mockDb.update((draft) => {
      if (payload.id) {
        const idx = draft.listings.findIndex((l) => l.id === payload.id);
        if (idx !== -1) {
          const existing = draft.listings[idx]!;
          saved = {
            ...existing,
            ...payload,
            id: existing.id,
            createdAt: existing.createdAt,
            updatedAt: now,
          } as Listing;
          draft.listings[idx] = saved;
          return;
        }
      }

      saved = {
        ...payload,
        id: makeId(`lst-${payload.category}`),
        createdAt: now,
        updatedAt: now,
      } as Listing;
      draft.listings.unshift(saved);
    });

    return saved;
  }

  async updateListingOperationalDetails(
    listingId: string,
    patch: {
      availableServings?: number;
      availableFrom?: string;
      availableUntil?: string;
      availableSeats?: number;
      departureAt?: string;
      status?: ListingStatus;
    },
  ): Promise<Listing> {
    await simulateNetworkDelay();
    let updated: Listing | null = null;
    const now = new Date().toISOString();

    mockDb.update((draft) => {
      const idx = draft.listings.findIndex((l) => l.id === listingId);
      if (idx === -1) return;
      const listing = draft.listings[idx]!;
      if (listing.category === 'food') {
        if (typeof patch.availableServings === 'number') {
          listing.availableServings = Math.max(0, patch.availableServings);
          if (listing.availableServings === 0 && !patch.status) {
            listing.status = 'sold_out';
          }
        }
        if (patch.availableFrom) listing.availableFrom = patch.availableFrom;
        if (patch.availableUntil) listing.availableUntil = patch.availableUntil;
      } else if (listing.category === 'ride') {
        if (typeof patch.availableSeats === 'number') {
          listing.availableSeats = Math.max(0, patch.availableSeats);
          if (listing.availableSeats === 0 && !patch.status) {
            listing.status = 'sold_out';
          }
        }
        if (patch.departureAt) listing.departureAt = patch.departureAt;
      } else if (listing.category === 'stay') {
        if (patch.availableFrom) listing.availableFrom = patch.availableFrom;
      }
      if (patch.status) listing.status = patch.status;
      listing.updatedAt = now;
      updated = listing;
    });

    if (!updated) throw new Error('Listing not found');
    return updated;
  }

  async updateListingStatus(
    listingId: string,
    status: ListingStatus,
    rejectionReason?: string,
  ): Promise<Listing> {
    await simulateNetworkDelay();
    let updated: Listing | null = null;
    const now = new Date().toISOString();

    mockDb.update((draft) => {
      const idx = draft.listings.findIndex((l) => l.id === listingId);
      if (idx === -1) return;
      const listing = draft.listings[idx]!;
      listing.status = status;
      listing.rejectionReason = rejectionReason;
      listing.updatedAt = now;
      updated = listing;

      const provider = draft.providers.find((p) => p.id === listing.providerId);
      if (provider && (status === 'active' || status === 'rejected' || status === 'expired')) {
        draft.notifications.unshift({
          id: makeId('ntf'),
          userId: provider.userId,
          targetRole: 'provider',
          type:
            status === 'active'
              ? 'listing_approved'
              : status === 'rejected'
                ? 'listing_rejected'
                : 'listing_expired',
          title:
            status === 'active'
              ? 'Listing published live'
              : status === 'rejected'
                ? 'Listing requires changes'
                : 'Listing expired',
          body:
            status === 'active'
              ? `"${listing.title}" is now visible to nearby customers.`
              : rejectionReason || `"${listing.title}" status changed to ${status}.`,
          relatedId: listing.id,
          actionRoute: `/provider/services/${listing.id}`,
          isRead: false,
          createdAt: now,
        });
      }

      // Simulate nearby customer discovery notification when a listing goes live
      if (status === 'active') {
        const notifType =
          listing.category === 'food'
            ? 'nearby_food'
            : listing.category === 'ride'
              ? 'nearby_ride'
              : 'nearby_stay';
        draft.notifications.unshift({
          id: makeId('ntf'),
          userId: 'usr-customer-1',
          targetRole: 'customer',
          type: notifType,
          category: listing.category,
          title:
            listing.category === 'food'
              ? 'Food nearby'
              : listing.category === 'ride'
                ? 'New ride'
                : `New stay in ${listing.publicLocation.area}`,
          body:
            listing.category === 'food'
              ? `${listing.title} is available in ${listing.publicLocation.area}.`
              : listing.category === 'ride'
                ? `${listing.title} · ${listing.availableSeats} seats left.`
                : `${listing.title} available nearby.`,
          imageUrl: listing.images[0],
          relatedId: listing.id,
          actionRoute: `/app/listings/${listing.id}`,
          isRead: false,
          createdAt: now,
        });
      }
    });

    if (!updated) throw new Error('Listing not found');
    return updated;
  }

  async deleteListing(listingId: string): Promise<void> {
    await simulateNetworkDelay();
    mockDb.update((draft) => {
      draft.listings = draft.listings.filter((l) => l.id !== listingId);
    });
  }

  async getAppSettings(): Promise<AppSettings> {
    await simulateNetworkDelay();
    return mockDb.read().appSettings;
  }

  async updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    await simulateNetworkDelay();
    let next!: AppSettings;
    mockDb.update((draft) => {
      draft.appSettings = { ...draft.appSettings, ...patch };
      next = draft.appSettings;
    });
    return next;
  }

  async hasContactEntitlement(userId: string, listingId: string): Promise<boolean> {
    const db = mockDb.read();
    return db.entitlements.some(
      (e) => e.userId === userId && e.listingId === listingId && !e.revokedAt,
    );
  }

  async getUserUnlockedListingIds(userId: string): Promise<string[]> {
    const db = mockDb.read();
    return db.entitlements
      .filter((e) => e.userId === userId && !e.revokedAt)
      .map((e) => e.listingId);
  }

  async processContactUnlockPayment(params: {
    userId: string;
    listingId: string;
    method: PaymentMethod;
    idempotencyKey: string;
    simulateOutcome?: 'success' | 'failed' | 'pending';
  }): Promise<{ transaction: Transaction; entitlement?: ContactEntitlement }> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    if (!params.userId || !db.users.some((u) => u.id === params.userId)) {
      throw new Error('UNAUTHORIZED: Please sign in before unlocking contact details.');
    }

    const listing = db.listings.find((l) => l.id === params.listingId);
    if (!listing) {
      throw new Error('Listing not found');
    }
    if (listing.status !== 'active') {
      throw new Error('This listing became unavailable before payment. You were not charged.');
    }

    const existingEnt = db.entitlements.find(
      (e) => e.userId === params.userId && e.listingId === params.listingId && !e.revokedAt,
    );
    if (existingEnt) {
      const existingTx = db.transactions.find((t) => t.id === existingEnt.transactionId);
      if (existingTx) {
        return { transaction: existingTx, entitlement: existingEnt };
      }
    }

    const existingIdempotentTx = db.transactions.find((t) => t.id === params.idempotencyKey);
    if (existingIdempotentTx) {
      const ent = db.entitlements.find((e) => e.transactionId === existingIdempotentTx.id);
      return { transaction: existingIdempotentTx, entitlement: ent };
    }

    const now = new Date().toISOString();
    const outcome = params.simulateOutcome ?? 'success';
    const tx: Transaction = {
      id: params.idempotencyKey || makeId('tx'),
      userId: params.userId,
      purpose: 'contact_unlock',
      listingId: listing.id,
      listingTitle: listing.title,
      category: listing.category,
      amountMinor: db.appSettings.contactUnlockFeeMinor,
      currency: db.appSettings.currency,
      method: params.method,
      status: outcome === 'success' ? 'succeeded' : outcome === 'pending' ? 'pending' : 'failed',
      receiptNumber: `RHI-${Math.floor(100000 + Math.random() * 900000)}`,
      failureReason:
        outcome === 'failed'
          ? 'Simulated bank authorisation declined. No amount was deducted.'
          : undefined,
      createdAt: now,
      updatedAt: now,
    };

    let entitlement: ContactEntitlement | undefined;

    mockDb.update((draft) => {
      draft.transactions.unshift(tx);

      if (outcome === 'success') {
        entitlement = {
          id: makeId('ent'),
          userId: params.userId,
          listingId: listing.id,
          providerId: listing.providerId,
          transactionId: tx.id,
          grantedAt: now,
        };
        draft.entitlements.unshift(entitlement);

        const targetListing = draft.listings.find((l) => l.id === listing.id);
        if (targetListing) {
          targetListing.unlockCount += 1;
        }
        // Automatically settle any eligible pending/registered referral for this user's first completed booking
        const eligibleReferral = (draft.referrals ?? []).find(
          (r) =>
            r.referredUserId === params.userId &&
            (r.status === 'registered' || r.status === 'pending'),
        );
        if (eligibleReferral) {
          creditReferralRewardInDraft(draft, eligibleReferral, now);
        }
        const provider = draft.providers.find((p) => p.id === listing.providerId);
        if (provider) {
          provider.completedConnections += 1;
          draft.notifications.unshift({
            id: makeId('ntf'),
            userId: provider.userId,
            targetRole: 'provider',
            type: 'payment_success',
            category: listing.category,
            title: 'New customer contact unlock',
            body: `A customer unlocked contact for "${listing.title}".`,
            imageUrl: listing.images[0],
            relatedId: listing.id,
            actionRoute: '/provider',
            isRead: false,
            createdAt: now,
          });
        }
      }

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: params.userId,
        targetRole: 'customer',
        type: outcome === 'failed' ? 'payment_failure' : 'contact_unlocked',
        category: listing.category,
        title:
          outcome === 'success'
            ? 'Contact unlocked'
            : outcome === 'pending'
              ? 'Payment confirmation pending'
              : 'Unlock payment failed',
        body:
          outcome === 'success'
            ? `You can now contact the owner of ${listing.title}.`
            : tx.failureReason || 'Awaiting bank confirmation.',
        imageUrl: outcome === 'success' ? listing.images[0] : undefined,
        relatedId: listing.id,
        actionRoute: `/app/listings/${listing.id}`,
        isRead: false,
        createdAt: now,
      });
    });

    return { transaction: tx, entitlement };
  }

  async processListingPublishPayment(params: {
    userId: string;
    listingId: string;
    method: PaymentMethod;
    idempotencyKey: string;
    amountMinor?: number;
    planAction?: 'publish' | 'renew' | 'paid_edit';
    simulateOutcome?: 'success' | 'failed' | 'pending' | 'publish_failed';
    skipVerification?: boolean;
    activateImmediately?: boolean;
  }): Promise<{ transaction: Transaction; listing: Listing }> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    if (!params.userId || !db.users.some((u) => u.id === params.userId)) {
      throw new Error('UNAUTHORIZED: Sign in required to publish a service.');
    }
    const listing = db.listings.find((l) => l.id === params.listingId);
    if (!listing) throw new Error('Listing not found');

    const provider = db.providers.find((p) => p.id === listing.providerId);
    if (
      !params.skipVerification &&
      (!provider || provider.categoryVerification[listing.category] !== 'approved')
    ) {
      throw new Error(
        `Verification for ${listing.category} must be approved before paying the publishing fee.`,
      );
    }

    const action = params.planAction ?? 'publish';
    if (action === 'publish' && listing.publishingFeePaid && listing.publishingTransactionId) {
      const existingTx = db.transactions.find((t) => t.id === listing.publishingTransactionId);
      if (existingTx) {
        return { transaction: existingTx, listing };
      }
    }

    const existingIdem = db.transactions.find((t) => t.id === params.idempotencyKey);
    if (existingIdem) {
      return { transaction: existingIdem, listing };
    }

    const now = new Date().toISOString();
    const outcome = params.simulateOutcome ?? 'success';
    const planConfig = db.appSettings.listingPlansByCategory?.[listing.category];
    const chargedAmount = params.amountMinor ?? db.appSettings.listingPublishFeeMinor;
    const txStatus =
      outcome === 'success'
        ? 'succeeded'
        : outcome === 'pending'
          ? 'pending'
          : outcome === 'publish_failed'
            ? 'refunded'
            : 'failed';

    const tx: Transaction = {
      id: params.idempotencyKey || makeId('tx-pub'),
      userId: params.userId,
      purpose: 'listing_publish',
      listingId: listing.id,
      listingTitle: listing.title,
      category: listing.category,
      amountMinor: chargedAmount,
      currency: db.appSettings.currency,
      method: params.method,
      status: txStatus,
      receiptNumber: `RHI-PUB-${Math.floor(10000 + Math.random() * 90000)}`,
      failureReason:
        outcome === 'failed'
          ? 'Simulated payment declined. Your draft remains safely saved.'
          : outcome === 'publish_failed'
            ? 'Publishing failed after payment authorisation; transaction auto-reversed (simulated).'
            : undefined,
      refundReason:
        outcome === 'publish_failed' ? 'Automatic reversal after simulated publishing error' : undefined,
      createdAt: now,
      updatedAt: now,
    };

    let updatedListing!: Listing;
    mockDb.update((draft) => {
      draft.transactions.unshift(tx);
      const target = draft.listings.find((l) => l.id === listing.id)!;
      if (outcome === 'success') {
        target.publishingFeePaid = true;
        target.publishingTransactionId = tx.id;
        target.status = params.activateImmediately
          ? 'active'
          : action === 'renew' && target.status === 'expired'
            ? 'active'
            : 'pending_review';
        const validityDays = planConfig?.validityDays ?? 30;
        target.expiresAt = new Date(Date.now() + validityDays * 86400 * 1000).toISOString();
        target.updatedAt = now;

        draft.notifications.unshift({
          id: makeId('ntf'),
          userId: params.userId,
          targetRole: 'provider',
          type: 'payment_success',
          category: target.category,
          title:
            action === 'renew'
              ? 'Service listing renewed'
              : action === 'paid_edit'
                ? 'Listing changes submitted'
                : 'Listing submitted for review',
          body: `${target.title} (${validityDays} days validity).`,
          imageUrl: target.images[0],
          relatedId: target.id,
          actionRoute: `/provider/services/${target.id}`,
          isRead: false,
          createdAt: now,
        });
      }
      updatedListing = target;
    });

    return { transaction: tx, listing: updatedListing };
  }

  async listUserTransactions(userId: string): Promise<Transaction[]> {
    await simulateNetworkDelay();
    return mockDb.read().transactions.filter((t) => t.userId === userId);
  }

  async listAllTransactions(): Promise<Transaction[]> {
    await simulateNetworkDelay();
    return mockDb.read().transactions;
  }

  async requestRefund(transactionId: string, reason: string): Promise<Transaction> {
    await simulateNetworkDelay();
    let updated: Transaction | null = null;
    mockDb.update((draft) => {
      const tx = draft.transactions.find((t) => t.id === transactionId);
      if (!tx) return;
      tx.status = 'refund_requested';
      tx.refundReason = reason;
      tx.updatedAt = new Date().toISOString();
      updated = tx;
    });
    if (!updated) throw new Error('Transaction not found');
    return updated;
  }

  async resolveRefund(transactionId: string, approve: boolean): Promise<Transaction> {
    await simulateNetworkDelay();
    let updated: Transaction | null = null;
    mockDb.update((draft) => {
      const tx = draft.transactions.find((t) => t.id === transactionId);
      if (!tx) return;
      tx.status = approve ? 'refunded' : 'succeeded';
      tx.updatedAt = new Date().toISOString();
      if (approve) {
        const ent = draft.entitlements.find((e) => e.transactionId === tx.id);
        if (ent) ent.revokedAt = tx.updatedAt;
      }
      updated = tx;
    });
    if (!updated) throw new Error('Transaction not found');
    return updated;
  }

  async listConversations(userId: string): Promise<Conversation[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const providerIds = new Set(db.providers.filter((p) => p.userId === userId).map((p) => p.id));
    return db.conversations
      .filter((c) => c.customerId === userId || providerIds.has(c.providerId))
      .map((conv) => {
        const provider = db.providers.find((p) => p.id === conv.providerId);
        const listing = db.listings.find((l) => l.id === conv.listingId);
        const customer = db.users.find((u) => u.id === conv.customerId);
        const viewerIsProvider = providerIds.has(conv.providerId);
        return {
          ...conv,
          participantName: viewerIsProvider
            ? customer?.name ?? 'Customer'
            : provider?.displayName ?? conv.participantName,
          participantAvatar: viewerIsProvider
            ? customer?.avatarUrl ?? '/assets/avatars/user-aarav.jpg'
            : conv.participantAvatar ?? provider?.avatarUrl,
          isOnline: conv.isOnline ?? (conv.providerId === 'prv-1' || conv.providerId === 'prv-3'),
          lastSeenAt: conv.lastSeenAt ?? conv.lastMessageAt,
          listingImage: conv.listingImage ?? listing?.images[0],
          listingPriceMinor: conv.listingPriceMinor ?? listing?.priceMinor,
          listingPriceSuffix:
            conv.listingPriceSuffix ??
            (listing?.category === 'stay'
              ? `/ ${listing.billingPeriod}`
              : listing?.category === 'ride'
                ? '/ seat'
                : undefined),
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  }

  async getOrCreateConversation(params: {
    customerId: string;
    providerId: string;
    listingId: string;
  }): Promise<Conversation> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    if (!params.customerId || !db.users.some((u) => u.id === params.customerId)) {
      throw new Error('UNAUTHORIZED: Sign in required to start a conversation.');
    }
    const listing = db.listings.find((l) => l.id === params.listingId);
    const provider = db.providers.find((p) => p.id === params.providerId);
    if (!listing || !provider) throw new Error('Listing or provider not found');

    const isOwner = provider.userId === params.customerId;
    const hasEntitlement = db.entitlements.some(
      (e) =>
        e.userId === params.customerId &&
        e.listingId === params.listingId &&
        !e.revokedAt,
    );
    if (!isOwner && !hasEntitlement) {
      throw new Error('Unlock provider contact first to start a conversation.');
    }

    const existing = db.conversations.find(
      (c) =>
        c.customerId === params.customerId &&
        c.providerId === params.providerId &&
        c.listingId === params.listingId,
    );
    if (existing) {
      return {
        ...existing,
        participantAvatar: existing.participantAvatar ?? provider.avatarUrl,
        listingImage: existing.listingImage ?? listing.images[0],
        listingPriceMinor: existing.listingPriceMinor ?? listing.priceMinor,
        listingPriceSuffix:
          existing.listingPriceSuffix ??
          (listing.category === 'stay'
            ? `/ ${listing.billingPeriod}`
            : listing.category === 'ride'
              ? '/ seat'
              : undefined),
      };
    }

    const now = new Date().toISOString();
    const created: Conversation = {
      id: makeId('conv'),
      listingId: listing.id,
      listingTitle: listing.title,
      listingImage: listing.images[0],
      listingPriceMinor: listing.priceMinor,
      listingPriceSuffix:
        listing.category === 'stay'
          ? `/ ${listing.billingPeriod}`
          : listing.category === 'ride'
            ? '/ seat'
            : undefined,
      category: listing.category,
      customerId: params.customerId,
      providerId: provider.id,
      participantName: provider.displayName,
      participantAvatar: provider.avatarUrl,
      isOnline: true,
      lastMessageText: 'Contact unlocked. Say hello!',
      lastMessageAt: now,
      unreadCount: 0,
      isArchived: false,
      isMuted: false,
      isBlocked: false,
    };

    mockDb.update((draft) => {
      draft.conversations.unshift(created);
    });
    return created;
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    await simulateNetworkDelay();
    return mockDb
      .read()
      .messages.filter((m) => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async sendMessage(params: {
    conversationId: string;
    senderId: string;
    text: string;
    type?: Message['type'];
    imageUrl?: string;
    imageCaption?: string;
    voiceUrl?: string;
    voiceDurationSec?: number;
    voiceWaveform?: number[];
    replyToId?: string;
    replyToSenderName?: string;
    replyToText?: string;
    simulateFailure?: boolean;
  }): Promise<Message> {
    await simulateNetworkDelay();
    const dbCheck = mockDb.read();
    if (!params.senderId || !dbCheck.users.some((u) => u.id === params.senderId)) {
      throw new Error('UNAUTHORIZED: Sign in required to send messages.');
    }
    const now = new Date().toISOString();
    const msgType = params.type ?? 'text';
    const previewLabel =
      msgType === 'image'
        ? params.imageCaption?.trim() || 'Photo'
        : msgType === 'voice'
          ? params.text || 'Voice message'
          : params.text.trim();

    const msg: Message = {
      id: makeId('msg'),
      conversationId: params.conversationId,
      senderId: params.senderId,
      type: msgType,
      text: params.text.trim(),
      imageUrl: params.imageUrl,
      imageCaption: params.imageCaption?.trim() || undefined,
      voiceUrl: params.voiceUrl,
      voiceDurationSec: params.voiceDurationSec,
      voiceWaveform: params.voiceWaveform,
      replyToId: params.replyToId,
      replyToSenderName: params.replyToSenderName,
      replyToText: params.replyToText,
      status: params.simulateFailure ? 'failed' : 'read',
      createdAt: now,
    };

    mockDb.update((draft) => {
      draft.messages.push(msg);
      const conv = draft.conversations.find((c) => c.id === params.conversationId);
      if (conv && !params.simulateFailure) {
        conv.lastMessageText = previewLabel;
        conv.lastMessageAt = now;
      }
    });

    return msg;
  }

  async editMessage(messageId: string, text: string): Promise<Message> {
    await simulateNetworkDelay();
    let updated: Message | null = null;
    mockDb.update((draft) => {
      const msg = draft.messages.find((m) => m.id === messageId);
      if (!msg) return;
      msg.text = text.trim();
      msg.editedAt = new Date().toISOString();
      updated = msg;
      const conv = draft.conversations.find((c) => c.id === msg.conversationId);
      const convMsgs = draft.messages
        .filter((m) => m.conversationId === msg.conversationId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      if (conv && convMsgs[convMsgs.length - 1]?.id === msg.id) {
        conv.lastMessageText = msg.text;
      }
    });
    if (!updated) throw new Error('Message not found');
    return updated;
  }

  async deleteMessage(messageId: string): Promise<void> {
    await simulateNetworkDelay();
    mockDb.update((draft) => {
      const target = draft.messages.find((m) => m.id === messageId);
      if (!target) return;
      draft.messages = draft.messages.filter((m) => m.id !== messageId);
      const conv = draft.conversations.find((c) => c.id === target.conversationId);
      if (conv) {
        const remaining = draft.messages
          .filter((m) => m.conversationId === conv.id && m.status !== 'failed')
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const last = remaining[remaining.length - 1];
        conv.lastMessageText = last
          ? last.type === 'image'
            ? last.imageCaption || 'Photo'
            : last.text
          : 'No messages yet';
        if (last) conv.lastMessageAt = last.createdAt;
      }
    });
  }

  async markConversationRead(conversationId: string): Promise<void> {
    mockDb.update((draft) => {
      const conv = draft.conversations.find((c) => c.id === conversationId);
      if (conv) conv.unreadCount = 0;
    });
  }

  async markAllConversationsRead(userId: string): Promise<void> {
    mockDb.update((draft) => {
      const providerIds = new Set(draft.providers.filter((p) => p.userId === userId).map((p) => p.id));
      draft.conversations.forEach((c) => {
        if (c.customerId === userId || providerIds.has(c.providerId)) {
          c.unreadCount = 0;
        }
      });
    });
  }

  async toggleConversationMute(conversationId: string): Promise<Conversation> {
    await simulateNetworkDelay();
    let updated!: Conversation;
    mockDb.update((draft) => {
      const conv = draft.conversations.find((c) => c.id === conversationId);
      if (!conv) throw new Error('Conversation not found');
      conv.isMuted = !conv.isMuted;
      updated = conv;
    });
    return updated;
  }

  async toggleConversationArchive(conversationId: string): Promise<Conversation> {
    await simulateNetworkDelay();
    let updated!: Conversation;
    mockDb.update((draft) => {
      const conv = draft.conversations.find((c) => c.id === conversationId);
      if (!conv) throw new Error('Conversation not found');
      conv.isArchived = !conv.isArchived;
      updated = conv;
    });
    return updated;
  }

  async toggleConversationBlock(conversationId: string, blockedByUserId: string): Promise<Conversation> {
    await simulateNetworkDelay();
    let updated!: Conversation;
    mockDb.update((draft) => {
      const conv = draft.conversations.find((c) => c.id === conversationId);
      if (!conv) throw new Error('Conversation not found');
      conv.isBlocked = !conv.isBlocked;
      conv.blockedByUserId = conv.isBlocked ? blockedByUserId : undefined;
      updated = conv;
    });
    return updated;
  }

  async listNotifications(userId: string): Promise<Notification[]> {
    await simulateNetworkDelay();
    return mockDb
      .read()
      .notifications.filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    mockDb.update((draft) => {
      const n = draft.notifications.find((item) => item.id === notificationId);
      if (n) n.isRead = true;
    });
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    mockDb.update((draft) => {
      draft.notifications.forEach((n) => {
        if (n.userId === userId) n.isRead = true;
      });
    });
  }

  async deleteNotification(notificationId: string): Promise<void> {
    mockDb.update((draft) => {
      draft.notifications = draft.notifications.filter((n) => n.id !== notificationId);
    });
  }

  async submitReport(report: Omit<Report, 'id' | 'status' | 'createdAt'>): Promise<Report> {
    await simulateNetworkDelay();
    const created: Report = {
      ...report,
      id: makeId('rep'),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    mockDb.update((draft) => {
      draft.reports.unshift(created);
    });
    return created;
  }

  async listReports(): Promise<Report[]> {
    await simulateNetworkDelay();
    return mockDb.read().reports;
  }

  async resolveReport(
    reportId: string,
    status: Report['status'],
    adminNote?: string,
  ): Promise<Report> {
    await simulateNetworkDelay();
    let updated!: Report;
    mockDb.update((draft) => {
      const r = draft.reports.find((item) => item.id === reportId);
      if (!r) throw new Error('Report not found');
      r.status = status;
      r.adminNote = adminNote;
      r.resolvedAt = new Date().toISOString();
      updated = r;
    });
    return updated;
  }

  async submitSupportRequest(
    req: Omit<SupportRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
  ): Promise<SupportRequest> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    const created: SupportRequest = {
      ...req,
      id: makeId('sup'),
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    mockDb.update((draft) => {
      draft.supportRequests.unshift(created);
    });
    return created;
  }

  async listSupportRequests(userId?: string): Promise<SupportRequest[]> {
    await simulateNetworkDelay();
    const list = mockDb.read().supportRequests;
    return userId ? list.filter((s) => s.userId === userId) : list;
  }

  async replySupportRequest(
    requestId: string,
    adminReply: string,
    status: SupportRequest['status'],
  ): Promise<SupportRequest> {
    await simulateNetworkDelay();
    let updated!: SupportRequest;
    mockDb.update((draft) => {
      const s = draft.supportRequests.find((item) => item.id === requestId);
      if (!s) throw new Error('Support ticket not found');
      s.adminReply = adminReply;
      s.status = status;
      s.updatedAt = new Date().toISOString();
      updated = s;
    });
    return updated;
  }

  /**
   * Deterministic mock multilingual intent parser (English + Hindi).
   * Explicitly does not claim to be a live LLM.
   */
  async interpretVoiceQuery(query: string, lang: SupportedLanguage): Promise<VoiceIntentResult> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const lower = query.trim().toLowerCase();

    // Language switch intent
    if (
      lower.includes('hindi') ||
      lower.includes('हिन्दी') ||
      lower.includes('हिंदी')
    ) {
      return {
        understood: true,
        intent: 'switch_language',
        languageChange: 'hi',
        replyText: 'भाषा बदलकर हिन्दी करने के लिए तैयार हूँ।',
      };
    }
    if (lower.includes('english') || lower.includes('अंग्रेजी') || lower.includes('अंग्रेज़ी')) {
      return {
        understood: true,
        intent: 'switch_language',
        languageChange: 'en',
        replyText: 'Ready to switch Rahi language to English.',
      };
    }

    // Saved listings
    if (lower.includes('saved') || lower.includes('सहेजे') || lower.includes('सेव')) {
      return {
        understood: true,
        intent: 'open_saved',
        targetRoute: '/app/saved',
        replyText:
          lang === 'hi'
            ? 'आपके सहेजे गए लिस्टिंग खोल रहा हूँ।'
            : 'Opening your saved listings.',
      };
    }

    // Read listing
    if (lower.includes('read') || lower.includes('पढ़') || lower.includes('सुना')) {
      return {
        understood: true,
        intent: 'read_listing',
        replyText:
          lang === 'hi'
            ? 'शीर्षक और विवरण बोलकर सुना रहा हूँ।'
            : 'Reading the current screen summary aloud.',
      };
    }

    // Ride intent
    if (
      lower.includes('ride') ||
      lower.includes('bhopal') ||
      lower.includes('car') ||
      lower.includes('सवारी') ||
      lower.includes('भोपाल')
    ) {
      const dest = lower.includes('bhopal') || lower.includes('भोपाल') ? 'Bhopal' : undefined;
      return {
        understood: true,
        intent: 'search_ride',
        targetRoute: '/app/ride',
        filters: { category: 'ride', rideDestination: dest },
        replyText:
          lang === 'hi'
            ? `${dest ? 'भोपाल जाने वाली ' : ''}उपलब्ध सवारियां दिखा रहा हूँ।`
            : `Showing available shared rides${dest ? ' heading to Bhopal' : ''}.`,
      };
    }

    // Stay intent
    if (
      lower.includes('room') ||
      lower.includes('stay') ||
      lower.includes('rent') ||
      lower.includes('flat') ||
      lower.includes('कमरा') ||
      lower.includes('कमरे') ||
      lower.includes('किराए')
    ) {
      const under5000 = lower.includes('5000') || lower.includes('5,000') || lower.includes('5000');
      return {
        understood: true,
        intent: 'search_stay',
        targetRoute: '/app/stay',
        filters: {
          category: 'stay',
          maxPriceMinor: under5000 ? 500000 : undefined,
        },
        replyText:
          lang === 'hi'
            ? `${under5000 ? '₹5,000 से कम के ' : ''}उपलब्ध कमरे और ठहराव दिखा रहा हूँ।`
            : `Showing available rooms and stays${under5000 ? ' under ₹5,000/month' : ''}.`,
      };
    }

    // Food intent
    if (
      lower.includes('food') ||
      lower.includes('veg') ||
      lower.includes('meal') ||
      lower.includes('thali') ||
      lower.includes('tiffin') ||
      lower.includes('खाना') ||
      lower.includes('भोजन') ||
      lower.includes('शाकाहारी')
    ) {
      const veg = lower.includes('veg') || lower.includes('शाकाहारी');
      return {
        understood: true,
        intent: 'search_food',
        targetRoute: '/app/food',
        filters: { category: 'food', dietary: veg ? 'veg' : undefined },
        replyText:
          lang === 'hi'
            ? `आपके पास ${veg ? 'शाकाहारी ' : ''}ताज़ा भोजन और टिफ़िन दिखा रहा हूँ।`
            : `Showing ${veg ? 'vegetarian ' : ''}homemade meals near you.`,
      };
    }

    return {
      understood: false,
      intent: 'unknown',
      replyText:
        lang === 'hi'
          ? 'मैं इसे समझ नहीं पाया। उदाहरण के लिए बोलें: "मेरे पास शाकाहारी खाना खोजो" या "भोपाल की सवारी दिखाओ"। '
          : 'I could not match that command in demo mode. Try "Find vegetarian food near me", "Find a ride to Bhopal", or "Show rooms under ₹5,000".',
    };
  }

  async getReferralSummary(userId: string): Promise<ReferralSummary> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      throw new Error('UNAUTHORIZED: Please sign in to access Refer & Earn.');
    }

    const referralCode = buildUserReferralCode(user);
    const referrals = (db.referrals ?? [])
      .filter((r) => r.referrerUserId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const rewarded = referrals.filter((r) => r.status === 'rewarded');
    const totalEarningsMinor = rewarded.reduce((sum, r) => sum + r.rewardMinor, 0);

    return {
      referralCode,
      shareLink: `https://rahi.app/join?ref=${encodeURIComponent(referralCode)}`,
      rewardPerReferralMinor: REFERRAL_REWARD_MINOR,
      totalEarningsMinor,
      successfulReferrals: rewarded.length,
      pendingCount: referrals.length - rewarded.length,
      referrals,
    };
  }

  async recordReferralInvite(params: {
    userId: string;
    friendName: string;
    friendPhone?: string;
  }): Promise<ReferralRecord> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const user = db.users.find((u) => u.id === params.userId);
    if (!user) {
      throw new Error('UNAUTHORIZED: Please sign in to invite friends.');
    }

    const cleanName = params.friendName.trim();
    if (cleanName.length < 2) {
      throw new Error('Please enter your friend’s name.');
    }

    const normFriendPhone = normalizePhoneDigits(params.friendPhone);
    const normSelfPhone = normalizePhoneDigits(user.phone);

    if (normFriendPhone && normSelfPhone && normFriendPhone === normSelfPhone) {
      throw new Error('SELF_REFERRAL: You cannot refer your own mobile number.');
    }
    if (!normFriendPhone && cleanName.toLowerCase() === user.name.trim().toLowerCase()) {
      throw new Error('SELF_REFERRAL: You cannot refer yourself.');
    }

    const existingForUser = (db.referrals ?? []).filter(
      (r) => r.referrerUserId === params.userId,
    );
    const duplicate = existingForUser.some((r) => {
      if (normFriendPhone && r.referredPhoneNormalized) {
        return r.referredPhoneNormalized === normFriendPhone;
      }
      return r.referredName.trim().toLowerCase() === cleanName.toLowerCase();
    });
    if (duplicate) {
      throw new Error('DUPLICATE_REFERRAL: You have already invited this friend.');
    }

    if (normFriendPhone) {
      const alreadyReferredElsewhere = (db.referrals ?? []).some(
        (r) => r.referredPhoneNormalized === normFriendPhone && r.status === 'rewarded',
      );
      if (alreadyReferredElsewhere) {
        throw new Error('DUPLICATE_REFERRAL: This friend has already claimed a referral reward.');
      }
    }

    const now = new Date().toISOString();
    const record: ReferralRecord = {
      id: makeId('ref'),
      referrerUserId: params.userId,
      referredName: cleanName,
      referredPhoneMasked: maskIndianPhone(params.friendPhone),
      referredPhoneNormalized: normFriendPhone,
      referralCode: buildUserReferralCode(user),
      status: 'invited',
      rewardMinor: REFERRAL_REWARD_MINOR,
      createdAt: now,
    };

    mockDb.update((draft) => {
      if (!draft.referrals) draft.referrals = [];
      draft.referrals.unshift(record);
    });

    return record;
  }

  async applyReferralCode(params: {
    referredUserId: string;
    referralCode: string;
  }): Promise<ReferralRecord> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const referredUser = db.users.find((u) => u.id === params.referredUserId);
    if (!referredUser) {
      throw new Error('UNAUTHORIZED: Valid account required.');
    }

    const normalizedCode = params.referralCode.trim().toUpperCase();
    if (!normalizedCode) {
      throw new Error('Please enter a referral code.');
    }

    const referrer = db.users.find(
      (u) => buildUserReferralCode(u) === normalizedCode,
    );
    if (!referrer) {
      throw new Error('Invalid referral code. Please check with your friend.');
    }
    if (referrer.id === referredUser.id) {
      throw new Error('SELF_REFERRAL: You cannot use your own referral code.');
    }

    const normPhone = normalizePhoneDigits(referredUser.phone);
    const alreadyClaimed = (db.referrals ?? []).some(
      (r) =>
        r.referredUserId === referredUser.id ||
        (normPhone && r.referredPhoneNormalized === normPhone && r.status !== 'invited'),
    );
    if (alreadyClaimed) {
      throw new Error('DUPLICATE_REFERRAL: A referral code has already been applied to this account.');
    }

    const now = new Date().toISOString();
    let createdOrUpdated!: ReferralRecord;

    mockDb.update((draft) => {
      if (!draft.referrals) draft.referrals = [];
      const existingInvite = normPhone
        ? draft.referrals.find(
            (r) =>
              r.referrerUserId === referrer.id &&
              r.referredPhoneNormalized === normPhone &&
              r.status === 'invited',
          )
        : undefined;

      if (existingInvite) {
        existingInvite.referredUserId = referredUser.id;
        existingInvite.referredName = referredUser.name || existingInvite.referredName;
        existingInvite.status = 'registered';
        existingInvite.registeredAt = now;
        createdOrUpdated = existingInvite;
      } else {
        createdOrUpdated = {
          id: makeId('ref'),
          referrerUserId: referrer.id,
          referredUserId: referredUser.id,
          referredName: referredUser.name,
          referredPhoneMasked: maskIndianPhone(referredUser.phone),
          referredPhoneNormalized: normPhone,
          referralCode: normalizedCode,
          status: 'registered',
          rewardMinor: REFERRAL_REWARD_MINOR,
          createdAt: now,
          registeredAt: now,
        };
        draft.referrals.unshift(createdOrUpdated);
      }
    });

    return createdOrUpdated;
  }

  async completeReferralReward(params: {
    referralRecordId?: string;
    referredUserId?: string;
  }): Promise<{ record: ReferralRecord; transaction: Transaction }> {
    await simulateNetworkDelay();
    let settledRecord!: ReferralRecord;
    let settledTx!: Transaction;
    const now = new Date().toISOString();

    mockDb.update((draft) => {
      if (!draft.referrals) draft.referrals = [];
      const rec = draft.referrals.find((r) =>
        params.referralRecordId
          ? r.id === params.referralRecordId
          : r.referredUserId === params.referredUserId,
      );
      if (!rec) {
        throw new Error('Referral record not found.');
      }
      if (rec.status === 'rewarded') {
        throw new Error('DUPLICATE_REFERRAL: Reward already credited for this referral.');
      }

      settledTx = creditReferralRewardInDraft(draft, rec, now);
      settledRecord = rec;
    });

    return { record: settledRecord, transaction: settledTx };
  }

  async resetDemoDatabase(): Promise<void> {
    mockDb.reset();
  }
}

export const rahiService = new MockRahiService();
