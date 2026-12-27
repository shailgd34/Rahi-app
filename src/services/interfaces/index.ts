import type {
  AppSettings,
  Booking,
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
  SupportedLanguage,
  SupportRequest,
  Transaction,
  User,
  VehicleInfo,
  VerificationRequest,
  VerificationStatus,
} from '@/types/domain';
import type { CustomerPriceBreakdown } from '@/utils/pricing';

export interface DiscoveryListingResult {
  listing: Listing;
  provider: ProviderProfile;
  establishment?: FoodEstablishment;
  distanceKm: number;
  hasActiveBooking: boolean;
  pricing: CustomerPriceBreakdown;
}

export interface FoodEstablishmentResult {
  establishment: FoodEstablishment;
  provider: ProviderProfile;
  menuItems: DiscoveryListingResult[];
  distanceKm: number;
  hasActiveBooking: boolean;
  minPriceMinor: number;
}

export interface StayPropertyResult {
  property: import('@/types/domain').StayProperty;
  provider: ProviderProfile;
  roomTypes: DiscoveryListingResult[];
  distanceKm: number;
  hasActiveBooking: boolean;
  minPriceMinor: number;
}

export interface CreateBookingInput {
  userId: string;
  listingId: string;
  establishmentId?: string;
  items?: Array<{ listingId: string; quantity: number }>;
  quantity: number;
  guestsCount?: number;
  roomsCount?: number;
  adultsCount?: number;
  childrenCount?: number;
  nightsCount?: number;
  fulfillmentMode?: Booking['fulfillmentMode'];
  pickupOrDeliverySlot?: string;
  deliveryAddress?: string;
  deliveryDistanceKm?: number;
  scheduledAt: string;
  checkOutAt?: string;
  customerNotes?: string;
  discountMinor?: number;
  method: PaymentMethod;
  idempotencyKey: string;
  simulateOutcome?: 'success' | 'failed' | 'pending' | 'cancelled';
}

