export type UserRole = 'customer' | 'provider' | 'admin';

export type ServiceCategory = 'food' | 'ride' | 'stay';

export type SupportedLanguage = 'en' | 'hi';

export type ThemePreference = 'light' | 'dark' | 'system';

export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'info_required'
  | 'approved'
  | 'rejected'
  | 'expired';

export type IdentityVerificationState =
  | 'not_started'
  | 'pending'
  | 'verified'
  | 'failed'
  | 'retry_required';

export type ProviderIdentityMethod =
  | 'aadhaar_prototype'
  | 'pan'
  | 'driving_licence'
  | 'voter_id';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'paused'
  | 'rejected'
  | 'expired'
  | 'sold_out'
  | 'completed'
  | 'unavailable';

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface Location {
  id: string;
  label: string;
  area: string;
  city: string;
  state: string;
  countryCode: string;
  coordinates: GeoCoordinates;
  isApproximate?: boolean;
}

export interface SavedAddress {
  id: string;
  tag: 'home' | 'work' | 'other';
  customLabel?: string;
  location: Location;
}

export interface AccessibilityPreferences {
  textScale: 1 | 1.15 | 1.3;
  readAloudEnabled: boolean;
  speechRate: 0.85 | 1 | 1.2 | 1.4;
  preferredVoiceLang: SupportedLanguage;
  reducedMotion: boolean;
  highContrast: boolean;
  longPressToRead: boolean;
  voiceAssistantAutoListen: boolean;
}

export interface NotificationPreferences {
  nearbyFood: boolean;
  nearbyRide: boolean;
  nearbyStay: boolean;
  savedListingUpdates?: boolean;
  messages: boolean;
  payments: boolean;
  providerUpdates: boolean;
  promotional?: boolean;
  nearbyRadiusKm?: number;
}

