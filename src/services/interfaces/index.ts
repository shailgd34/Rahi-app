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

export interface DiscoveryListingResult {
  listing: Listing;
  provider: ProviderProfile;
  distanceKm: number;
  isUnlocked: boolean;
}

export interface VoiceIntentResult {
  understood: boolean;
  intent:
    | 'search_food'
    | 'search_ride'
    | 'search_stay'
    | 'switch_language'
    | 'open_saved'
    | 'read_listing'
    | 'unknown';
  replyText: string;
  targetRoute?: string;
  languageChange?: SupportedLanguage;
  filters?: Partial<ListingFilterState>;
  requiresConfirmation?: boolean;
}

export type ListingInput =
  | (Omit<import('@/types/domain').FoodListing, 'id' | 'createdAt' | 'updatedAt'> & { id?: string })
  | (Omit<import('@/types/domain').RideListing, 'id' | 'createdAt' | 'updatedAt'> & { id?: string })
  | (Omit<import('@/types/domain').StayListing, 'id' | 'createdAt' | 'updatedAt'> & { id?: string });

export interface IRahiService {
  // Auth
  requestOtp(target: string): Promise<{ sent: boolean; demoOtpHint: string; expiresInSec: number }>;
  verifyOtp(target: string, code: string): Promise<{ valid: boolean; reason?: 'invalid' | 'expired' }>;
  signInWithPhoneOrEmail(params: {
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
  }): Promise<User>;
  signInWithSocial(provider: 'google' | 'apple' | 'facebook'): Promise<User>;
  signInDemoUser(preset: 'customer' | 'provider'): Promise<User>;
  signInDemoAdmin(passcode: string): Promise<boolean>;

  // Users & Providers
  getUserById(userId: string): Promise<User | null>;
  updateUserProfile(userId: string, patch: Partial<User>): Promise<User>;
  getProviderByUserId(userId: string): Promise<ProviderProfile | null>;
  ensureProviderProfile(userId: string, preferredCategory?: ServiceCategory): Promise<ProviderProfile>;
  getProviderById(providerId: string): Promise<ProviderProfile | null>;
  updateProviderProfile(providerId: string, patch: Partial<ProviderProfile>): Promise<ProviderProfile>;
  saveProviderVehicle(providerId: string, vehicle: Omit<VehicleInfo, 'id'> & { id?: string }): Promise<VehicleInfo>;
  deleteProviderVehicle(providerId: string, vehicleId: string): Promise<void>;
  listProviderReviews(providerId: string): Promise<ProviderReview[]>;
  submitCustomerReview(payload: {
    providerId: string;
    listingId: string;
    listingTitle: string;
    category: ServiceCategory;
    customerName: string;
    rating: number;
    comment: string;
  }): Promise<ProviderReview>;
  replyToProviderReview(reviewId: string, replyText: string): Promise<ProviderReview>;
  reportProviderReview(reviewId: string, reason: string): Promise<ProviderReview>;
  listAllProviders(): Promise<ProviderProfile[]>;
  listAllUsers(): Promise<User[]>;

  // Verification
  submitVerificationRequest(
    payload: Omit<VerificationRequest, 'id' | 'status' | 'submittedAt'>,
  ): Promise<VerificationRequest>;
  getVerificationRequestsForProvider(providerId: string): Promise<VerificationRequest[]>;
  listAllVerificationRequests(): Promise<VerificationRequest[]>;
  reviewVerificationRequest(
    requestId: string,
    decision: Extract<VerificationStatus, 'approved' | 'rejected' | 'expired' | 'info_required'>,
    reviewerNote?: string,
  ): Promise<VerificationRequest>;