export interface BookingVerificationResult {
  verified: boolean;
  reason?: 'invalid' | 'expired' | 'already_verified' | 'unauthorized' | 'not_found' | 'cancelled';
  message: string;
  booking?: Booking;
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

export interface OtpRequestResult {
  sent: boolean;
  channel: 'sms' | 'email';
  maskedTarget: string;
  demoOtpHint: string;
  expiresInSec: number;
  isPrototype: boolean;
}

export interface OtpVerifyResult {
  valid: boolean;
  reason?: 'invalid' | 'expired' | 'rate_limited' | 'already_used' | 'failed';
  message?: string;
  attemptsRemaining?: number;
}

export interface ContactConflictResult {
  conflict: boolean;
  field?: 'phone' | 'email';
  existingUserId?: string;
  maskedTarget?: string;
}

export interface IRahiService {
  // Auth
  requestOtp(target: string, channel?: 'sms' | 'email'): Promise<OtpRequestResult>;
  verifyOtp(target: string, code: string): Promise<OtpVerifyResult>;
  signInWithPhoneOrEmail(params: {
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
    intendedRole?: 'customer' | 'provider';
  }): Promise<User>;
  checkContactConflict(params: {
    userId: string;
    phone?: string;
    email?: string;
  }): Promise<ContactConflictResult>;
  linkContactAccount(params: {
    currentUserId: string;
    existingUserId: string;
    verifiedPhone?: string;
    verifiedEmail?: string;
  }): Promise<User>;
  saveProviderOnboardingStep1(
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
  ): Promise<{ user: User; provider: ProviderProfile }>;
  submitProviderIdentityVerification(params: {
    providerId: string;
    userId: string;
    method: ProviderIdentityMethod;
    lastFourDigits?: string;
    simulatedOutcome?: IdentityVerificationState;
    consentAccepted: boolean;
    documentPhotoUrls?: string[];
  }): Promise<{ user: User; provider: ProviderProfile }>;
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
  listFoodEstablishments(params: {
    userLocation: Location;
    foodSource?: FoodListing['foodSource'];
    query?: string;
    userId?: string;
  }): Promise<FoodEstablishmentResult[]>;
  getFoodEstablishmentDetail(
    establishmentId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<FoodEstablishmentResult | null>;
  listProviderFoodEstablishments(providerId: string): Promise<FoodEstablishment[]>;
  createOrUpdateFoodEstablishment(
    payload: Omit<
      FoodEstablishment,
      'id' | 'createdAt' | 'updatedAt' | 'ratingAverage' | 'reviewCount'
    > & { id?: string },
  ): Promise<FoodEstablishment>;
  listStayProperties(params: {
    userLocation: Location;
    propertyType?: import('@/types/domain').StayListing['propertyType'];
    query?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    userId?: string;
  }): Promise<StayPropertyResult[]>;
  getStayPropertyDetail(
    propertyId: string,
    userLocation: Location,
    userId?: string,
  ): Promise<StayPropertyResult | null>;
  listProviderStayProperties(providerId: string): Promise<import('@/types/domain').StayProperty[]>;
  createOrUpdateStayProperty(
    payload: Omit<
      import('@/types/domain').StayProperty,
      'id' | 'createdAt' | 'updatedAt' | 'ratingAverage' | 'reviewCount'
    > & { id?: string },
  ): Promise<import('@/types/domain').StayProperty>;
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
      availableRooms?: number;
      blockedDates?: string[];
      maintenanceRoomNumbers?: string[];
      status?: ListingStatus;
    },
  ): Promise<Listing>;
  updateListingStatus(
    listingId: string,
    status: ListingStatus,
    rejectionReason?: string,
  ): Promise<Listing>;
  publishProviderListing(listingId: string, userId: string): Promise<Listing>;
  renewProviderListing(listingId: string, userId: string): Promise<Listing>;
  deleteListing(listingId: string): Promise<void>;

  // Settings, Commissions & Pricing
  getAppSettings(): Promise<AppSettings>;
  updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  getCommissionConfig(): Promise<CommissionConfigMap>;
  updateCommissionRule(
    category: ServiceCategory,
    patch: { percentage: number; activationDate: string; status: 'active' | 'paused'; updatedBy?: string },
  ): Promise<CommissionConfigMap>;

  // Bookings, Payments, Verification & Settlements
  createBookingAndPay(params: CreateBookingInput): Promise<{
    transaction: Transaction;
    booking?: Booking;
  }>;
  listCustomerBookings(userId: string): Promise<Booking[]>;
  listProviderBookings(providerId: string): Promise<Booking[]>;
  listAllBookings(): Promise<Booking[]>;
  getBookingDetail(
    bookingId: string,
    viewerUserId?: string,
  ): Promise<{
    booking: Booking;
    listing: Listing;
    provider: ProviderProfile;
    customer?: User;
  } | null>;
  verifyBookingOtp(params: {
    bookingId?: string;
    otp: string;
    providerUserId: string;
  }): Promise<BookingVerificationResult>;
  verifyBookingQr(params: {
    qrPayload: string;
    providerUserId: string;
  }): Promise<BookingVerificationResult>;
  advanceBookingStage(params: {
    bookingId: string;
    nextStatus: BookingStatus;
    actorUserId: string;
    note?: string;
  }): Promise<Booking>;
  cancelBooking(params: {
    bookingId: string;
    cancelledBy: 'customer' | 'provider' | 'admin';
    actorUserId: string;
    reason: string;
  }): Promise<{ booking: Booking; refundTransaction?: Transaction }>;
  releaseProviderSettlement(bookingId: string, adminActor?: string): Promise<{
    booking: Booking;
    settlement: ProviderSettlement;
  }>;
  getProviderWalletSummary(providerId: string): Promise<ProviderWalletSummary>;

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
