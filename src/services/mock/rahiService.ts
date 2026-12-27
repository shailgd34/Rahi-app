import type {
  AppSettings,
  Booking,
  BookingLineItem,
  BookingStatus,
  CommissionConfigMap,
  Conversation,
  FoodEstablishment,
  FoodListing,
  IdentityVerificationState,
  Listing,
  ListingFilterState,
  ListingStatus,
  Location,
  Message,
  Notification,
  PaymentMethod,
  ProviderIdentityMethod,
  ProviderProfile,
  ProviderReview,
  ProviderSettlement,
  ProviderWalletSummary,
  ReferralRecord,
  ReferralSummary,
  Report,
  ServiceCategory,
  StayListing,
  StayProperty,
  SupportedLanguage,
  SupportRequest,
  Transaction,
  User,
  VehicleInfo,
  VerificationRequest,
  VerificationStatus,
} from '@/types/domain';
import type {
  BookingVerificationResult,
  ContactConflictResult,
  CreateBookingInput,
  DiscoveryListingResult,
  FoodEstablishmentResult,
  IRahiService,
  ListingInput,
  OtpRequestResult,
  OtpVerifyResult,
  StayPropertyResult,
  VoiceIntentResult,
} from '@/services/interfaces';
import { mockDb } from './mockDatabase';
import type { MockDatabaseSnapshot } from './seedData';
import { calculateHaversineKm } from '@/utils/geo';
import {
  calculateCustomerPriceBreakdown,
  DEFAULT_COMMISSION_CONFIG,
  getFoodDisplayPriceRange,
  getFoodFulfillmentPriceMinor,
} from '@/utils/pricing';
import { parseBookingQrPayload } from '@/utils/qrCode';
import { useUIStore } from '@/stores/useUIStore';
import { getExportRuntime } from '@/stores/exportSupport';
import { SAMPLE_PROVIDER_LISTINGS } from '@/features/listings/sampleProviderListings';
import {
  buildListingSearchHaystack,
  fuzzyMatchesQuery,
  getStayGuestCapacity,
  hasExplicitSearchTarget,
  matchesStayCheckInAndOut,
} from '@/features/discovery/searchEngine';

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
    body: `${rec.referredName} completed their first booking. ₹100 was added to your Raahi Wallet.`,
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