export interface User {
  id: string;
  name: string;
  phone?: string;
  phoneVerified?: boolean;
  email?: string;
  emailVerified?: boolean;
  avatarUrl?: string;
  roles: UserRole[];
  activeRole: UserRole;
  preferredLanguage: SupportedLanguage;
  dateOfBirth?: string;
  address?: string;
  homeLocation?: Location;
  savedAddresses: SavedAddress[];
  blockedUserIds: string[];
  onboardingCompleted: boolean;
  profileCompleted: boolean;
  providerOnboardingCompleted?: boolean;
  isDemoAccount: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderProfile {
  id: string;
  userId: string;
  displayName: string;
  providerType: 'individual' | 'business';
  businessName?: string;
  bio: string;
  avatarUrl?: string;
  city: string;
  countryCode: string;
  dateOfBirth?: string;
  address?: string;
  govtIdType?: 'aadhaar' | 'pan' | 'passport' | 'driving_licence' | 'voter_id';
  maskedGovtIdNumber?: string;
  identityMethod?: ProviderIdentityMethod;
  identityState?: IdentityVerificationState;
  identityConsentAccepted?: boolean;
  identityConsentAt?: string;
  identityFailureReason?: string;
  hasPublishedService?: boolean;
  categories: ServiceCategory[];
  verificationStatus: VerificationStatus;
  categoryVerification: Record<ServiceCategory, VerificationStatus>;
  verifiedAt?: string;
  verificationExpiresAt?: string;
  contactPhone: string;
  contactWhatsApp?: string;
  contactEmail?: string;
  preferredContactMethods: ('chat' | 'phone' | 'whatsapp')[];
  savedVehicles?: VehicleInfo[];
  ratingAverage: number;
  reviewCount: number;
  completedConnections: number;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleInfo {
  id: string;
  makeModel: string;
  vehicleType: 'hatchback' | 'sedan' | 'suv' | 'two_wheeler' | 'mpv';
  color: string;
  plateLastFour: string;
  seatsCapacity: number;
  acAvailable: boolean;
  musicSystem?: boolean;
  chargingPort?: boolean;
  fuelType?: 'petrol' | 'diesel' | 'cng' | 'electric' | 'hybrid';
}

export interface VerificationDocument {
  id: string;
  documentType:
    | 'identity_card'
    | 'food_registration'
    | 'kitchen_address_proof'
    | 'driving_licence'
    | 'vehicle_registration'
    | 'vehicle_insurance'
    | 'property_ownership'
    | 'rental_authorisation';
  label: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  previewUrl?: string;
  status: 'uploaded' | 'verified' | 'rejected';
  rejectionReason?: string;
  uploadedAt: string;
}

export interface VerificationRequest {
  id: string;
  providerId: string;
  userId: string;
  category: ServiceCategory;
  providerType: 'individual' | 'business';
  countryCode: string;
  applicantName: string;
  businessName?: string;
  dateOfBirth?: string;
  addressSummary: string;
  profilePhotoUrl?: string;
  govtIdType?: 'aadhaar' | 'pan' | 'passport' | 'driving_licence' | 'voter_id';
  maskedGovtIdNumber?: string;
  aadhaarConsentAccepted?: boolean;
  documents: VerificationDocument[];
  declarationsAccepted: boolean;
  status: VerificationStatus;
  reviewerNote?: string;
  submittedAt: string;
  reviewedAt?: string;
  expiresAt?: string;
}

export interface ListingBase {
  id: string;
  providerId: string;
  category: ServiceCategory;
  title: string;
  description: string;
  images: string[];
  /** Approximate public location shown before contact unlock */
  publicLocation: Location;
  /** Exact private address revealed only after entitlement or to owner/admin */
  privateAddress?: string;
  /** Price in integer minor units (INR paise, e.g. 12000 = ₹120) */
  priceMinor: number;
  currency: 'INR';
  status: ListingStatus;
  rejectionReason?: string;
  viewCount: number;
  unlockCount: number;
  saveCount: number;
  publishingFeePaid: boolean;
  publishingTransactionId?: string;
  contactPreferences: ('chat' | 'phone' | 'whatsapp')[];
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export type AvailabilityFrequency = 'one_time' | 'daily' | 'selected_days';
export type WeekdayCode = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface AvailabilitySchedule {
  frequency: AvailabilityFrequency;
  date?: string;
  startDate?: string;
  endDate?: string;
  daysOfWeek?: WeekdayCode[];
  fromTime?: string;
  untilTime?: string;
  capacity?: number;
}

export interface FoodEstablishment {
  id: string;
  providerId: string;
  name: string;
  foodSource:
    | 'homemade'
    | 'restaurant_hotel'
    | 'hotel_kitchen'
    | 'tiffin_service'
    | 'cloud_kitchen'
    | 'other';
  description: string;
  coverImage?: string;
  cuisines: string[];
  menuCategories: string[];
  publicLocation: Location;
  privateAddress?: string;
  fulfillmentOptions: ('pickup' | 'local_delivery')[];
  pickupInstructions?: string;
  deliveryRadiusKm?: number;
  operatingHours: {
    from: string;
    until: string;
  };
  fssaiNumber?: string;
  kitchenDietaryType?: 'pure_veg' | 'veg_non_veg' | 'non_veg_only';
  dineInAvailable?: boolean;
  seatingCapacity?: number;
  avgPrepTimeMinutes?: number;
  packagingChargeMinor?: number;
  tiffinPlanType?: 'per_meal' | 'weekly' | 'monthly';
  isAcceptingOrders: boolean;
  status: 'active' | 'paused' | 'draft';
  ratingAverage: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FoodListing extends ListingBase {
  category: 'food';
  establishmentId?: string;
  menuCategory?: string;
  isAvailableToday?: boolean;
  foodSource?:
    | 'homemade'
    | 'restaurant_hotel'
    | 'hotel_kitchen'
    | 'tiffin_service'
    | 'cloud_kitchen'
    | 'other';
  kitchenOrBusinessName?: string;
  businessLicenseOrNotes?: string;
  cuisine: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'tiffin';
  dietary: ('veg' | 'vegan' | 'jain' | 'eggetarian' | 'non_veg')[];
  allergens: string[];
  portionSize: string;
  availableServings: number;
  prepTimeMinutes: number;
  availableFrom: string;
  availableUntil: string;
  availabilitySchedule?: AvailabilitySchedule;
  fulfillmentOptions: ('pickup' | 'local_delivery')[];
  pickupPriceMinor?: number;
  deliveryPriceMinor?: number;
  isHomemade?: boolean;
  isFreshlyCooked?: boolean;
  allergenStatus?: 'declared' | 'none' | 'unknown';
  fssaiNumber?: string;
  pickupInstructions?: string;
  deliveryRadiusKm?: number;
  deliveryFrom?: string;
  deliveryUntil?: string;
  spiceLevel?: 'mild' | 'medium' | 'spicy' | 'none';
  isJainAvailable?: boolean;
  isBestseller?: boolean;
  addOnsNote?: string;
}

export interface RideListing extends ListingBase {
  category: 'ride';
  rideType?: 'personal_carpool' | 'commercial_taxi' | 'other';
  commercialPermitOrBadgeNumber?: string;
  availabilitySchedule?: AvailabilitySchedule;
  origin: Location;
  destination: Location;
  routeStops: string[];
  departureAt: string;
  estimatedDurationMinutes: number;
  availableSeats: number;
  totalSeats: number;
  vehicle: VehicleInfo;
  pickupPoints: string[];
  dropoffPoints: string[];
  luggagePolicy: 'small_bag' | 'medium_suitcase' | 'no_luggage';
  womenOnlyPreferred?: boolean;
  smokingAllowed?: boolean;
  petsAllowed?: boolean;
  flexiblePickup?: boolean;
  luggageAllowed?: boolean;
  instantSummaryNote?: string;
  baggageSpace?: string;
  driverNotes?: string;
}

export interface StayProperty {
  id: string;
  providerId: string;
  name: string;
  propertyType: StayListing['propertyType'];
  description: string;
  coverImage?: string;
  galleryImages?: string[];
  publicLocation: Location;
  privateAddress?: string;
  propertyAmenities: string[];
  checkInTime: string;
  checkOutTime: string;
  houseRules: string[];
  cancellationPolicy?: string;
  verificationNote?: string;
  status: 'active' | 'paused' | 'draft';
  ratingAverage: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StayListing extends ListingBase {
  category: 'stay';
  propertyId?: string;
  roomTypeName?: string;
  totalRooms?: number;
  availableRooms?: number;
  roomNumbers?: string[];
  maintenanceRoomNumbers?: string[];
  bedType?: 'single' | 'double' | 'queen' | 'king' | 'bunk' | 'twin';
  maxAdults?: number;
  maxChildren?: number;
  acAvailable?: boolean;
  bathroomType?: 'attached' | 'shared';
  roomSizeSqFt?: number;
  roomAmenities?: string[];
  mealPlan?: 'room_only' | 'breakfast_included' | 'half_board' | 'full_board';
  extraGuestChargeMinor?: number;
  blockedDates?: string[];
  cancellationPolicy?: string;
  checkInTime?: string;
  checkOutTime?: string;
  propertyType:
    | 'private_room'
    | 'entire_home'
    | 'homestay'
    | 'hotel'
    | 'hostel'
    | 'guest_house'
    | 'apartment'
    | 'shared_room'
    | 'studio'
    | '1bhk'
    | '2bhk'
    | 'pg';
  propertyBusinessName?: string;
  propertyUnitsOrRoomsCount?: number;
  checkInOutTime?: string;
  availabilitySchedule?: AvailabilitySchedule;
  billingPeriod: 'night' | 'month';
  depositMinor: number;
  furnishing: 'furnished' | 'semi_furnished' | 'unfurnished';
  amenities: string[];
  availableFrom: string;
  minStayLabel: string;
  bedrooms: number;
  bathrooms: number;
  houseRules: string[];
  preferredTenants: 'anyone' | 'students' | 'working_professionals' | 'families';
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  guestsAllowed?: boolean;
  stayCategory?: 'room' | 'flat' | 'pg' | 'hostel' | 'family_stay';
  electricityIncluded?: boolean;
  waterIncluded?: boolean;
  checkInNote?: string;
}

export type Listing = FoodListing | RideListing | StayListing;

export interface SavedListing {
  id: string;
  userId: string;
  listingId: string;
  savedAt: string;
}

export interface SavedSearch {
  id: string;
  userId: string;
  category?: ServiceCategory;
  query: string;
  locationLabel: string;
  radiusKm: number;
  maxPriceMinor?: number;
  alertsEnabled: boolean;
  createdAt: string;
}

export type PaymentPurpose =
  | 'booking_payment'
  | 'listing_publish'
  | 'listing_edit'
  | 'wallet_topup'
  | 'provider_settlement'
  | 'booking_refund'
  | 'referral_reward';

export type PaymentMethod = 'upi_mock' | 'card_mock' | 'wallet_mock';

export type PaymentStatus =
  | 'initiated'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'pending'
  | 'refund_requested'
  | 'refunded';

export interface Transaction {
  id: string;
  userId: string;
  purpose: PaymentPurpose;
  listingId: string;
  bookingId?: string;
  listingTitle: string;
  category: ServiceCategory;
  amountMinor: number;
  baseAmountMinor?: number;
  commissionAmountMinor?: number;
  taxAmountMinor?: number;
  currency: 'INR';
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber: string;
  failureReason?: string;
  refundReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAttempt {
  id: string;
  idempotencyKey: string;
  purpose: PaymentPurpose;
  listingId: string;
  amountMinor: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  bookingId?: string;
  errorMessage?: string;
}

export interface CategoryCommissionRule {
  category: ServiceCategory;
  percentage: number;
  activationDate: string;
  status: 'active' | 'paused';
  updatedAt: string;
  updatedBy?: string;
}

export type CommissionConfigMap = Record<ServiceCategory, CategoryCommissionRule>;

export type BookingStatus =
  | 'confirmed'
  | 'preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'driver_arriving'
  | 'driver_arrived'
  | 'otp_verified'
  | 'handed_over'
  | 'ride_started'
  | 'check_in_pending'
  | 'checked_in'
  | 'checked_out'
  | 'completed'
  | 'cancelled';

export type BookingPaymentStatus =
  | 'paid'
  | 'pending'
  | 'failed'
  | 'refund_requested'
  | 'refunded';

export type BookingVerificationStatus =
  | 'pending'
  | 'verified_otp'
  | 'verified_qr'
  | 'expired';

export type ProviderSettlementStatus =
  | 'not_eligible'
  | 'pending'
  | 'settled'
  | 'reversed';

export interface BookingVerificationLog {
  id: string;
  method: 'otp' | 'qr';
  outcome: 'succeeded' | 'invalid' | 'expired' | 'already_verified' | 'unauthorized';
  actorId: string;
  attemptedAt: string;
  note?: string;
}

export interface BookingTimelineEvent {
  status: BookingStatus | 'payment_confirmed' | 'cancelled' | 'refunded' | 'settled';
  label: string;
  at: string;
  actor?: string;
  note?: string;
}

export interface BookingLineItem {
  listingId: string;
  title: string;
  image?: string;
  menuCategory?: string;
  portionSize?: string;
  quantity: number;
  unitBasePriceMinor: number;
  lineSubtotalMinor: number;
  fulfillmentMode?: 'pickup' | 'delivery' | 'ride' | 'stay';
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  providerId: string;
  listingId: string;
  establishmentId?: string;
  establishmentName?: string;
  propertyId?: string;
  propertyName?: string;
  items?: BookingLineItem[];
  category: ServiceCategory;
  listingTitle: string;
  listingImage: string;
  serviceSummary: string;
  quantity: number;
  guestsCount?: number;
  roomsCount?: number;
  adultsCount?: number;
  childrenCount?: number;
  nightsCount?: number;
  assignedRoomNumbers?: string[];
  fulfillmentMode?: 'pickup' | 'delivery' | 'ride' | 'stay';
  pickupOrDeliverySlot?: string;
  deliveryAddress?: string;
  scheduledAt: string;
  checkOutAt?: string;
  customerNotes?: string;
  unitBasePriceMinor: number;
  baseSubtotalMinor: number;
  commissionPct: number;
  platformFeeMinor: number;
  taxMinor: number;
  discountMinor: number;
  totalPayableMinor: number;
  providerEarningMinor: number;
  currency: 'INR';
  paymentStatus: BookingPaymentStatus;
  bookingStatus: BookingStatus;
  verificationStatus: BookingVerificationStatus;
  settlementStatus: ProviderSettlementStatus;
  transactionId: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
  verificationOtp: string;
  verificationQrToken: string;
  verificationExpiresAt: string;
  verifiedAt?: string;
  verifiedByProviderId?: string;
  verifiedMethod?: 'otp' | 'qr';
  verificationLogs: BookingVerificationLog[];
  cancelledAt?: string;
  cancelledBy?: 'customer' | 'provider' | 'admin';
  cancellationReason?: string;
  refundAmountMinor?: number;
  refundedAt?: string;
  settledAt?: string;
  settlementTransactionId?: string;
  timeline: BookingTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface ProviderSettlement {
  id: string;
  bookingId: string;
  bookingCode: string;
  providerId: string;
  category: ServiceCategory;
  listingTitle: string;
  customerPaidMinor: number;
  commissionMinor: number;
  netEarningMinor: number;
  status: ProviderSettlementStatus;
  createdAt: string;
  settledAt?: string;
  note?: string;
}

export interface ProviderWalletSummary {
  providerId: string;
  totalEarningsMinor: number;
  pendingSettlementsMinor: number;
  availableBalanceMinor: number;
  completedSettlementsMinor: number;
  completedSettlementsCount: number;
  refundAdjustmentsMinor: number;
  settlements: ProviderSettlement[];
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  listingPriceMinor?: number;
  listingPriceSuffix?: string;
  category: ServiceCategory;
  customerId: string;
  providerId: string;
  participantName: string;
  participantAvatar?: string;
  isOnline?: boolean;
  lastSeenAt?: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
  isArchived: boolean;
  isMuted?: boolean;
  isBlocked: boolean;
  blockedByUserId?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  type?: 'text' | 'image' | 'voice';
  text: string;
  imageUrl?: string;
  imageCaption?: string;
  voiceUrl?: string;
  voiceDurationSec?: number;
  voiceWaveform?: number[];
  replyToId?: string;
  replyToSenderName?: string;
  replyToText?: string;
  editedAt?: string;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  createdAt: string;
}

export type NotificationType =
  | 'nearby_food'
  | 'saved_food'
  | 'nearby_ride'
  | 'ride_reminder'
  | 'ride_cancelled'
  | 'nearby_stay'
  | 'saved_stay'
  | 'new_message'
  | 'payment_success'
  | 'payment_failure'
  | 'booking_confirmed'
  | 'booking_verified'
  | 'booking_status'
  | 'booking_cancelled'
  | 'settlement_credited'
  | 'wallet_credit'
  | 'verification_update'
  | 'listing_approved'
  | 'listing_rejected'
  | 'listing_expired'
  | 'support_update'
  | 'promo';

export interface Notification {
  id: string;
  userId: string;
  targetRole: UserRole;
  type: NotificationType;
  category?: ServiceCategory;
  title: string;
  body: string;
  imageUrl?: string;
  isAvatar?: boolean;
  relatedId?: string;
  actionRoute?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: 'listing' | 'user' | 'conversation';
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface SupportRequest {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  category: 'payment' | 'safety' | 'verification' | 'technical' | 'account';
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListingPlanConfig {
  category: ServiceCategory;
  priceMinor: number;
  validityDays: number;
  paidEditFeeMinor: number;
  freeOperationalFields: string[];
  paidEditFields: string[];
}

export interface ProviderReview {
  id: string;
  providerId: string;
  listingId: string;
  listingTitle: string;
  category: ServiceCategory;
  customerName: string;
  customerAvatar?: string;
  rating: number;
  comment: string;
  verifiedContact: boolean;
  createdAt: string;
  providerReply?: string;
  providerRepliedAt?: string;
  reportedReason?: string;
}

export interface AppSettings {
  commissionConfig: CommissionConfigMap;
  platformTaxPercentage: number;
  listingPublishFeeMinor: number;
  listingPlansByCategory?: Record<ServiceCategory, ListingPlanConfig>;
  currency: 'INR';
  defaultCountryCode: string;
  supportedRadiiKm: number[];
  verificationRequirementsByCategory: Record<
    ServiceCategory,
    {
      requiredDocTypes: VerificationDocument['documentType'][];
      disclaimer: string;
    }
  >;
}

export interface CountryConfig {
  code: string;
  name: string;
  dialCode: string;
  currency: string;
  currencySymbol: string;
  supported: boolean;
}

export interface ListingFilterState {
  category?: ServiceCategory;
  query: string;
  maxDistanceKm: number;
  sortBy: 'distance' | 'price_asc' | 'price_desc' | 'newest' | 'earliest_departure' | 'top_rated';
  maxPriceMinor?: number;
  verifiedOnly: boolean;
  // Food filters
  cuisine?: string;
  dietary?: string;
  fulfillment?: 'pickup' | 'local_delivery';
  foodSource?: FoodListing['foodSource'];
  foodSourceTag?: 'homemade' | 'restaurant' | 'tiffin' | 'hotel_kitchen' | 'cloud_kitchen';
  // Ride filters
  rideOrigin?: string;
  rideDestination?: string;
  rideDate?: string;
  minSeats?: number;
  // Stay filters
  stayArea?: string;
  stayCheckIn?: string;
  stayCheckOut?: string;
  stayGuests?: number;
  propertyType?: StayListing['propertyType'];
  propertyTypes?: StayListing['propertyType'][];
  furnishing?: StayListing['furnishing'];
  amenity?: string;
}

export type ReferralStatus = 'invited' | 'registered' | 'pending' | 'rewarded';

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referredUserId?: string;
  referredName: string;
  referredPhoneMasked?: string;
  referredPhoneNormalized?: string;
  referralCode: string;
  status: ReferralStatus;
  rewardMinor: number;
  createdAt: string;
  registeredAt?: string;
  completedBookingAt?: string;
  rewardedAt?: string;
  walletTransactionId?: string;
}

export interface ReferralSummary {
  referralCode: string;
  shareLink: string;
  rewardPerReferralMinor: number;
  totalEarningsMinor: number;
  successfulReferrals: number;
  pendingCount: number;
  referrals: ReferralRecord[];
}
