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
  email?: string;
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

export interface FoodListing extends ListingBase {
  category: 'food';
  cuisine: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'tiffin';
  dietary: ('veg' | 'vegan' | 'jain' | 'eggetarian' | 'non_veg')[];
  allergens: string[];
  portionSize: string;
  availableServings: number;
  prepTimeMinutes: number;
  availableFrom: string;
  availableUntil: string;
  fulfillmentOptions: ('pickup' | 'local_delivery')[];
  isHomemade?: boolean;
  isFreshlyCooked?: boolean;
  allergenStatus?: 'declared' | 'none' | 'unknown';
  fssaiNumber?: string;
  pickupInstructions?: string;
  deliveryRadiusKm?: number;
}

export interface RideListing extends ListingBase {
  category: 'ride';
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

export interface StayListing extends ListingBase {
  category: 'stay';
  propertyType: 'private_room' | 'shared_room' | 'studio' | '1bhk' | '2bhk' | 'pg';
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

export type PaymentPurpose = 'contact_unlock' | 'listing_publish' | 'referral_reward';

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
  listingTitle: string;
  category: ServiceCategory;
  amountMinor: number;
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
  errorMessage?: string;
}

export interface ContactEntitlement {
  id: string;
  userId: string;
  listingId: string;
  providerId: string;
  transactionId: string;
  grantedAt: string;
  revokedAt?: string;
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
  | 'contact_unlocked'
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
  contactUnlockFeeMinor: number;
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
  sortBy: 'distance' | 'price_asc' | 'price_desc' | 'newest';
  maxPriceMinor?: number;
  verifiedOnly: boolean;
  // Food filters
  cuisine?: string;
  dietary?: string;
  fulfillment?: 'pickup' | 'local_delivery';
  // Ride filters
  rideDestination?: string;
  rideDate?: string;
  minSeats?: number;
  // Stay filters
  propertyType?: StayListing['propertyType'];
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