  // Discovery & Listings
  discoverListings(params: {
    userLocation: Location;
    filters: ListingFilterState;
    userId?: string;
  }): Promise<DiscoveryListingResult[]>;
  getPublicListingPreview(
    listingId: string,
    userLocation: Location,
  ): Promise<DiscoveryListingResult | null>;
  getListingDetail(
    listingId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<DiscoveryListingResult | null>;
  listProviderListings(providerId: string): Promise<Listing[]>;
  listAllListingsForAdmin(): Promise<Listing[]>;
  createOrUpdateListing(listing: ListingInput): Promise<Listing>;
  updateListingOperationalDetails(
    listingId: string,
    patch: {
      availableServings?: number;
      availableFrom?: string;
      availableUntil?: string;
      availableSeats?: number;
      departureAt?: string;
      status?: ListingStatus;
    },
  ): Promise<Listing>;
  updateListingStatus(
    listingId: string,
    status: ListingStatus,
    rejectionReason?: string,
  ): Promise<Listing>;
  deleteListing(listingId: string): Promise<void>;

  // Payments & Entitlements
  getAppSettings(): Promise<AppSettings>;
  updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  hasContactEntitlement(userId: string, listingId: string): Promise<boolean>;
  getUserUnlockedListingIds(userId: string): Promise<string[]>;
  processContactUnlockPayment(params: {
    userId: string;
    listingId: string;
    method: PaymentMethod;
    idempotencyKey: string;
    simulateOutcome?: 'success' | 'failed' | 'pending';
  }): Promise<{ transaction: Transaction; entitlement?: ContactEntitlement }>;
  processListingPublishPayment(params: {
    userId: string;
    listingId: string;
    method: PaymentMethod;
    idempotencyKey: string;
    amountMinor?: number;
    planAction?: 'publish' | 'renew' | 'paid_edit';
    simulateOutcome?: 'success' | 'failed' | 'pending' | 'publish_failed';
    skipVerification?: boolean;
    activateImmediately?: boolean;
  }): Promise<{ transaction: Transaction; listing: Listing }>;
  listUserTransactions(userId: string): Promise<Transaction[]>;
  listAllTransactions(): Promise<Transaction[]>;
  requestRefund(transactionId: string, reason: string): Promise<Transaction>;
  resolveRefund(transactionId: string, approve: boolean): Promise<Transaction>;

  // Messaging
  listConversations(userId: string): Promise<Conversation[]>;
  getOrCreateConversation(params: {
    customerId: string;
    providerId: string;
    listingId: string;
  }): Promise<Conversation>;
  listMessages(conversationId: string): Promise<Message[]>;
  sendMessage(params: {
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
  }): Promise<Message>;
  editMessage(messageId: string, text: string): Promise<Message>;
  deleteMessage(messageId: string): Promise<void>;
  markConversationRead(conversationId: string): Promise<void>;
  markAllConversationsRead(userId: string): Promise<void>;
  toggleConversationMute(conversationId: string): Promise<Conversation>;
  toggleConversationArchive(conversationId: string): Promise<Conversation>;
  toggleConversationBlock(conversationId: string, blockedByUserId: string): Promise<Conversation>;
  getProviderById(providerId: string): Promise<ProviderProfile | null>;

  // Notifications
  listNotifications(userId: string): Promise<Notification[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  deleteNotification(notificationId: string): Promise<void>;

  // Reports & Support
  submitReport(report: Omit<Report, 'id' | 'status' | 'createdAt'>): Promise<Report>;
  listReports(): Promise<Report[]>;
  resolveReport(reportId: string, status: Report['status'], adminNote?: string): Promise<Report>;
  submitSupportRequest(
    req: Omit<SupportRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
  ): Promise<SupportRequest>;
  listSupportRequests(userId?: string): Promise<SupportRequest[]>;
  replySupportRequest(requestId: string, adminReply: string, status: SupportRequest['status']): Promise<SupportRequest>;

  // Voice Intent Parser
  interpretVoiceQuery(query: string, lang: SupportedLanguage): Promise<VoiceIntentResult>;

  // Refer & Earn
  getReferralSummary(userId: string): Promise<ReferralSummary>;
  recordReferralInvite(params: {
    userId: string;
    friendName: string;
    friendPhone?: string;
  }): Promise<ReferralRecord>;
  applyReferralCode(params: {
    referredUserId: string;
    referralCode: string;
  }): Promise<ReferralRecord>;
  completeReferralReward(params: {
    referralRecordId?: string;
    referredUserId?: string;
  }): Promise<{ record: ReferralRecord; transaction: Transaction }>;

  // Demo Maintenance
  resetDemoDatabase(): Promise<void>;
}