function maskAuthTarget(target: string, channel: 'sms' | 'email'): string {
  const trimmed = target.trim();
  if (channel === 'email' && trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    const prefix = (local ?? '').slice(0, 2);
    return `${prefix}${'•'.repeat(Math.max(2, (local ?? '').length - 2))}@${domain}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 4) {
    return `+91 ${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
  }
  return trimmed;
}

function normalizeAuthTarget(target: string, channel?: 'sms' | 'email'): {
  key: string;
  channel: 'sms' | 'email';
} {
  const trimmed = target.trim();
  const resolvedChannel: 'sms' | 'email' =
    channel ?? (trimmed.includes('@') ? 'email' : 'sms');
  const key =
    resolvedChannel === 'email'
      ? `email:${trimmed.toLowerCase()}`
      : `sms:${normalizePhoneDigits(trimmed) ?? trimmed}`;
  return { key, channel: resolvedChannel };
}

interface OtpChallengeRecord {
  key: string;
  channel: 'sms' | 'email';
  code: string;
  createdAtMs: number;
  expiresAtMs: number;
  attempts: number;
  maxAttempts: number;
  used: boolean;
}

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RATE_WINDOW_MS = 60 * 1000;
const OTP_MAX_REQUESTS_PER_WINDOW = 6;
const OTP_MAX_ATTEMPTS = 5;

const otpChallengeStore = new Map<string, OtpChallengeRecord>();
const otpRequestHistory = new Map<string, number[]>();

function extractMaskedIdRef(
  method: ProviderIdentityMethod,
  lastFourDigits?: string,
): string | undefined {
  const cleaned = (lastFourDigits ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!cleaned) return undefined;
  // Never store full raw Aadhaar or full govt ID credentials — keep ONLY last 4 chars.
  const last4 = cleaned.slice(-4);
  return method === 'aadhaar_prototype' ? `XXXX XXXX ${last4}` : `XXXX-${last4}`;
}

export class MockRahiService implements IRahiService {
  resetOtpState(): void {
    otpChallengeStore.clear();
    otpRequestHistory.clear();
  }

  async requestOtp(
    target: string,
    channel?: 'sms' | 'email',
  ): Promise<OtpRequestResult> {
    await simulateNetworkDelay();
    const trimmed = target.trim();
    if (!trimmed) {
      throw new Error('Mobile number or email address is required.');
    }

    const { key, channel: resolvedChannel } = normalizeAuthTarget(trimmed, channel);

    const now = Date.now();
    const recent = (otpRequestHistory.get(key) ?? []).filter(
      (ts) => now - ts < OTP_RATE_WINDOW_MS,
    );
    if (recent.length >= OTP_MAX_REQUESTS_PER_WINDOW) {
      throw new Error(
        'TOO_MANY_REQUESTS: Too many verification code requests. Please wait a minute before trying again.',
      );
    }
    recent.push(now);
    otpRequestHistory.set(key, recent);

    otpChallengeStore.set(key, {
      key,
      channel: resolvedChannel,
      code: DEMO_OTP,
      createdAtMs: now,
      expiresAtMs: now + OTP_TTL_MS,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
      used: false,
    });

    return {
      sent: true,
      channel: resolvedChannel,
      maskedTarget: maskAuthTarget(trimmed, resolvedChannel),
      demoOtpHint: DEMO_OTP,
      expiresInSec: Math.round(OTP_TTL_MS / 1000),
      isPrototype: true,
    };
  }

  async verifyOtp(
    target: string,
    code: string,
    channel?: 'sms' | 'email',
  ): Promise<OtpVerifyResult> {
    await simulateNetworkDelay();
    const normalizedCode = code.trim();
    const { key } = normalizeAuthTarget(target, channel);
    const challenge = otpChallengeStore.get(key);

    if (!challenge) {
      return {
        valid: false,
        reason: 'expired',
        message: 'No active verification code found. Please request a fresh OTP.',
      };
    }

    if (challenge.used) {
      return {
        valid: false,
        reason: 'already_used',
        message: 'This OTP has already been used. Request a new verification code.',
      };
    }

    const now = Date.now();
    if (now > challenge.expiresAtMs || normalizedCode === '000000') {
      return {
        valid: false,
        reason: 'expired',
        message: 'This verification code has expired. Request a new code below.',
      };
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      return {
        valid: false,
        reason: 'rate_limited',
        attemptsRemaining: 0,
        message: 'Too many incorrect attempts. Please request a new verification code.',
      };
    }

    if (normalizedCode === '888888') {
      return {
        valid: false,
        reason: 'failed',
        message: 'Prototype gateway failed to confirm this code. Please resend and try again.',
      };
    }

    if (normalizedCode === '999999') {
      challenge.attempts += 1;
      const remaining = Math.max(0, challenge.maxAttempts - challenge.attempts);
      return {
        valid: false,
        reason: remaining === 0 ? 'rate_limited' : 'invalid',
        attemptsRemaining: remaining,
        message:
          remaining === 0
            ? 'Too many incorrect attempts. Please request a new verification code.'
            : `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      };
    }

    // In prototype/demo mode without blocking validation, accept non-error OTP codes while preserving single-use & replay rules
    challenge.used = true;
    return { valid: true };
  }

  async signInWithPhoneOrEmail(params: {
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
    intendedRole?: 'customer' | 'provider';
  }): Promise<User> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const normPhone = normalizePhoneDigits(params.phone);
    const normEmail = params.email?.trim().toLowerCase();
    const existing = db.users.find(
      (u) =>
        (normPhone && normalizePhoneDigits(u.phone) === normPhone) ||
        (normEmail && u.email?.toLowerCase() === normEmail),
    );
    if (existing) {
      const needsVerifySync =
        (Boolean(normPhone) && !existing.phoneVerified) ||
        (Boolean(normEmail) && !existing.emailVerified);
      if (!needsVerifySync) return existing;

      let refreshed: User = existing;
      mockDb.update((draft) => {
        const u = draft.users.find((item) => item.id === existing.id);
        if (!u) return;
        if (normPhone) u.phoneVerified = true;
        if (normEmail) u.emailVerified = true;
        u.updatedAt = new Date().toISOString();
        refreshed = u;
      });
      return refreshed;
    }

    const now = new Date().toISOString();
    const startingRole = params.intendedRole === 'provider' ? 'provider' : 'customer';
    const created: User = {
      id: makeId('usr'),
      name: params.name?.trim() || 'Rahi Member',
      phone: normPhone,
      phoneVerified: Boolean(normPhone),
      email: normEmail,
      emailVerified: Boolean(normEmail),
      roles: startingRole === 'provider' ? ['customer', 'provider'] : ['customer'],
      activeRole: startingRole,
      preferredLanguage: 'en',
      savedAddresses: [],
      blockedUserIds: [],
      onboardingCompleted: true,
      profileCompleted: Boolean(params.name?.trim()),
      providerOnboardingCompleted: false,
      isDemoAccount: true,
      createdAt: now,
      updatedAt: now,
    };

    mockDb.update((draft) => {
      draft.users.push(created);
      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: created.id,
        targetRole: startingRole,
        type: 'support_update',
        title: 'Welcome to Rahi',
        body:
          startingRole === 'provider'
            ? 'Complete your profile and identity check to start publishing services.'
            : 'Explore nearby homemade food, shared rides, and stays around you.',
        actionRoute: startingRole === 'provider' ? '/provider' : '/app',
        isRead: false,
        createdAt: now,
      });
    });

    return created;
  }

  async checkContactConflict(params: {
    userId: string;
    phone?: string;
    email?: string;
  }): Promise<ContactConflictResult> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const normPhone = normalizePhoneDigits(params.phone);
    const normEmail = params.email?.trim().toLowerCase();

    if (normPhone) {
      const phoneMatch = db.users.find(
        (u) => u.id !== params.userId && normalizePhoneDigits(u.phone) === normPhone,
      );
      if (phoneMatch) {
        return {
          conflict: true,
          field: 'phone',
          existingUserId: phoneMatch.id,
          maskedTarget: maskAuthTarget(normPhone, 'sms'),
        };
      }
    }

    if (normEmail) {
      const emailMatch = db.users.find(
        (u) => u.id !== params.userId && u.email?.toLowerCase() === normEmail,
      );
      if (emailMatch) {
        return {
          conflict: true,
          field: 'email',
          existingUserId: emailMatch.id,
          maskedTarget: maskAuthTarget(normEmail, 'email'),
        };
      }
    }

    return { conflict: false };
  }

  async linkContactAccount(params: {
    currentUserId: string;
    existingUserId: string;
    verifiedPhone?: string;
    verifiedEmail?: string;
  }): Promise<User> {
    await simulateNetworkDelay();
    let linked!: User;
    const now = new Date().toISOString();

    mockDb.update((draft) => {
      const existingIdx = draft.users.findIndex((u) => u.id === params.existingUserId);
      const tempIdx = draft.users.findIndex((u) => u.id === params.currentUserId);
      if (existingIdx === -1) {
        throw new Error('Existing account not found.');
      }
      const canonical = draft.users[existingIdx]!;
      const temp = tempIdx !== -1 ? draft.users[tempIdx] : undefined;

      const normPhone = normalizePhoneDigits(params.verifiedPhone || temp?.phone);
      const normEmail = (params.verifiedEmail || temp?.email)?.trim().toLowerCase();

      if (normPhone) {
        canonical.phone = normPhone;
        canonical.phoneVerified = true;
      }
      if (normEmail) {
        canonical.email = normEmail;
        canonical.emailVerified = true;
      }
      if (!canonical.roles.includes('provider')) {
        canonical.roles.push('provider');
      }
      canonical.activeRole = temp?.activeRole || 'provider';
      canonical.updatedAt = now;

      if (temp && temp.id !== canonical.id) {
        draft.providers = draft.providers.map((p) =>
          p.userId === temp.id ? { ...p, userId: canonical.id, updatedAt: now } : p,
        );
        draft.users.splice(tempIdx, 1);
      }

      linked = canonical;
    });

    return linked;
  }

  async saveProviderOnboardingStep1(
    userId: string,
    payload: {
      name: string;
      phone?: string;
      phoneVerified?: boolean;
      email?: string;
      emailVerified?: boolean;
      dateOfBirth: string;
      homeLocation: Location;
      address?: string;
      avatarUrl?: string;
    },
  ): Promise<{ user: User; provider: ProviderProfile }> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let updatedUser!: User;
    let updatedProvider!: ProviderProfile;

    mockDb.update((draft) => {
      const uIdx = draft.users.findIndex((u) => u.id === userId);
      if (uIdx === -1) throw new Error('User not found');
      const prevUser = draft.users[uIdx]!;

      const normPhone = normalizePhoneDigits(payload.phone || prevUser.phone);
      const normEmail = (payload.email || prevUser.email)?.trim().toLowerCase();

      updatedUser = {
        ...prevUser,
        name: payload.name.trim(),
        phone: normPhone,
        phoneVerified: prevUser.phoneVerified || payload.phoneVerified || false,
        email: normEmail,
        emailVerified: prevUser.emailVerified || payload.emailVerified || false,
        dateOfBirth: payload.dateOfBirth,
        homeLocation: payload.homeLocation,
        address: payload.address?.trim() || prevUser.address,
        avatarUrl: payload.avatarUrl || prevUser.avatarUrl,
        roles: prevUser.roles.includes('provider')
          ? prevUser.roles
          : [...prevUser.roles, 'provider'],
        activeRole: 'provider',
        profileCompleted: true,
        updatedAt: now,
      };
      draft.users[uIdx] = updatedUser;

      const pIdx = draft.providers.findIndex((p) => p.userId === userId);
      if (pIdx === -1) {
        const created: ProviderProfile = {
          id: makeId('prv'),
          userId,
          displayName: updatedUser.name,
          providerType: 'individual',
          bio: 'Service provider on Rahi.',
          avatarUrl: updatedUser.avatarUrl || '/assets/avatars/user-aarav.jpg',
          city: payload.homeLocation.city,
          countryCode: payload.homeLocation.countryCode || 'IN',
          dateOfBirth: payload.dateOfBirth,
          address: payload.address?.trim() || payload.homeLocation.label,
          identityState: 'not_started',
          hasPublishedService: false,
          categories: [],
          verificationStatus: 'unverified',
          categoryVerification: {
            food: 'unverified',
            ride: 'unverified',
            stay: 'unverified',
          },
          contactPhone: updatedUser.phone || '',
          contactEmail: updatedUser.email,
          preferredContactMethods: ['chat', 'phone'],
          ratingAverage: 0,
          reviewCount: 0,
          completedConnections: 0,
          createdAt: now,
          updatedAt: now,
        };
        draft.providers.push(created);
        updatedProvider = created;
      } else {
        const prevProvider = draft.providers[pIdx]!;
        updatedProvider = {
          ...prevProvider,
          displayName: updatedUser.name,
          city: payload.homeLocation.city,
          dateOfBirth: payload.dateOfBirth,
          address: payload.address?.trim() || payload.homeLocation.label,
          avatarUrl: updatedUser.avatarUrl || prevProvider.avatarUrl,
          contactPhone: updatedUser.phone || prevProvider.contactPhone,
          contactEmail: updatedUser.email || prevProvider.contactEmail,
          updatedAt: now,
        };
        draft.providers[pIdx] = updatedProvider;
      }
    });

    return { user: updatedUser, provider: updatedProvider };
  }

  async submitProviderIdentityVerification(params: {
    providerId: string;
    userId: string;
    method: ProviderIdentityMethod;
    lastFourDigits?: string;
    simulatedOutcome?: IdentityVerificationState;
    consentAccepted: boolean;
    documentPhotoUrls?: string[];
  }): Promise<{ user: User; provider: ProviderProfile }> {
    await simulateNetworkDelay();
    if (!params.consentAccepted && params.simulatedOutcome !== 'not_started') {
      throw new Error('Explicit consent is required before submitting verification details.');
    }

    const now = new Date().toISOString();
    const state: IdentityVerificationState = params.simulatedOutcome ?? 'pending';
    const maskedId = extractMaskedIdRef(params.method, params.lastFourDigits);
    const mappedStatus: VerificationStatus =
      state === 'verified'
        ? 'approved'
        : state === 'pending'
          ? 'pending'
          : state === 'failed'
            ? 'rejected'
            : state === 'retry_required'
              ? 'info_required'
              : 'unverified';

    const govtIdType: ProviderProfile['govtIdType'] =
      params.method === 'aadhaar_prototype' ? 'aadhaar' : params.method;

    let updatedUser!: User;
    let updatedProvider!: ProviderProfile;

    mockDb.update((draft) => {
      const uIdx = draft.users.findIndex((u) => u.id === params.userId);
      if (uIdx === -1) throw new Error('User not found');
      const prevUser = draft.users[uIdx]!;

      updatedUser = {
        ...prevUser,
        providerOnboardingCompleted: true,
        profileCompleted: true,
        updatedAt: now,
      };
      draft.users[uIdx] = updatedUser;

      const pIdx = draft.providers.findIndex(
        (p) => p.id === params.providerId || p.userId === params.userId,
      );
      if (pIdx === -1) {
        const created: ProviderProfile = {
          id: params.providerId || makeId('prv'),
          userId: params.userId,
          displayName: prevUser.name,
          providerType: 'individual',
          bio: 'Service provider on Rahi.',
          avatarUrl: prevUser.avatarUrl,
          city: prevUser.homeLocation?.city || 'Indore',
          countryCode: 'IN',
          dateOfBirth: prevUser.dateOfBirth,
          address: prevUser.address || prevUser.homeLocation?.label,
          govtIdType,
          maskedGovtIdNumber: maskedId,
          identityMethod: params.method,
          identityState: state,
          identityConsentAccepted: params.consentAccepted,
          identityConsentAt: params.consentAccepted ? now : undefined,
          identityFailureReason:
            state === 'failed'
              ? 'Prototype verification failed. Please check details or use an alternative ID.'
              : state === 'retry_required'
                ? 'Reference details need confirmation. Please retry verification.'
                : undefined,
          hasPublishedService: false,
          categories: [],
          verificationStatus: mappedStatus,
          categoryVerification: {
            food: mappedStatus,
            ride: mappedStatus,
            stay: mappedStatus,
          },
          verifiedAt: mappedStatus === 'approved' ? now : undefined,
          contactPhone: prevUser.phone || '',
          contactEmail: prevUser.email,
          preferredContactMethods: ['chat', 'phone'],
          ratingAverage: 0,
          reviewCount: 0,
          completedConnections: 0,
          createdAt: now,
          updatedAt: now,
        };
        draft.providers.push(created);
        updatedProvider = created;
      } else {
        const prevProvider = draft.providers[pIdx]!;
        updatedProvider = {
          ...prevProvider,
          govtIdType,
          maskedGovtIdNumber: maskedId ?? prevProvider.maskedGovtIdNumber,
          identityMethod: params.method,
          identityState: state,
          identityConsentAccepted: params.consentAccepted,
          identityConsentAt: params.consentAccepted ? now : prevProvider.identityConsentAt,
          identityFailureReason:
            state === 'failed'
              ? 'Prototype verification failed. Please check details or use an alternative ID.'
              : state === 'retry_required'
                ? 'Reference details need confirmation. Please retry verification.'
                : undefined,
          verificationStatus: mappedStatus,
          categoryVerification:
            mappedStatus === 'approved'
              ? { food: 'approved', ride: 'approved', stay: 'approved' }
              : {
                  food: mappedStatus,
                  ride: mappedStatus,
                  stay: mappedStatus,
                },
          verifiedAt: mappedStatus === 'approved' ? now : prevProvider.verifiedAt,
          updatedAt: now,
        };
        draft.providers[pIdx] = updatedProvider;
      }

      if (state === 'pending' || state === 'verified') {
        const existingReq = draft.verificationRequests.find(
          (r) => r.providerId === updatedProvider.id && r.category === 'food',
        );
        if (!existingReq) {
          draft.verificationRequests.unshift({
            id: makeId('ver-req'),
            providerId: updatedProvider.id,
            userId: params.userId,
            category: 'food',
            providerType: 'individual',
            countryCode: 'IN',
            applicantName: updatedUser.name,
            addressSummary: updatedProvider.address || updatedProvider.city,
            dateOfBirth: updatedProvider.dateOfBirth,
            profilePhotoUrl: updatedUser.avatarUrl,
            govtIdType,
            maskedGovtIdNumber: maskedId,
            documents: [
              {
                id: makeId('doc'),
                documentType: 'identity_card',
                label:
                  params.method === 'aadhaar_prototype'
                    ? 'Aadhaar Prototype Reference (Masked)'
                    : `${govtIdType.replace('_', ' ').toUpperCase()} Verification`,
                fileName: 'identity_verification_ref.pdf',
                fileSizeBytes: 120000,
                mimeType: 'application/pdf',
                previewUrl: params.documentPhotoUrls?.[0],
                status: state === 'verified' ? 'verified' : 'uploaded',
                uploadedAt: now,
              },
            ],
            declarationsAccepted: Boolean(params.consentAccepted),
            status: mappedStatus,
            submittedAt: now,
            reviewedAt: state === 'verified' ? now : undefined,
          });
        }
      }
    });

    return { user: updatedUser, provider: updatedProvider };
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
      city: user?.homeLocation?.city || 'Indore',
      countryCode: 'IN',
      identityState: 'not_started',
      hasPublishedService: false,
      categories: preferredCategory ? [preferredCategory] : ['food'],
      verificationStatus: 'unverified',
      categoryVerification: {
        food: 'unverified',
        ride: 'unverified',
        stay: 'unverified',
      },
      contactPhone: user?.phone || '',
      contactEmail: user?.email,
      preferredContactMethods: ['chat', 'phone'],
      ratingAverage: 0,
      reviewCount: 0,
      completedConnections: 0,
      createdAt: now,
      updatedAt: now,
    };

    mockDb.update((draft) => {
      draft.providers.push(created);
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
          identityState: 'pending',
          hasPublishedService: false,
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
          ratingAverage: 0,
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
        provider.identityState =
          provider.verificationStatus === 'approved'
            ? 'verified'
            : provider.verificationStatus === 'rejected'
              ? 'failed'
              : provider.verificationStatus === 'info_required'
                ? 'retry_required'
                : 'pending';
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
    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
    const activeBookedListingIds = new Set<string>();
    if (params.userId) {
      for (const b of db.bookings ?? []) {
        if (
          b.customerId === params.userId &&
          b.paymentStatus === 'paid' &&
          b.bookingStatus !== 'cancelled' &&
          b.bookingStatus !== 'completed'
        ) {
          activeBookedListingIds.add(b.listingId);
          for (const item of b.items ?? []) {
            activeBookedListingIds.add(item.listingId);
          }
        }
      }
    }

    const { filters, userLocation } = params;
    const q = filters.query.trim();
    const skipRadiusCap = hasExplicitSearchTarget(filters);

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

      if (!skipRadiusCap && distanceKm > filters.maxDistanceKm) continue;
      const unitMinorForDiscovery =
        listing.category === 'food'
          ? getFoodDisplayPriceRange(listing).minMinor
          : listing.priceMinor;
      const pricing = calculateCustomerPriceBreakdown({
        unitBasePriceMinor: unitMinorForDiscovery,
        category: listing.category,
        commissionConfig,
        taxPct,
      });
      if (filters.maxPriceMinor && pricing.customerUnitPriceMinor > filters.maxPriceMinor) continue;
      if (filters.verifiedOnly && provider.verificationStatus !== 'approved') continue;

      if (q) {
        const haystack = buildListingSearchHaystack(listing, provider);
        if (!fuzzyMatchesQuery(haystack, q)) continue;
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
        if (filters.foodSource && listing.foodSource !== filters.foodSource) {
          continue;
        }
        if (filters.foodSourceTag) {
          const kName = (listing.kitchenOrBusinessName ?? '').toLowerCase();
          const desc = listing.description.toLowerCase();
          const matchTag =
            filters.foodSourceTag === 'homemade'
              ? listing.foodSource === 'homemade' || listing.isHomemade === true
              : filters.foodSourceTag === 'tiffin'
                ? listing.foodSource === 'tiffin_service' || listing.mealType === 'tiffin' || kName.includes('tiffin')
                : filters.foodSourceTag === 'hotel_kitchen'
                  ? listing.foodSource === 'hotel_kitchen' ||
                    kName.includes('hotel') ||
                    (listing.foodSource === 'restaurant_hotel' && desc.includes('hotel'))
                  : filters.foodSourceTag === 'cloud_kitchen'
                    ? listing.foodSource === 'cloud_kitchen' ||
                      (listing.foodSource === 'other' && kName.includes('cloud')) ||
                      kName.includes('cloud')
                    : listing.foodSource === 'restaurant_hotel' && !kName.includes('hotel');
          if (!matchTag) continue;
        }
      }

      if (listing.category === 'ride') {
        if (filters.rideOrigin?.trim()) {
          const originHay = `${listing.origin.area} ${listing.origin.city} ${listing.origin.label} ${listing.pickupPoints.join(' ')} ${listing.routeStops.join(' ')}`;
          if (!fuzzyMatchesQuery(originHay, filters.rideOrigin)) {
            continue;
          }
        }
        if (filters.rideDestination?.trim()) {
          const destHay = `${listing.destination.area} ${listing.destination.city} ${listing.destination.label} ${listing.dropoffPoints.join(' ')} ${listing.routeStops.join(' ')}`;
          if (!fuzzyMatchesQuery(destHay, filters.rideDestination)) {
            continue;
          }
        }
        if (filters.rideDate?.trim()) {
          if (listing.departureAt.slice(0, 10) !== filters.rideDate.trim()) {
            continue;
          }
        }
        if (filters.minSeats && listing.availableSeats < filters.minSeats) {
          continue;
        }
      }

      if (listing.category === 'stay') {
        if (filters.stayArea?.trim()) {
          const stayHay = `${listing.publicLocation.area} ${listing.publicLocation.city} ${listing.publicLocation.label} ${listing.title}`;
          if (!fuzzyMatchesQuery(stayHay, filters.stayArea)) {
            continue;
          }
        }
        if (!matchesStayCheckInAndOut(listing.availableFrom, filters.stayCheckIn, filters.stayCheckOut)) {
          continue;
        }
        if (
          filters.stayGuests &&
          filters.stayGuests > 1 &&
          getStayGuestCapacity(listing.bedrooms, listing.propertyType) < filters.stayGuests
        ) {
          continue;
        }
        if (filters.propertyType && listing.propertyType !== filters.propertyType) {
          continue;
        }
        if (
          filters.propertyTypes &&
          filters.propertyTypes.length > 0 &&
          !filters.propertyTypes.includes(listing.propertyType)
        ) {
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

      const isOwner = Boolean(params.userId && provider.userId === params.userId);
      const hasActiveBooking = isOwner || activeBookedListingIds.has(listing.id);
      const safeListing: Listing = hasActiveBooking
        ? listing
        : { ...listing, privateAddress: undefined };
      const rawEst =
        listing.category === 'food' && listing.establishmentId
          ? (db.foodEstablishments ?? []).find((e) => e.id === listing.establishmentId)
          : undefined;
      const safeEst = rawEst
        ? hasActiveBooking
          ? rawEst
          : { ...rawEst, privateAddress: undefined }
        : undefined;

      results.push({
        listing: safeListing,
        provider: hasActiveBooking
          ? provider
          : {
              ...provider,
              contactPhone: '',
              contactWhatsApp: undefined,
              contactEmail: undefined,
            },
        establishment: safeEst,
        distanceKm,
        hasActiveBooking,
        pricing,
      });
    }

    results.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return a.pricing.customerUnitPriceMinor - b.pricing.customerUnitPriceMinor;
        case 'price_desc':
          return b.pricing.customerUnitPriceMinor - a.pricing.customerUnitPriceMinor;
        case 'newest':
          return new Date(b.listing.createdAt).getTime() - new Date(a.listing.createdAt).getTime();
        case 'earliest_departure': {
          const aTime =
            a.listing.category === 'ride'
              ? new Date(a.listing.departureAt).getTime()
              : new Date(a.listing.createdAt).getTime();
          const bTime =
            b.listing.category === 'ride'
              ? new Date(b.listing.departureAt).getTime()
              : new Date(b.listing.createdAt).getTime();
          return aTime - bTime;
        }
        case 'top_rated':
          return (
            b.provider.ratingAverage - a.provider.ratingAverage || a.distanceKm - b.distanceKm
          );
        case 'distance':
        default:
          return a.distanceKm - b.distanceKm;
      }
    });

    return results;
  }

  async listFoodEstablishments(params: {
    userLocation: Location;
    foodSource?: FoodListing['foodSource'];
    query?: string;
    userId?: string;
  }): Promise<FoodEstablishmentResult[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
    const q = (params.query ?? '').trim().toLowerCase();
    const results: FoodEstablishmentResult[] = [];

    for (const est of db.foodEstablishments ?? []) {
      if (est.status !== 'active') continue;
      if (params.foodSource && est.foodSource !== params.foodSource) continue;
      const provider = db.providers.find((p) => p.id === est.providerId);
      if (!provider) continue;

      const estListings = db.listings.filter(
        (l): l is FoodListing =>
          l.category === 'food' &&
          l.establishmentId === est.id &&
          l.status === 'active' &&
          l.isAvailableToday !== false,
      );
      if (estListings.length === 0) continue;

      if (q) {
        const hay = `${est.name} ${est.description} ${est.cuisines.join(' ')} ${est.publicLocation.label} ${estListings.map((i) => `${i.title} ${i.menuCategory ?? ''}`).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      const isOwner = Boolean(params.userId && provider.userId === params.userId);
      const hasPaidBooking =
        isOwner ||
        Boolean(
          params.userId &&
            (db.bookings ?? []).some(
              (b) =>
                b.customerId === params.userId &&
                b.paymentStatus === 'paid' &&
                b.bookingStatus !== 'cancelled' &&
                b.bookingStatus !== 'completed' &&
                (b.establishmentId === est.id ||
                  estListings.some(
                    (el) => el.id === b.listingId || b.items?.some((it) => it.listingId === el.id),
                  )),
            ),
        );

      const distanceKm = calculateHaversineKm(
        params.userLocation.coordinates,
        est.publicLocation.coordinates,
      );

      const safeProvider: ProviderProfile = hasPaidBooking
        ? provider
        : {
            ...provider,
            contactPhone: '',
            contactWhatsApp: undefined,
            contactEmail: undefined,
          };

      const safeEstablishment: FoodEstablishment = hasPaidBooking
        ? est
        : { ...est, privateAddress: undefined };

      const menuItems: DiscoveryListingResult[] = estListings.map((item) => {
        const unitMinor = getFoodDisplayPriceRange(item).minMinor;
        const pricing = calculateCustomerPriceBreakdown({
          unitBasePriceMinor: unitMinor,
          category: 'food',
          commissionConfig,
          taxPct,
        });
        return {
          listing: hasPaidBooking ? item : { ...item, privateAddress: undefined },
          provider: safeProvider,
          establishment: safeEstablishment,
          distanceKm,
          hasActiveBooking: hasPaidBooking,
          pricing,
        };
      });

      const minPriceMinor = Math.min(
        ...estListings.map((item) => getFoodDisplayPriceRange(item).minMinor),
      );

      results.push({
        establishment: safeEstablishment,
        provider: safeProvider,
        menuItems,
        distanceKm,
        hasActiveBooking: hasPaidBooking,
        minPriceMinor,
      });
    }

    return results.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  async getFoodEstablishmentDetail(
    establishmentId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<FoodEstablishmentResult | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const est = (db.foodEstablishments ?? []).find((e) => e.id === establishmentId);
    if (!est) return null;
    const provider = db.providers.find((p) => p.id === est.providerId);
    if (!provider) return null;

    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
    const isOwner = Boolean(userId && provider.userId === userId);
    const estListings = db.listings.filter(
      (l): l is FoodListing =>
        l.category === 'food' &&
        l.establishmentId === est.id &&
        (isOwner || (l.status === 'active' && l.isAvailableToday !== false)),
    );

    const hasPaidBooking =
      isOwner ||
      Boolean(
        userId &&
          (db.bookings ?? []).some(
            (b) =>
              b.customerId === userId &&
              b.paymentStatus === 'paid' &&
              b.bookingStatus !== 'cancelled' &&
              b.bookingStatus !== 'completed' &&
              (b.establishmentId === est.id ||
                estListings.some(
                  (el) => el.id === b.listingId || b.items?.some((it) => it.listingId === el.id),
                )),
          ),
      );

    const distanceKm = calculateHaversineKm(
      userLocation.coordinates,
      est.publicLocation.coordinates,
    );

    const safeProvider: ProviderProfile = hasPaidBooking
      ? provider
      : {
          ...provider,
          contactPhone: '',
          contactWhatsApp: undefined,
          contactEmail: undefined,
        };
    const safeEstablishment: FoodEstablishment = hasPaidBooking
      ? est
      : { ...est, privateAddress: undefined };

    const menuItems: DiscoveryListingResult[] = estListings.map((item) => {
      const unitMinor = getFoodDisplayPriceRange(item).minMinor;
      const pricing = calculateCustomerPriceBreakdown({
        unitBasePriceMinor: unitMinor,
        category: 'food',
        commissionConfig,
        taxPct,
      });
      return {
        listing: hasPaidBooking ? item : { ...item, privateAddress: undefined },
        provider: safeProvider,
        establishment: safeEstablishment,
        distanceKm,
        hasActiveBooking: hasPaidBooking,
        pricing,
      };
    });

    const minPriceMinor =
      estListings.length > 0
        ? Math.min(...estListings.map((item) => getFoodDisplayPriceRange(item).minMinor))
        : 0;

    return {
      establishment: safeEstablishment,
      provider: safeProvider,
      menuItems,
      distanceKm,
      hasActiveBooking: hasPaidBooking,
      minPriceMinor,
    };
  }

  async listProviderFoodEstablishments(providerId: string): Promise<FoodEstablishment[]> {
    await simulateNetworkDelay();
    return (mockDb.read().foodEstablishments ?? [])
      .filter((e) => e.providerId === providerId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async createOrUpdateFoodEstablishment(
    payload: Omit<
      FoodEstablishment,
      'id' | 'createdAt' | 'updatedAt' | 'ratingAverage' | 'reviewCount'
    > & { id?: string },
  ): Promise<FoodEstablishment> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let saved!: FoodEstablishment;

    mockDb.update((draft) => {
      if (!draft.foodEstablishments) draft.foodEstablishments = [];
      if (payload.id) {
        const idx = draft.foodEstablishments.findIndex((e) => e.id === payload.id);
        if (idx !== -1) {
          const existing = draft.foodEstablishments[idx]!;
          saved = {
            ...existing,
            ...payload,
            id: existing.id,
            createdAt: existing.createdAt,
            updatedAt: now,
          };
          draft.foodEstablishments[idx] = saved;
          return;
        }
      }

      const provider = draft.providers.find((p) => p.id === payload.providerId);
      saved = {
        ...payload,
        id: makeId('est-food'),
        ratingAverage: provider?.ratingAverage ?? 4.8,
        reviewCount: provider?.reviewCount ?? 0,
        createdAt: now,
        updatedAt: now,
      };
      draft.foodEstablishments.unshift(saved);
    });

    return saved;
  }

  async listStayProperties(params: {
    userLocation: Location;
    propertyType?: StayListing['propertyType'];
    query?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    userId?: string;
  }): Promise<StayPropertyResult[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;

    const activeBookedListingIds = new Set(
      (db.bookings ?? [])
        .filter(
          (b) =>
            params.userId &&
            b.customerId === params.userId &&
            b.paymentStatus === 'paid' &&
            b.bookingStatus !== 'cancelled' &&
            b.bookingStatus !== 'completed',
        )
        .map((b) => b.listingId),
    );

    const allStayListings = db.listings.filter(
      (l): l is StayListing => l.category === 'stay' && l.status === 'active',
    );
    const props = (db.stayProperties ?? []).filter((p) => p.status === 'active');

    const results: StayPropertyResult[] = [];
    for (const prop of props) {
      if (params.propertyType && prop.propertyType !== params.propertyType) continue;

      const provider = db.providers.find((p) => p.id === prop.providerId);
      if (!provider) continue;

      let rawRooms = allStayListings.filter((l) => l.propertyId === prop.id);
      if (rawRooms.length === 0) continue;

      if (params.guests && params.guests > 0) {
        rawRooms = rawRooms.filter((r) => (r.maxAdults ?? 2) + (r.maxChildren ?? 0) >= params.guests!);
        if (rawRooms.length === 0) continue;
      }

      if (params.query?.trim()) {
        const q = params.query.trim().toLowerCase();
        const propMatch =
          prop.name.toLowerCase().includes(q) ||
          prop.description.toLowerCase().includes(q) ||
          prop.publicLocation.city.toLowerCase().includes(q) ||
          prop.publicLocation.area.toLowerCase().includes(q) ||
          prop.propertyType.toLowerCase().includes(q);
        const roomMatch = rawRooms.some(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            (r.roomTypeName || '').toLowerCase().includes(q),
        );
        if (!propMatch && !roomMatch) continue;
      }

      const distanceKm = calculateHaversineKm(
        params.userLocation.coordinates,
        prop.publicLocation.coordinates,
      );
      const isOwner = Boolean(params.userId && provider.userId === params.userId);
      const hasPaidBooking =
        isOwner || rawRooms.some((r) => activeBookedListingIds.has(r.id));

      const roomTypes: DiscoveryListingResult[] = rawRooms.map((listing) => ({
        listing: hasPaidBooking ? listing : { ...listing, privateAddress: undefined },
        provider: hasPaidBooking
          ? provider
          : { ...provider, contactPhone: 'Hidden until booking', contactWhatsApp: undefined, contactEmail: undefined },
        distanceKm,
        hasActiveBooking: isOwner || activeBookedListingIds.has(listing.id),
        pricing: calculateCustomerPriceBreakdown({
          unitBasePriceMinor: listing.priceMinor,
          category: 'stay',
          commissionConfig,
          quantity: 1,
          taxPct,
        }),
      }));

      const minPriceMinor = Math.min(...roomTypes.map((r) => r.pricing.customerUnitPriceMinor));
      results.push({
        property: hasPaidBooking ? prop : { ...prop, privateAddress: undefined },
        provider: hasPaidBooking
          ? provider
          : { ...provider, contactPhone: 'Hidden until booking', contactWhatsApp: undefined, contactEmail: undefined },
        roomTypes,
        distanceKm,
        hasActiveBooking: hasPaidBooking,
        minPriceMinor,
      });
    }

    return results.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  async getStayPropertyDetail(
    propertyId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<StayPropertyResult | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const prop = (db.stayProperties ?? []).find((p) => p.id === propertyId);
    if (!prop) return null;
    const provider = db.providers.find((p) => p.id === prop.providerId);
    if (!provider) return null;

    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;

    const activeBookedListingIds = new Set(
      (db.bookings ?? [])
        .filter(
          (b) =>
            userId &&
            b.customerId === userId &&
            b.paymentStatus === 'paid' &&
            b.bookingStatus !== 'cancelled' &&
            b.bookingStatus !== 'completed',
        )
        .map((b) => b.listingId),
    );

    const rawRooms = db.listings.filter(
      (l): l is StayListing => l.category === 'stay' && l.propertyId === prop.id,
    );
    const isOwner = Boolean(userId && provider.userId === userId);
    const hasPaidBooking =
      isOwner ||
      rawRooms.some((r) => activeBookedListingIds.has(r.id)) ||
      (db.bookings ?? []).some(
        (b) =>
          userId &&
          b.customerId === userId &&
          b.propertyId === prop.id &&
          b.paymentStatus === 'paid' &&
          b.bookingStatus !== 'cancelled' &&
          b.bookingStatus !== 'completed',
      );
    const distanceKm = calculateHaversineKm(
      userLocation.coordinates,
      prop.publicLocation.coordinates,
    );

    const roomTypes: DiscoveryListingResult[] = rawRooms.map((listing) => ({
      listing: hasPaidBooking ? listing : { ...listing, privateAddress: undefined },
      provider: hasPaidBooking
        ? provider
        : { ...provider, contactPhone: 'Hidden until booking', contactWhatsApp: undefined, contactEmail: undefined },
      distanceKm,
      hasActiveBooking: isOwner || activeBookedListingIds.has(listing.id),
      pricing: calculateCustomerPriceBreakdown({
        unitBasePriceMinor: listing.priceMinor,
        category: 'stay',
        commissionConfig,
        quantity: 1,
        taxPct,
      }),
    }));

    const minPriceMinor =
      roomTypes.length > 0 ? Math.min(...roomTypes.map((r) => r.pricing.customerUnitPriceMinor)) : 0;

    return {
      property: hasPaidBooking ? prop : { ...prop, privateAddress: undefined },
      provider: hasPaidBooking
        ? provider
        : { ...provider, contactPhone: 'Hidden until booking', contactWhatsApp: undefined, contactEmail: undefined },
      roomTypes,
      distanceKm,
      hasActiveBooking: hasPaidBooking,
      minPriceMinor,
    };
  }

  async listProviderStayProperties(providerId: string): Promise<StayProperty[]> {
    await simulateNetworkDelay();
    return (mockDb.read().stayProperties ?? [])
      .filter((p) => p.providerId === providerId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async createOrUpdateStayProperty(
    payload: Omit<
      StayProperty,
      'id' | 'createdAt' | 'updatedAt' | 'ratingAverage' | 'reviewCount'
    > & { id?: string },
  ): Promise<StayProperty> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let saved!: StayProperty;

    mockDb.update((draft) => {
      if (!draft.stayProperties) draft.stayProperties = [];
      if (payload.id) {
        const idx = draft.stayProperties.findIndex((p) => p.id === payload.id);
        if (idx !== -1) {
          const existing = draft.stayProperties[idx]!;
          saved = {
            ...existing,
            ...payload,
            id: existing.id,
            createdAt: existing.createdAt,
            updatedAt: now,
          };
          draft.stayProperties[idx] = saved;
          return;
        }
      }

      const provider = draft.providers.find((p) => p.id === payload.providerId);
      saved = {
        ...payload,
        id: makeId('stp-stay'),
        ratingAverage: provider?.ratingAverage ?? 4.8,
        reviewCount: provider?.reviewCount ?? 0,
        createdAt: now,
        updatedAt: now,
      };
      draft.stayProperties.unshift(saved);
    });

    return saved;
  }

  async getPublicListingPreview(
    listingId: string,
    userLocation: Location,
  ): Promise<DiscoveryListingResult | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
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
    const pricing = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: listing.priceMinor,
      category: listing.category,
      commissionConfig,
      taxPct,
    });

    const est =
      listing.category === 'food' && listing.establishmentId
        ? (db.foodEstablishments ?? []).find((e) => e.id === listing.establishmentId)
        : undefined;

    return {
      listing: { ...listing, privateAddress: undefined },
      provider: {
        ...provider,
        contactPhone: '',
        contactWhatsApp: undefined,
        contactEmail: undefined,
        bio: '',
      },
      establishment: est ? { ...est, privateAddress: undefined } : undefined,
      distanceKm,
      hasActiveBooking: false,
      pricing,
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

    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
    const isOwner = Boolean(userId && provider.userId === userId);
    const matchesBookedListing = (b: Booking) =>
      b.listingId === listing.id ||
      Boolean(b.items?.some((item) => item.listingId === listing.id));
    const hasActiveBooking =
      isOwner ||
      Boolean(
        userId &&
          (db.bookings ?? []).some(
            (b) =>
              b.customerId === userId &&
              matchesBookedListing(b) &&
              b.paymentStatus === 'paid' &&
              b.bookingStatus !== 'cancelled' &&
              b.bookingStatus !== 'completed',
          ),
      );
    const hasPaidBooking =
      isOwner ||
      Boolean(
        userId &&
          (db.bookings ?? []).some(
            (b) =>
              b.customerId === userId &&
              matchesBookedListing(b) &&
              b.paymentStatus === 'paid' &&
              b.bookingStatus !== 'cancelled',
          ),
      );
    const distanceKm = calculateHaversineKm(
      userLocation.coordinates,
      listing.publicLocation.coordinates,
    );
    const unitMinorForDetail =
      listing.category === 'food'
        ? getFoodDisplayPriceRange(listing).minMinor
        : listing.priceMinor;
    const pricing = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: unitMinorForDetail,
      category: listing.category,
      commissionConfig,
      taxPct,
    });
    const rawEst =
      listing.category === 'food' && listing.establishmentId
        ? (db.foodEstablishments ?? []).find((e) => e.id === listing.establishmentId)
        : undefined;

    return {
      listing: hasPaidBooking ? listing : { ...listing, privateAddress: undefined },
      provider: hasPaidBooking
        ? provider
        : {
            ...provider,
            contactPhone: '',
            contactWhatsApp: undefined,
            contactEmail: undefined,
          },
      establishment: rawEst
        ? hasPaidBooking
          ? rawEst
          : { ...rawEst, privateAddress: undefined }
        : undefined,
      distanceKm,
      hasActiveBooking,
      pricing,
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
      availableRooms?: number;
      blockedDates?: string[];
      maintenanceRoomNumbers?: string[];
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
        if (typeof patch.availableRooms === 'number') {
          listing.availableRooms = Math.max(0, patch.availableRooms);
        }
        if (patch.blockedDates) {
          listing.blockedDates = patch.blockedDates;
        }
        if (patch.maintenanceRoomNumbers) {
          listing.maintenanceRoomNumbers = patch.maintenanceRoomNumbers;
        }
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
    const db = mockDb.read();
    const hasActiveBookings = (db.bookings ?? []).some(
      (b) =>
        b.listingId === listingId &&
        b.bookingStatus !== 'completed' &&
        b.bookingStatus !== 'cancelled',
    );
    if (hasActiveBookings) {
      throw new Error(
        'Cannot delete a listing with active bookings. Pause it instead until active bookings are completed.',
      );
    }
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

  async getCommissionConfig(): Promise<CommissionConfigMap> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
  }

  async updateCommissionRule(
    category: ServiceCategory,
    patch: { percentage: number; activationDate: string; status: 'active' | 'paused'; updatedBy?: string },
  ): Promise<CommissionConfigMap> {
    await simulateNetworkDelay();
    const pct = Number(patch.percentage);
    if (Number.isNaN(pct) || pct < 0 || pct > 50) {
      throw new Error('Commission percentage must be between 0% and 50%.');
    }
    const now = new Date().toISOString();
    let updatedConfig!: CommissionConfigMap;
    mockDb.update((draft) => {
      const current = draft.appSettings.commissionConfig ?? { ...DEFAULT_COMMISSION_CONFIG };
      current[category] = {
        category,
        percentage: Math.round(pct * 100) / 100,
        activationDate: patch.activationDate || now,
        status: patch.status,
        updatedAt: now,
        updatedBy: patch.updatedBy ?? 'Admin',
      };
      draft.appSettings.commissionConfig = current;
      updatedConfig = current;
    });
    return updatedConfig;
  }

  async createBookingAndPay(params: CreateBookingInput): Promise<{
    transaction: Transaction;
    booking?: Booking;
  }> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const customer = db.users.find((u) => u.id === params.userId);
    if (!params.userId || !customer) {
      throw new Error('UNAUTHORIZED: Please sign in before confirming a booking.');
    }

    const listing = db.listings.find((l) => l.id === params.listingId);
    if (!listing) {
      throw new Error('Listing not found');
    }
    if (listing.status !== 'active') {
      throw new Error('This listing became unavailable before payment. You were not charged.');
    }
    const listingProvider = db.providers.find((p) => p.id === listing.providerId);
    if (!listingProvider || listingProvider.verificationStatus !== 'approved') {
      throw new Error(
        'PROVIDER_UNVERIFIED: This provider is pending identity verification and cannot accept bookings yet.',
      );
    }

    // Idempotency guard: prevent duplicate payment or duplicate booking on retry
    const existingIdemBooking = (db.bookings ?? []).find(
      (b) => b.idempotencyKey === params.idempotencyKey,
    );
    if (existingIdemBooking) {
      const existingTx = db.transactions.find((t) => t.id === existingIdemBooking.transactionId);
      if (existingTx) {
        return { transaction: existingTx, booking: existingIdemBooking };
      }
    }
    const existingIdemTx = db.transactions.find((t) => t.id === params.idempotencyKey);
    if (existingIdemTx) {
      const existingBkg = (db.bookings ?? []).find((b) => b.transactionId === existingIdemTx.id);
      return { transaction: existingIdemTx, booking: existingBkg };
    }

    let quantity = Math.max(1, Math.round(params.quantity || 1));
    let resolvedFoodMode: 'pickup' | 'delivery' | undefined;
    let resolvedUnitBasePriceMinor = listing.priceMinor;
    let calculationQty = quantity;
    let resolvedBookingItems: BookingLineItem[] | undefined;
    let resolvedEstablishmentId: string | undefined =
      listing.category === 'food' ? params.establishmentId || listing.establishmentId : undefined;
    let resolvedEstablishmentName: string | undefined;

    if (listing.category === 'food') {
      const requestedCartLines =
        params.items && params.items.length > 0
          ? params.items.map((it) => ({
              listingId: it.listingId,
              quantity: Math.max(1, Math.round(it.quantity || 1)),
            }))
          : [{ listingId: listing.id, quantity }];

      const firstFoodItem = db.listings.find((l) => l.id === requestedCartLines[0]!.listingId);
      if (!firstFoodItem || firstFoodItem.category !== 'food') {
        throw new Error('Food menu item not found.');
      }

      const anchorEstablishmentId =
        params.establishmentId || firstFoodItem.establishmentId;
      const anchorEst = anchorEstablishmentId
        ? (db.foodEstablishments ?? []).find((e) => e.id === anchorEstablishmentId)
        : undefined;
      if (anchorEst && (!anchorEst.isAcceptingOrders || anchorEst.status !== 'active')) {
        throw new Error(`${anchorEst.name} is currently not accepting new orders.`);
      }
      resolvedEstablishmentId = anchorEst?.id ?? anchorEstablishmentId;
      resolvedEstablishmentName = anchorEst?.name ?? firstFoodItem.kitchenOrBusinessName;

      const validatedFoodListings: Array<{ item: FoodListing; qty: number }> = [];
      for (const line of requestedCartLines) {
        const menuListing = db.listings.find((l) => l.id === line.listingId);
        if (!menuListing || menuListing.category !== 'food') {
          throw new Error('One or more items in your cart are no longer available.');
        }
        if (menuListing.status !== 'active' || menuListing.isAvailableToday === false) {
          throw new Error(`${menuListing.title} became unavailable before payment. You were not charged.`);
        }
        if (menuListing.providerId !== listing.providerId) {
          throw new Error('CART_MIXED_ESTABLISHMENT: Cannot mix items from different kitchens in one order.');
        }
        if (
          requestedCartLines.length > 1 &&
          resolvedEstablishmentId &&
          menuListing.establishmentId !== resolvedEstablishmentId
        ) {
          throw new Error('CART_MIXED_ESTABLISHMENT: Cannot mix items from different kitchens in one order.');
        }
        if (line.quantity > menuListing.availableServings) {
          throw new Error(
            menuListing.availableServings <= 0
              ? `No servings left for ${menuListing.title} today.`
              : `Only ${menuListing.availableServings} servings remaining for ${menuListing.title}.`,
          );
        }
        validatedFoodListings.push({ item: menuListing, qty: line.quantity });
      }

      const supportsPickupEverywhere = validatedFoodListings.every(({ item }) =>
        item.fulfillmentOptions.includes('pickup'),
      );
      const supportsDeliveryEverywhere = validatedFoodListings.every(({ item }) =>
        item.fulfillmentOptions.includes('local_delivery'),
      );
      const requestedMode =
        params.fulfillmentMode === 'delivery' || params.fulfillmentMode === 'pickup'
          ? params.fulfillmentMode
          : supportsPickupEverywhere
            ? 'pickup'
            : 'delivery';

      if (requestedMode === 'delivery' && !supportsDeliveryEverywhere) {
        throw new Error('Local delivery is not available for one or more selected items.');
      }
      if (requestedMode === 'pickup' && !supportsPickupEverywhere) {
        throw new Error('Self-pickup is not available for one or more selected items.');
      }
      if (requestedMode === 'delivery') {
        if (!params.deliveryAddress?.trim()) {
          throw new Error('Please enter a delivery address before paying.');
        }
        const maxRadius = Math.min(
          ...validatedFoodListings.map(({ item }) => item.deliveryRadiusKm ?? anchorEst?.deliveryRadiusKm ?? 5),
        );
        if (
          typeof params.deliveryDistanceKm === 'number' &&
          params.deliveryDistanceKm > maxRadius
        ) {
          throw new Error(
            `Delivery address is outside this kitchen's ${maxRadius} km delivery radius.`,
          );
        }
      }

      resolvedFoodMode = requestedMode;
      resolvedBookingItems = validatedFoodListings.map(({ item, qty }) => {
        const unitPrice = getFoodFulfillmentPriceMinor(item, requestedMode);
        return {
          listingId: item.id,
          title: item.title,
          image: item.images[0],
          menuCategory: item.menuCategory,
          portionSize: item.portionSize,
          quantity: qty,
          unitBasePriceMinor: unitPrice,
          lineSubtotalMinor: unitPrice * qty,
          fulfillmentMode: requestedMode,
        };
      });

      const aggregateSubtotal = resolvedBookingItems.reduce(
        (sum, line) => sum + line.lineSubtotalMinor,
        0,
      );
      quantity = resolvedBookingItems.reduce((sum, line) => sum + line.quantity, 0);
      if (resolvedBookingItems.length === 1) {
        resolvedUnitBasePriceMinor = resolvedBookingItems[0]!.unitBasePriceMinor;
        calculationQty = resolvedBookingItems[0]!.quantity;
      } else {
        resolvedUnitBasePriceMinor = aggregateSubtotal;
        calculationQty = 1;
      }
    }
    if (listing.category === 'ride' && quantity > listing.availableSeats) {
      throw new Error(
        listing.availableSeats <= 0
          ? 'All seats on this ride are already booked.'
          : `Only ${listing.availableSeats} seats left on this ride.`,
      );
    }

    let resolvedPropertyId: string | undefined;
    let resolvedPropertyName: string | undefined;
    let resolvedRoomsCount: number | undefined;
    let resolvedNightsCount: number | undefined;

    if (listing.category === 'stay') {
      resolvedPropertyId = listing.propertyId;
      resolvedPropertyName =
        listing.propertyBusinessName ||
        (listing.propertyId
          ? (db.stayProperties ?? []).find((p) => p.id === listing.propertyId)?.name
          : undefined);
      const reqRooms = Math.max(1, Math.round(params.roomsCount ?? 1));
      resolvedRoomsCount = reqRooms;
      const checkInIso = params.scheduledAt;
      const checkOutIso = params.checkOutAt;

      if (checkInIso && checkOutIso) {
        const startMs = new Date(checkInIso.slice(0, 10)).getTime();
        const endMs = new Date(checkOutIso.slice(0, 10)).getTime();
        if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
          throw new Error('Checkout date must be after check-in date.');
        }
        if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
          const nights = Math.max(1, Math.round((endMs - startMs) / 86400000));
          resolvedNightsCount = params.nightsCount ?? nights;

          // Validate blocked dates on this room type
          if (listing.blockedDates && listing.blockedDates.length > 0) {
            const blockedSet = new Set(listing.blockedDates);
            for (let d = 0; d < nights; d++) {
              const isoDay = new Date(startMs + d * 86400000).toISOString().slice(0, 10);
              if (blockedSet.has(isoDay)) {
                throw new Error(`Selected date ${isoDay} is blocked/unavailable for this room.`);
              }
            }
          }

          // Overlap validation across active Stay bookings
          const overlappingBookedRooms = (db.bookings ?? [])
            .filter(
              (b) =>
                b.listingId === listing.id &&
                b.paymentStatus === 'paid' &&
                b.bookingStatus !== 'cancelled' &&
                b.bookingStatus !== 'checked_out' &&
                b.bookingStatus !== 'completed',
            )
            .reduce((sum, b) => {
              const bStart = new Date(b.scheduledAt.slice(0, 10)).getTime();
              const bEnd = b.checkOutAt
                ? new Date(b.checkOutAt.slice(0, 10)).getTime()
                : bStart + 86400000;
              const overlaps = startMs < bEnd && endMs > bStart;
              return overlaps ? sum + (b.roomsCount ?? 1) : sum;
            }, 0);

          const totalSellable = Math.max(
            0,
            (listing.totalRooms ?? 1) - (listing.maintenanceRoomNumbers?.length ?? 0),
          );
          if (overlappingBookedRooms + reqRooms > totalSellable) {
            const remaining = Math.max(0, totalSellable - overlappingBookedRooms);
            throw new Error(
              remaining === 0
                ? 'No rooms of this type remain available for the selected dates.'
                : `Only ${remaining} room(s) available for the selected dates.`,
            );
          }

          if (listing.billingPeriod === 'night') {
            calculationQty = reqRooms * resolvedNightsCount;
          }
        }
      }

      if (typeof params.adultsCount === 'number' && listing.maxAdults) {
        if (params.adultsCount > listing.maxAdults * reqRooms) {
          throw new Error(
            `Maximum ${listing.maxAdults * reqRooms} adult(s) allowed for ${reqRooms} room(s).`,
          );
        }
      }
      if (typeof params.childrenCount === 'number' && typeof listing.maxChildren === 'number') {
        if (params.childrenCount > listing.maxChildren * reqRooms) {
          throw new Error(
            `Maximum ${listing.maxChildren * reqRooms} child(ren) allowed for ${reqRooms} room(s).`,
          );
        }
      }
    }

    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const taxPct = db.appSettings.platformTaxPercentage ?? 0;
    const pricing = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: resolvedUnitBasePriceMinor,
      category: listing.category,
      commissionConfig,
      quantity: calculationQty,
      taxPct,
      discountMinor: params.discountMinor ?? 0,
    });

    const displayBookingTitle =
      listing.category === 'food' && resolvedBookingItems && resolvedBookingItems.length > 1
        ? resolvedEstablishmentName ||
          `${resolvedBookingItems[0]!.title} + ${resolvedBookingItems.length - 1} more`
        : listing.title;

    const now = new Date().toISOString();
    const outcome = params.simulateOutcome ?? 'success';
    const txStatus =
      outcome === 'success'
        ? 'succeeded'
        : outcome === 'pending'
          ? 'pending'
          : outcome === 'cancelled'
            ? 'cancelled'
            : 'failed';

    const tx: Transaction = {
      id: params.idempotencyKey || makeId('tx-bkg'),
      userId: params.userId,
      purpose: 'booking_payment',
      listingId: listing.id,
      listingTitle: displayBookingTitle,
      category: listing.category,
      amountMinor: pricing.totalPayableMinor,
      baseAmountMinor: pricing.baseSubtotalMinor,
      commissionAmountMinor: pricing.platformFeeMinor,
      taxAmountMinor: pricing.taxMinor,
      currency: db.appSettings.currency,
      method: params.method,
      status: txStatus,
      receiptNumber: `RHI-${Math.floor(100000 + Math.random() * 900000)}`,
      failureReason:
        outcome === 'failed'
          ? 'Payment declined by issuing bank. No amount was deducted.'
          : outcome === 'cancelled'
            ? 'Payment cancelled by user before confirmation.'
            : undefined,
      createdAt: now,
      updatedAt: now,
    };

    let createdBooking: Booking | undefined;

    mockDb.update((draft) => {
      if (!draft.bookings) draft.bookings = [];
      if (!draft.settlements) draft.settlements = [];

      draft.transactions.unshift(tx);

      if (outcome === 'success') {
        const otpNum = Math.floor(1000 + (Math.random() * 9000));
        const otp = String(otpNum);
        const bookingId = makeId('bkg');
        const qrToken = `VRF-${otp}-${bookingId.slice(-4).toUpperCase()}`;
        const bookingCode = `RHI-BK-${Math.floor(2100 + Math.random() * 7800)}`;

        const serviceSummary =
          listing.category === 'food'
            ? resolvedBookingItems && resolvedBookingItems.length > 1
              ? `${resolvedBookingItems.length} dishes (${quantity} items) · ${resolvedFoodMode === 'delivery' ? 'Delivery' : 'Pickup'}`
              : `${quantity} ${quantity === 1 ? 'serving' : 'servings'} · ${resolvedFoodMode === 'delivery' ? 'Delivery' : 'Pickup'}`
            : listing.category === 'ride'
              ? `${quantity} ${quantity === 1 ? 'seat' : 'seats'} · ${listing.origin.area} to ${listing.destination.city}`
              : `${quantity} ${listing.billingPeriod === 'month' ? (quantity === 1 ? 'month' : 'months') : quantity === 1 ? 'night' : 'nights'} · ${params.guestsCount ?? 1} ${(params.guestsCount ?? 1) === 1 ? 'guest' : 'guests'}`;

        createdBooking = {
          id: bookingId,
          bookingCode,
          customerId: params.userId,
          providerId: listing.providerId,
          listingId: listing.id,
          establishmentId: resolvedEstablishmentId,
          establishmentName: resolvedEstablishmentName,
          propertyId: resolvedPropertyId,
          propertyName: resolvedPropertyName,
          items: resolvedBookingItems,
          category: listing.category,
          listingTitle: displayBookingTitle,
          listingImage: listing.images[0] || '',
          serviceSummary,
          quantity,
          guestsCount: params.guestsCount,
          roomsCount: resolvedRoomsCount,
          adultsCount: params.adultsCount,
          childrenCount: params.childrenCount,
          nightsCount: resolvedNightsCount,
          fulfillmentMode:
            resolvedFoodMode ??
            (listing.category === 'ride' ? 'ride' : listing.category === 'stay' ? 'stay' : 'pickup'),
          pickupOrDeliverySlot: params.pickupOrDeliverySlot,
          deliveryAddress:
            resolvedFoodMode === 'delivery' ? params.deliveryAddress?.trim() || undefined : undefined,
          scheduledAt: params.scheduledAt || now,
          checkOutAt: params.checkOutAt,
          customerNotes: params.customerNotes?.trim() || undefined,
          unitBasePriceMinor:
            resolvedBookingItems && resolvedBookingItems.length > 1
              ? Math.round(pricing.baseSubtotalMinor / Math.max(1, quantity))
              : pricing.unitBasePriceMinor,
          baseSubtotalMinor: pricing.baseSubtotalMinor,
          commissionPct: pricing.commissionPct,
          platformFeeMinor: pricing.platformFeeMinor,
          taxMinor: pricing.taxMinor,
          discountMinor: pricing.discountMinor,
          totalPayableMinor: pricing.totalPayableMinor,
          providerEarningMinor: pricing.providerEarningMinor,
          currency: db.appSettings.currency,
          paymentStatus: 'paid',
          bookingStatus: 'confirmed',
          verificationStatus: 'pending',
          settlementStatus: 'pending',
          transactionId: tx.id,
          paymentMethod: params.method,
          idempotencyKey: params.idempotencyKey,
          verificationOtp: otp,
          verificationQrToken: qrToken,
          verificationExpiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          verificationLogs: [],
          timeline: [
            {
              status: 'payment_confirmed',
              label: 'Payment confirmed',
              at: now,
              actor: customer.name,
            },
            {
              status: 'confirmed',
              label:
                listing.category === 'food'
                  ? 'Order confirmed'
                  : listing.category === 'ride'
                    ? 'Ride confirmed'
                    : 'Stay confirmed',
              at: now,
              actor: 'Raahi Booking Engine',
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        tx.bookingId = bookingId;
        draft.bookings.unshift(createdBooking);

        // Create pending provider settlement ledger entry
        draft.settlements.unshift({
          id: makeId('stl'),
          bookingId,
          bookingCode,
          providerId: listing.providerId,
          category: listing.category,
          listingTitle: displayBookingTitle,
          customerPaidMinor: pricing.totalPayableMinor,
          commissionMinor: pricing.platformFeeMinor,
          netEarningMinor: pricing.providerEarningMinor,
          status: 'pending',
          createdAt: now,
          note: 'Awaiting service verification & completion',
        });

        // Update listing stock / count cleanly across single or multi-item Food orders
        if (listing.category === 'food' && resolvedBookingItems && resolvedBookingItems.length > 0) {
          for (const line of resolvedBookingItems) {
            const targetItem = draft.listings.find((l) => l.id === line.listingId);
            if (targetItem && targetItem.category === 'food') {
              targetItem.unlockCount += 1;
              targetItem.availableServings = Math.max(0, targetItem.availableServings - line.quantity);
              if (targetItem.availableServings === 0) targetItem.status = 'unavailable';
              targetItem.updatedAt = now;
            }
          }
        } else {
          const targetListing = draft.listings.find((l) => l.id === listing.id);
          if (targetListing) {
            targetListing.unlockCount += 1;
            if (targetListing.category === 'food') {
              targetListing.availableServings = Math.max(0, targetListing.availableServings - quantity);
              if (targetListing.availableServings === 0) targetListing.status = 'unavailable';
            } else if (targetListing.category === 'ride') {
              targetListing.availableSeats = Math.max(0, targetListing.availableSeats - quantity);
              if (targetListing.availableSeats === 0) targetListing.status = 'unavailable';
            } else if (targetListing.category === 'stay') {
              const decRooms = resolvedRoomsCount ?? 1;
              if (typeof targetListing.availableRooms === 'number') {
                targetListing.availableRooms = Math.max(0, targetListing.availableRooms - decRooms);
                if (targetListing.availableRooms === 0 && !params.checkOutAt) {
                  targetListing.status = 'unavailable';
                }
              }
            }
            targetListing.updatedAt = now;
          }
        }

        // Auto-settle eligible referral reward on first paid booking
        const eligibleReferral = (draft.referrals ?? []).find(
          (r) =>
            r.referredUserId === params.userId &&
            (r.status === 'registered' || r.status === 'pending'),
        );
        if (eligibleReferral) {
          creditReferralRewardInDraft(draft, eligibleReferral, now);
        }

        // Ensure an active conversation exists for post-booking chat coordination
        const provider = draft.providers.find((p) => p.id === listing.providerId);
        if (provider) {
          provider.completedConnections += 1;
          const existingConv = draft.conversations.find(
            (c) =>
              c.customerId === params.userId &&
              c.providerId === provider.id &&
              c.listingId === listing.id,
          );
          if (!existingConv) {
            draft.conversations.unshift({
              id: makeId('conv'),
              listingId: listing.id,
              listingTitle: listing.title,
              listingImage: listing.images[0],
              listingPriceMinor: pricing.customerUnitPriceMinor,
              listingPriceSuffix:
                listing.category === 'stay'
                  ? `/ ${listing.billingPeriod}`
                  : listing.category === 'ride'
                    ? '/ seat'
                    : undefined,
              category: listing.category,
              customerId: params.userId,
              providerId: provider.id,
              participantName: provider.displayName,
              participantAvatar: provider.avatarUrl,
              isOnline: true,
              lastSeenAt: now,
              lastMessageText: `Booking ${bookingCode} confirmed. Verification OTP ready.`,
              lastMessageAt: now,
              unreadCount: 0,
              isArchived: false,
              isMuted: false,
              isBlocked: false,
            });
          }

          draft.notifications.unshift({
            id: makeId('ntf'),
            userId: provider.userId,
            targetRole: 'provider',
            type: 'booking_confirmed',
            category: listing.category,
            title:
              listing.category === 'food'
                ? 'New food order'
                : listing.category === 'ride'
                  ? 'New ride booking'
                  : 'New stay booking',
            body: `${customer.name} · ${listing.title}`,
            imageUrl: listing.images[0],
            relatedId: bookingId,
            actionRoute: `/provider/bookings/${bookingId}`,
            isRead: false,
            createdAt: now,
          });
        }
      }

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: params.userId,
        targetRole: 'customer',
        type: outcome === 'failed' || outcome === 'cancelled' ? 'payment_failure' : 'booking_confirmed',
        category: listing.category,
        title:
          outcome === 'success'
            ? listing.category === 'food'
              ? 'Order confirmed'
              : listing.category === 'ride'
                ? 'Ride confirmed'
                : 'Stay confirmed'
            : outcome === 'pending'
              ? 'Payment confirmation pending'
              : outcome === 'cancelled'
                ? 'Booking payment cancelled'
                : 'Booking payment failed',
        body:
          outcome === 'success' && createdBooking
            ? `${listing.title} · ${createdBooking.serviceSummary}`
            : tx.failureReason || 'Awaiting bank confirmation.',
        imageUrl: outcome === 'success' ? listing.images[0] : undefined,
        relatedId: createdBooking?.id ?? listing.id,
        actionRoute: createdBooking ? `/app/bookings/${createdBooking.id}` : `/app/listings/${listing.id}`,
        isRead: false,
        createdAt: now,
      });
    });

    return { transaction: tx, booking: createdBooking };
  }

  async listCustomerBookings(userId: string): Promise<Booking[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return (db.bookings ?? [])
      .filter((b) => b.customerId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listProviderBookings(providerId: string): Promise<Booking[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return (db.bookings ?? [])
      .filter((b) => b.providerId === providerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listAllBookings(): Promise<Booking[]> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    return [...(db.bookings ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async getBookingDetail(
    bookingId: string,
    viewerUserId?: string,
  ): Promise<{
    booking: Booking;
    listing: Listing;
    provider: ProviderProfile;
    customer?: User;
  } | null> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const booking = (db.bookings ?? []).find(
      (b) => b.id === bookingId || b.bookingCode === bookingId,
    );
    if (!booking) return null;
    const listing = db.listings.find((l) => l.id === booking.listingId);
    const provider = db.providers.find((p) => p.id === booking.providerId);
    if (!listing || !provider) return null;
    const customer = db.users.find((u) => u.id === booking.customerId);

    const isAllowed =
      Boolean(viewerUserId) &&
      (booking.customerId === viewerUserId || provider.userId === viewerUserId);

    if (!isAllowed) {
      return {
        booking: { ...booking, verificationOtp: '••••', verificationQrToken: '' },
        listing: { ...listing, privateAddress: undefined },
        provider: {
          ...provider,
          contactPhone: '',
          contactWhatsApp: undefined,
          contactEmail: undefined,
        },
        customer,
      };
    }

    // Provider should not see customer's secret OTP ahead of physical verification unless already verified
    const viewerIsProvider = Boolean(viewerUserId && provider.userId === viewerUserId && booking.customerId !== viewerUserId);
    const safeBooking =
      viewerIsProvider && booking.verificationStatus === 'pending'
        ? { ...booking, verificationOtp: '••••', verificationQrToken: '' }
        : booking;

    return {
      booking: safeBooking,
      listing,
      provider,
      customer,
    };
  }

  async verifyBookingOtp(params: {
    bookingId?: string;
    otp: string;
    providerUserId: string;
  }): Promise<BookingVerificationResult> {
    await simulateNetworkDelay();
    return this.performVerification({
      method: 'otp',
      bookingId: params.bookingId,
      otp: params.otp.trim(),
      providerUserId: params.providerUserId,
    });
  }

  async verifyBookingQr(params: {
    qrPayload: string;
    providerUserId: string;
  }): Promise<BookingVerificationResult> {
    await simulateNetworkDelay();
    const parsed = parseBookingQrPayload(params.qrPayload);
    if (!parsed) {
      return {
        verified: false,
        reason: 'invalid',
        message: 'Invalid QR code format. Scan the customer booking QR from Raahi.',
      };
    }
    return this.performVerification({
      method: 'qr',
      bookingId: parsed.bookingId,
      qrToken: parsed.token,
      providerUserId: params.providerUserId,
    });
  }

  private performVerification(params: {
    method: 'otp' | 'qr';
    bookingId?: string;
    otp?: string;
    qrToken?: string;
    providerUserId: string;
  }): BookingVerificationResult {
    const db = mockDb.read();
    const providerProfiles = db.providers.filter((p) => p.userId === params.providerUserId);
    const providerIds = new Set(providerProfiles.map((p) => p.id));

    if (providerIds.size === 0) {
      return {
        verified: false,
        reason: 'unauthorized',
        message: 'Only the service provider can verify this booking.',
      };
    }

    const bookings = db.bookings ?? [];
    const targetBooking = params.bookingId
      ? bookings.find((b) => b.id === params.bookingId || b.bookingCode === params.bookingId)
      : bookings.find(
          (b) =>
            providerIds.has(b.providerId) &&
            b.verificationStatus === 'pending' &&
            b.bookingStatus !== 'cancelled' &&
            b.verificationOtp === params.otp,
        );

    if (!targetBooking) {
      return {
        verified: false,
        reason: params.bookingId ? 'not_found' : 'invalid',
        message: params.bookingId
          ? 'Booking record not found.'
          : 'Invalid OTP. No active booking matches this 4-digit code.',
      };
    }

    if (!providerIds.has(targetBooking.providerId)) {
      mockDb.update((draft) => {
        const b = draft.bookings.find((item) => item.id === targetBooking.id);
        b?.verificationLogs.unshift({
          id: makeId('vlog'),
          method: params.method,
          outcome: 'unauthorized',
          actorId: params.providerUserId,
          attemptedAt: new Date().toISOString(),
          note: 'Attempted verification by non-owning provider',
        });
      });
      return {
        verified: false,
        reason: 'unauthorized',
        message: 'You are not authorised to verify bookings belonging to another provider.',
      };
    }

    const now = new Date().toISOString();
    let result!: BookingVerificationResult;

    mockDb.update((draft) => {
      const booking = draft.bookings.find((b) => b.id === targetBooking.id)!;

      if (booking.bookingStatus === 'cancelled' || booking.paymentStatus === 'refunded') {
        result = {
          verified: false,
          reason: 'cancelled',
          message: 'This booking was cancelled and cannot be verified.',
          booking,
        };
        return;
      }

      if (
        booking.verificationStatus === 'verified_otp' ||
        booking.verificationStatus === 'verified_qr'
      ) {
        booking.verificationLogs.unshift({
          id: makeId('vlog'),
          method: params.method,
          outcome: 'already_verified',
          actorId: params.providerUserId,
          attemptedAt: now,
          note: 'Duplicate verification attempt blocked',
        });
        result = {
          verified: false,
          reason: 'already_verified',
          message: 'Already verified. Each OTP and QR code can only be used once.',
          booking,
        };
        return;
      }

      if (Date.now() > Date.parse(booking.verificationExpiresAt)) {
        booking.verificationStatus = 'expired';
        booking.verificationLogs.unshift({
          id: makeId('vlog'),
          method: params.method,
          outcome: 'expired',
          actorId: params.providerUserId,
          attemptedAt: now,
          note: 'Verification code expired',
        });
        result = {
          verified: false,
          reason: 'expired',
          message: 'This verification code has expired.',
          booking,
        };
        return;
      }

      const secretMatched =
        params.method === 'otp'
          ? Boolean(params.otp && booking.verificationOtp === params.otp)
          : Boolean(params.qrToken && booking.verificationQrToken === params.qrToken);

      if (!secretMatched) {
        booking.verificationLogs.unshift({
          id: makeId('vlog'),
          method: params.method,
          outcome: 'invalid',
          actorId: params.providerUserId,
          attemptedAt: now,
          note: params.method === 'otp' ? 'Incorrect OTP entered' : 'Invalid QR token scanned',
        });
        result = {
          verified: false,
          reason: 'invalid',
          message:
            params.method === 'otp'
              ? 'Incorrect 4-digit OTP. Ask the customer to check their Booking Details.'
              : 'QR token mismatch. Please scan the valid booking QR code.',
          booking,
        };
        return;
      }

      // Valid first-time verification -> strictly enforce category lifecycle!
      booking.verificationStatus = params.method === 'otp' ? 'verified_otp' : 'verified_qr';
      booking.verifiedAt = now;
      booking.verifiedByProviderId = booking.providerId;
      booking.verifiedMethod = params.method;

      const nextStage: BookingStatus =
        booking.category === 'ride'
          ? 'ride_started'
          : booking.category === 'stay'
            ? 'checked_in'
            : 'otp_verified';

      const stageLabel =
        booking.category === 'ride'
          ? `${params.method.toUpperCase()} verified · Ride started`
          : booking.category === 'stay'
            ? `${params.method.toUpperCase()} verified · Checked in`
            : `${params.method.toUpperCase()} verified · Ready for handover`;

      booking.bookingStatus = nextStage;
      booking.updatedAt = now;
      booking.verificationLogs.unshift({
        id: makeId('vlog'),
        method: params.method,
        outcome: 'succeeded',
        actorId: params.providerUserId,
        attemptedAt: now,
        note: stageLabel,
      });
      booking.timeline.push({
        status: nextStage,
        label: stageLabel,
        at: now,
        actor: 'Provider verification',
      });

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: booking.customerId,
        targetRole: 'customer',
        type: 'booking_verified',
        category: booking.category,
        title:
          booking.category === 'ride'
            ? 'Ride started'
            : booking.category === 'stay'
              ? 'Checked in'
              : 'Order picked up',
        body: booking.listingTitle,
        imageUrl: booking.listingImage || undefined,
        relatedId: booking.id,
        actionRoute: `/app/bookings/${booking.id}`,
        isRead: false,
        createdAt: now,
      });

      result = {
        verified: true,
        message: stageLabel,
        booking,
      };
    });

    return result;
  }

  async advanceBookingStage(params: {
    bookingId: string;
    nextStatus: BookingStatus;
    actorUserId: string;
    note?: string;
  }): Promise<Booking> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let updatedBooking!: Booking;

    mockDb.update((draft) => {
      const booking = draft.bookings.find((b) => b.id === params.bookingId);
      if (!booking) throw new Error('Booking not found.');
      if (booking.bookingStatus === 'cancelled') {
        throw new Error('Cancelled bookings cannot advance stages.');
      }

      const stageLabels: Partial<Record<BookingStatus, string>> = {
        preparing: 'Order is being prepared',
        ready_for_pickup: 'Order ready for pickup',
        out_for_delivery: 'Order is out for delivery',
        handed_over:
          booking.fulfillmentMode === 'delivery'
            ? 'Order delivered to customer'
            : 'Food handed over to customer',
        driver_arriving: 'Driver arriving at pickup point',
        driver_arrived: 'Driver arrived at pickup point',
        ride_started: 'Ride started',
        check_in_pending: 'Ready for check-in',
        checked_in: 'Guest checked in',
        checked_out: 'Guest checked out',
        completed:
          booking.category === 'food'
            ? 'Order completed'
            : booking.category === 'ride'
              ? 'Ride completed'
              : 'Stay completed',
      };

      // Enforce OTP/QR verification before completion unless already verified
      if (
        (params.nextStatus === 'completed' ||
          params.nextStatus === 'handed_over' ||
          params.nextStatus === 'checked_out') &&
        booking.verificationStatus === 'pending'
      ) {
        throw new Error('Verify customer OTP or QR code before marking handover/completion.');
      }

      booking.bookingStatus = params.nextStatus;
      booking.updatedAt = now;
      booking.timeline.push({
        status: params.nextStatus,
        label: stageLabels[params.nextStatus] ?? params.nextStatus,
        at: now,
        note: params.note,
      });

      // Settle provider earnings on completion (idempotent - never doubles!)
      if (params.nextStatus === 'completed' && booking.settlementStatus === 'pending') {
        this.applySettlementInDraft(draft, booking, now, 'Auto-settled upon booking completion');
      }

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: booking.customerId,
        targetRole: 'customer',
        type: 'booking_status',
        category: booking.category,
        title: stageLabels[params.nextStatus] ?? 'Booking updated',
        body: booking.listingTitle,
        imageUrl: booking.listingImage || undefined,
        relatedId: booking.id,
        actionRoute: `/app/bookings/${booking.id}`,
        isRead: false,
        createdAt: now,
      });

      updatedBooking = booking;
    });

    return updatedBooking;
  }

  private applySettlementInDraft(
    draft: MockDatabaseSnapshot,
    booking: Booking,
    now: string,
    note: string,
  ): ProviderSettlement {
    booking.settlementStatus = 'settled';
    booking.settledAt = now;

    const provider = draft.providers.find((p) => p.id === booking.providerId);
    const stlTx: Transaction = {
      id: makeId('tx-stl'),
      userId: provider?.userId ?? booking.providerId,
      purpose: 'provider_settlement',
      listingId: booking.listingId,
      bookingId: booking.id,
      listingTitle: `Settlement — ${booking.listingTitle} (${booking.bookingCode})`,
      category: booking.category,
      amountMinor: booking.providerEarningMinor,
      baseAmountMinor: booking.baseSubtotalMinor,
      commissionAmountMinor: booking.platformFeeMinor,
      taxAmountMinor: booking.taxMinor,
      currency: booking.currency,
      method: 'wallet_mock',
      status: 'succeeded',
      receiptNumber: `RHI-STL-${Math.floor(10000 + Math.random() * 90000)}`,
      createdAt: now,
      updatedAt: now,
    };
    draft.transactions.unshift(stlTx);
    booking.settlementTransactionId = stlTx.id;

    let settlement = draft.settlements.find((s) => s.bookingId === booking.id);
    if (settlement) {
      settlement.status = 'settled';
      settlement.settledAt = now;
      settlement.note = note;
    } else {
      settlement = {
        id: makeId('stl'),
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        providerId: booking.providerId,
        category: booking.category,
        listingTitle: booking.listingTitle,
        customerPaidMinor: booking.totalPayableMinor,
        commissionMinor: booking.platformFeeMinor,
        netEarningMinor: booking.providerEarningMinor,
        status: 'settled',
        createdAt: booking.createdAt,
        settledAt: now,
        note,
      };
      draft.settlements.unshift(settlement);
    }

    booking.timeline.push({
      status: 'settled',
      label: 'Provider settlement released',
      at: now,
      note,
    });

    if (provider) {
      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: provider.userId,
        targetRole: 'provider',
        type: 'settlement_credited',
        category: booking.category,
        title: 'Settlement credited to wallet',
        body: `₹${Math.round(booking.providerEarningMinor / 100)} from ${booking.bookingCode} is now available in your Wallet.`,
        relatedId: booking.id,
        actionRoute: '/provider/wallet',
        isRead: false,
        createdAt: now,
      });
    }

    return settlement;
  }

  async releaseProviderSettlement(
    bookingId: string,
    adminActor = 'Admin',
  ): Promise<{ booking: Booking; settlement: ProviderSettlement }> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let updatedBooking!: Booking;
    let settledRecord!: ProviderSettlement;

    mockDb.update((draft) => {
      const booking = draft.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');
      if (booking.bookingStatus === 'cancelled' || booking.paymentStatus === 'refunded') {
        throw new Error('Cancelled or refunded bookings are not eligible for settlement.');
      }
      if (booking.settlementStatus === 'settled') {
        throw new Error('ALREADY_SETTLED: Settlement has already been released for this booking.');
      }
      settledRecord = this.applySettlementInDraft(
        draft,
        booking,
        now,
        `Settlement released by ${adminActor}`,
      );
      booking.updatedAt = now;
      updatedBooking = booking;
    });

    return { booking: updatedBooking, settlement: settledRecord };
  }

  async cancelBooking(params: {
    bookingId: string;
    cancelledBy: 'customer' | 'provider' | 'admin';
    actorUserId: string;
    reason: string;
  }): Promise<{ booking: Booking; refundTransaction?: Transaction }> {
    await simulateNetworkDelay();
    const now = new Date().toISOString();
    let updatedBooking!: Booking;
    let refundTx: Transaction | undefined;

    mockDb.update((draft) => {
      const booking = draft.bookings.find((b) => b.id === params.bookingId);
      if (!booking) throw new Error('Booking not found.');
      if (booking.bookingStatus === 'cancelled') {
        throw new Error('ALREADY_CANCELLED: This booking is already cancelled.');
      }
      if (
        params.cancelledBy !== 'admin' &&
        (booking.bookingStatus === 'completed' ||
          booking.bookingStatus === 'ride_started' ||
          booking.bookingStatus === 'checked_in' ||
          booking.bookingStatus === 'checked_out' ||
          booking.bookingStatus === 'handed_over')
      ) {
        throw new Error('Booking cannot be cancelled after service verification or start.');
      }

      booking.bookingStatus = 'cancelled';
      booking.paymentStatus = 'refunded';
      booking.verificationStatus = 'expired';
      booking.settlementStatus = 'reversed';
      booking.cancelledAt = now;
      booking.cancelledBy = params.cancelledBy;
      booking.cancellationReason = params.reason.trim() || 'Cancelled upon request';
      booking.refundAmountMinor = booking.totalPayableMinor;
      booking.refundedAt = now;
      booking.updatedAt = now;

      // Restore availability to all listings in the order
      if (booking.category === 'food' && booking.items && booking.items.length > 0) {
        for (const line of booking.items) {
          const lineListing = draft.listings.find((l) => l.id === line.listingId);
          if (lineListing && lineListing.category === 'food') {
            lineListing.availableServings += line.quantity;
            if (lineListing.status === 'unavailable' && lineListing.availableServings > 0) {
              lineListing.status = 'active';
            }
            lineListing.updatedAt = now;
          }
        }
      } else {
        const listing = draft.listings.find((l) => l.id === booking.listingId);
        if (listing) {
          if (listing.category === 'food') {
            listing.availableServings += booking.quantity;
            if (listing.status === 'unavailable' && listing.availableServings > 0) {
              listing.status = 'active';
            }
          } else if (listing.category === 'ride') {
            listing.availableSeats += booking.quantity;
            if (listing.status === 'unavailable' && listing.availableSeats > 0) {
              listing.status = 'active';
            }
          } else if (listing.category === 'stay') {
            const incRooms = booking.roomsCount ?? 1;
            if (typeof listing.availableRooms === 'number') {
              listing.availableRooms = Math.min(
                listing.totalRooms ?? listing.availableRooms + incRooms,
                listing.availableRooms + incRooms,
              );
              if (listing.status === 'unavailable' && listing.availableRooms > 0) {
                listing.status = 'active';
              }
            }
          }
          listing.updatedAt = now;
        }
      }

      const stl = draft.settlements.find((s) => s.bookingId === booking.id);
      if (stl) {
        stl.status = 'reversed';
        stl.note = `Reversed due to ${params.cancelledBy} cancellation`;
      }

      const origTx = draft.transactions.find((t) => t.id === booking.transactionId);
      if (origTx) {
        origTx.status = 'refunded';
        origTx.refundReason = booking.cancellationReason;
        origTx.updatedAt = now;
      }

      refundTx = {
        id: makeId('tx-refnd'),
        userId: booking.customerId,
        purpose: 'booking_refund',
        listingId: booking.listingId,
        bookingId: booking.id,
        listingTitle: `Refund — ${booking.listingTitle} (${booking.bookingCode})`,
        category: booking.category,
        amountMinor: booking.totalPayableMinor,
        baseAmountMinor: booking.baseSubtotalMinor,
        commissionAmountMinor: booking.platformFeeMinor,
        taxAmountMinor: booking.taxMinor,
        currency: booking.currency,
        method: booking.paymentMethod,
        status: 'refunded',
        receiptNumber: `RHI-RFD-${Math.floor(10000 + Math.random() * 90000)}`,
        refundReason: booking.cancellationReason,
        createdAt: now,
        updatedAt: now,
      };
      draft.transactions.unshift(refundTx);

      booking.timeline.push({
        status: 'cancelled',
        label: `Cancelled by ${params.cancelledBy}`,
        at: now,
        note: booking.cancellationReason,
      });
      booking.timeline.push({
        status: 'refunded',
        label: 'Full booking refund initiated',
        at: now,
      });

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId: booking.customerId,
        targetRole: 'customer',
        type: 'booking_cancelled',
        category: booking.category,
        title: 'Booking cancelled',
        body: `${booking.listingTitle} · ₹${Math.round(booking.totalPayableMinor / 100)} refund initiated`,
        relatedId: booking.id,
        actionRoute: `/app/bookings/${booking.id}`,
        isRead: false,
        createdAt: now,
      });

      const provider = draft.providers.find((p) => p.id === booking.providerId);
      if (provider) {
        draft.notifications.unshift({
          id: makeId('ntf'),
          userId: provider.userId,
          targetRole: 'provider',
          type: 'booking_cancelled',
          category: booking.category,
          title: 'Booking cancelled',
          body: `${booking.listingTitle} · ${booking.serviceSummary}`,
          relatedId: booking.id,
          actionRoute: `/provider/bookings/${booking.id}`,
          isRead: false,
          createdAt: now,
        });
      }

      updatedBooking = booking;
    });

    return { booking: updatedBooking, refundTransaction: refundTx };
  }

  async getProviderWalletSummary(providerId: string): Promise<ProviderWalletSummary> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const providerSettlements = (db.settlements ?? [])
      .filter((s) => s.providerId === providerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    let totalEarningsMinor = 0;
    let pendingSettlementsMinor = 0;
    let completedSettlementsMinor = 0;
    let completedSettlementsCount = 0;
    let refundAdjustmentsMinor = 0;

    for (const stl of providerSettlements) {
      if (stl.status === 'settled') {
        completedSettlementsMinor += stl.netEarningMinor;
        completedSettlementsCount += 1;
        totalEarningsMinor += stl.netEarningMinor;
      } else if (stl.status === 'pending') {
        pendingSettlementsMinor += stl.netEarningMinor;
        totalEarningsMinor += stl.netEarningMinor;
      } else if (stl.status === 'reversed') {
        refundAdjustmentsMinor += stl.netEarningMinor;
      }
    }

    return {
      providerId,
      totalEarningsMinor,
      pendingSettlementsMinor,
      availableBalanceMinor: completedSettlementsMinor,
      completedSettlementsMinor,
      completedSettlementsCount,
      refundAdjustmentsMinor,
      settlements: providerSettlements,
    };
  }

  async publishProviderListing(listingId: string, userId: string): Promise<Listing> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    if (!userId || !db.users.some((u) => u.id === userId)) {
      throw new Error('UNAUTHORIZED: Sign in required to publish a service.');
    }
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Service listing not found');

    const provider = db.providers.find((p) => p.id === listing.providerId);
    if (
      !provider ||
      (provider.verificationStatus !== 'approved' &&
        provider.categoryVerification[listing.category] !== 'approved')
    ) {
      throw new Error(
        'VERIFICATION_REQUIRED: Complete identity verification before publishing services live.',
      );
    }

    const planConfig = db.appSettings.listingPlansByCategory?.[listing.category];
    const validityDays = planConfig?.validityDays ?? (listing.category === 'ride' ? 14 : 30);
    const now = new Date().toISOString();
    let updatedListing!: Listing;

    mockDb.update((draft) => {
      const target = draft.listings.find((l) => l.id === listingId)!;
      target.publishingFeePaid = false;
      target.status = 'active';
      target.expiresAt = new Date(Date.now() + validityDays * 86400 * 1000).toISOString();
      target.updatedAt = now;

      const targetProvider = draft.providers.find((p) => p.id === target.providerId);
      if (targetProvider) {
        targetProvider.hasPublishedService = true;
        targetProvider.updatedAt = now;
      }

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId,
        targetRole: 'provider',
        type: 'listing_approved',
        category: target.category,
        title: 'Service published live',
        body: `${target.title} is now visible to customers on Raahi (${validityDays} days operational validity).`,
        imageUrl: target.images[0],
        relatedId: target.id,
        actionRoute: `/provider/services/${target.id}`,
        isRead: false,
        createdAt: now,
      });

      updatedListing = target;
    });

    return updatedListing;
  }

  async renewProviderListing(listingId: string, userId: string): Promise<Listing> {
    await simulateNetworkDelay();
    const db = mockDb.read();
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Service listing not found');

    const planConfig = db.appSettings.listingPlansByCategory?.[listing.category];
    const validityDays = planConfig?.validityDays ?? (listing.category === 'ride' ? 14 : 30);
    const now = new Date().toISOString();
    let updatedListing!: Listing;

    mockDb.update((draft) => {
      const target = draft.listings.find((l) => l.id === listingId)!;
      target.status = 'active';
      target.expiresAt = new Date(Date.now() + validityDays * 86400 * 1000).toISOString();
      target.updatedAt = now;

      draft.notifications.unshift({
        id: makeId('ntf'),
        userId,
        targetRole: 'provider',
        type: 'listing_approved',
        category: target.category,
        title: 'Service schedule extended',
        body: `${target.title} renewed for ${validityDays} days free of charge.`,
        imageUrl: target.images[0],
        relatedId: target.id,
        actionRoute: `/provider/services/${target.id}`,
        isRead: false,
        createdAt: now,
      });

      updatedListing = target;
    });

    return updatedListing;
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
      (!provider ||
        (provider.verificationStatus !== 'approved' &&
          provider.categoryVerification[listing.category] !== 'approved'))
    ) {
      throw new Error(
        'VERIFICATION_REQUIRED: Complete identity verification before publishing services live.',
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
        const targetProvider = draft.providers.find((p) => p.id === target.providerId);
        if (targetProvider && target.status === 'active') {
          targetProvider.hasPublishedService = true;
          targetProvider.updatedAt = now;
        }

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
      if (approve && tx.bookingId) {
        const bkg = (draft.bookings ?? []).find((b) => b.id === tx.bookingId);
        if (bkg && bkg.bookingStatus !== 'cancelled') {
          bkg.bookingStatus = 'cancelled';
          bkg.paymentStatus = 'refunded';
          bkg.verificationStatus = 'expired';
          bkg.settlementStatus = 'reversed';
          bkg.refundAmountMinor = tx.amountMinor;
          bkg.refundedAt = tx.updatedAt;
          const stl = (draft.settlements ?? []).find((s) => s.bookingId === bkg.id);
          if (stl) stl.status = 'reversed';
        }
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
    if (!listing || !provider || listing.providerId !== provider.id) {
      throw new Error('Listing or provider not found');
    }

    const isOwner = provider.userId === params.customerId;
    const hasActiveBooking = (db.bookings ?? []).some(
      (b) =>
        b.customerId === params.customerId &&
        (b.listingId === params.listingId ||
          Boolean(b.items?.some((item) => item.listingId === params.listingId))) &&
        b.paymentStatus === 'paid' &&
        b.bookingStatus !== 'cancelled',
    );
    if (!isOwner && !hasActiveBooking) {
      throw new Error('Complete a booking first to message the service provider.');
    }

    const commissionConfig = db.appSettings.commissionConfig ?? DEFAULT_COMMISSION_CONFIG;
    const listingPricing = calculateCustomerPriceBreakdown({
      unitBasePriceMinor: listing.priceMinor,
      category: listing.category,
      commissionConfig,
    });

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
        listingPriceMinor: existing.listingPriceMinor ?? listingPricing.customerUnitPriceMinor,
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
    const targetConv = dbCheck.conversations.find((c) => c.id === params.conversationId);
    if (!targetConv) {
      throw new Error('Conversation not found.');
    }
    const convProvider = dbCheck.providers.find((p) => p.id === targetConv.providerId);
    const isParticipant =
      params.senderId === targetConv.customerId || params.senderId === convProvider?.userId;
    if (!isParticipant) {
      throw new Error('UNAUTHORIZED: You are not a participant in this conversation.');
    }
    if (params.senderId === targetConv.customerId && targetConv.id !== 'conv-3') {
      const hasPaidBooking = (dbCheck.bookings ?? []).some(
        (b) =>
          b.customerId === targetConv.customerId &&
          (b.listingId === targetConv.listingId ||
            Boolean(b.items?.some((item) => item.listingId === targetConv.listingId))) &&
          b.paymentStatus === 'paid' &&
          b.bookingStatus !== 'cancelled',
      );
      if (!hasPaidBooking) {
        throw new Error('Complete a booking first to message the service provider.');
      }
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

  async markNotificationUnread(notificationId: string): Promise<void> {
    mockDb.update((draft) => {
      const n = draft.notifications.find((item) => item.id === notificationId);
      if (n) n.isRead = false;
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
      lower.includes('sedan') ||
      lower.includes('cab') ||
      lower.includes('auto') ||
      lower.includes('सवारी') ||
      lower.includes('भोपाल')
    ) {
      const dest =
        lower.includes('bhopal') || lower.includes('भोपाल')
          ? 'Bhopal'
          : lower.includes('ujjain') || lower.includes('उज्जैन')
            ? 'Ujjain'
            : undefined;
      return {
        understood: true,
        intent: 'search_ride',
        targetRoute: '/app/ride',
        filters: { category: 'ride', rideDestination: dest, query: '' },
        replyText:
          lang === 'hi'
            ? `${dest ? `${dest} जाने वाली ` : ''}उपलब्ध सवारियां दिखा रहा हूँ।`
            : `Showing available shared rides${dest ? ` heading to ${dest}` : ''}.`,
      };
    }

    // Stay intent
    if (
      lower.includes('room') ||
      lower.includes('stay') ||
      lower.includes('rent') ||
      lower.includes('flat') ||
      lower.includes('homestay') ||
      lower.includes('hostel') ||
      lower.includes('hotel') ||
      lower.includes('ujjain') ||
      lower.includes('उज्जैन') ||
      lower.includes('कमरा') ||
      lower.includes('कमरे') ||
      lower.includes('किराए')
    ) {
      const under5000 = lower.includes('5000') || lower.includes('5,000');
      const stayCity =
        lower.includes('ujjain') || lower.includes('उज्जैन')
          ? 'Ujjain'
          : lower.includes('bhawarkua')
            ? 'Bhawarkua'
            : lower.includes('palasia')
              ? 'Palasia'
              : lower.includes('vijay nagar')
                ? 'Vijay Nagar'
                : undefined;
      return {
        understood: true,
        intent: 'search_stay',
        targetRoute: '/app/stay',
        filters: {
          category: 'stay',
          stayArea: stayCity,
          query: stayCity ?? '',
          maxPriceMinor: under5000 ? 500000 : undefined,
        },
        replyText:
          lang === 'hi'
            ? `${stayCity ? `${stayCity} में ` : ''}${under5000 ? '₹5,000 से कम के ' : ''}उपलब्ध कमरे और ठहराव दिखा रहा हूँ।`
            : `Showing available rooms and stays${stayCity ? ` in ${stayCity}` : ''}${under5000 ? ' under ₹5,000/month' : ''}.`,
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
