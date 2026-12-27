import { mockDb } from '@/services/mock/mockDatabase';
import type {
  Listing,
  ListingStatus,
  ProviderProfile,
  ReferralRecord,
  Report,
  ServiceCategory,
  SupportRequest,
  Transaction,
  User,
  VerificationRequest,
  VerificationStatus,
} from '@/types/domain';
import {
  DEFAULT_ADMIN_ROLES,
  hasAdminPermission,
  isWithinCallerAuthority,
  type AdminAccount,
  type AdminAction,
  type AdminModuleId,
  type AdminRoleDefinition,
  type PermissionMatrix,
} from './adminRbac';
import type { AdminSession } from './useAdminAuthStore';

const ADMIN_DB_KEY = 'rahi-admin-portal-db-v1';
const DEMO_2FA_CODE = '654321';

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  roleName: string;
  moduleId: AdminModuleId;
  action: string;
  resourceLabel: string;
  previousValue?: string;
  updatedValue?: string;
  result: 'success' | 'denied' | 'failed';
  createdAt: string;
}

export interface AdminBookingItem {
  id: string;
  customerId: string;
  customerName: string;
  providerId: string;
  providerName: string;
  listingId: string;
  listingTitle: string;
  category: ServiceCategory;
  bookingDate: string;
  amountMinor: number;
  commissionMinor: number;
  providerEarningMinor: number;
  paymentStatus: 'paid' | 'pending' | 'refunded' | 'failed';
  bookingStatus: 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  statusHistory: Array<{ status: string; at: string; note?: string }>;
}

export interface AdminPayoutItem {
  id: string;
  providerId: string;
  providerName: string;
  amountMinor: number;
  upiHandleMasked: string;
  status: 'pending' | 'completed' | 'failed';
  requestedAt: string;
  processedAt?: string;
  note?: string;
}

export const RAAHI_SUPPORT_CATEGORIES = [
  'Booking & payment',
  'Provider unreachable',
  'Incorrect service information',
  'OTP or QR verification',
  'Wallet recharge',
  'Failed payment',
  'Refund request',
  'Referral reward',
  'Listing approval',
  'Identity verification',
  'Account access',
  'Safety concern',
] as const;

export type RaahiSupportCategory = (typeof RAAHI_SUPPORT_CATEGORIES)[number];

export const RAAHI_REPORT_CATEGORIES = [
  'Misleading food listing',
  'Incorrect ride information',
  'Misleading property listing',
  'Fake service provider',
  'Inappropriate communication',
  'Spam or abusive review',
  'Suspicious referral activity',
  'Payment-related fraud',
  'Identity mismatch',
  'Unsafe behaviour',
  'Other policy violations',
] as const;

export type RaahiReportCategory = (typeof RAAHI_REPORT_CATEGORIES)[number];

export type SupportPriority = 'low' | 'medium' | 'high' | 'urgent';
export type SupportTicketStatus = 'open' | 'in_progress' | 'waiting' | 'resolved';

export interface AdminSupportThreadMessage {
  id: string;
  senderRole: 'customer' | 'provider' | 'agent' | 'system';
  actor: string;
  message: string;
  at: string;
  attachmentName?: string;
}

export interface AdminExtraSupportTicket {
  id: string;
  userId: string;
  userName: string;
  userRole: 'customer' | 'provider';
  subject: string;
  issueCategory: RaahiSupportCategory;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  priority: SupportPriority;
  assignedTo: string;
  unread: boolean;
  linkedListingId?: string;
  linkedProviderId?: string;
  linkedTransactionId?: string;
  linkedUnlockId?: string;
  linkedReportId?: string;
  attachments?: Array<{ id: string; name: string; kind: 'receipt' | 'screenshot' }>;
  createdAt: string;
  updatedAt: string;
  isPrototypeSample?: boolean;
}

export interface AdminNotificationCampaign {
  id: string;
  audience:
    | 'all'
    | 'customers'
    | 'providers'
    | 'all_customers'
    | 'all_providers'
    | 'food_providers'
    | 'ride_providers'
    | 'stay_providers'
    | 'specific_customers'
    | 'specific_providers'
    | 'location'
    | 'verification'
    | 'food'
    | 'ride'
    | 'stay'
    | 'selected';
  audienceDetail?: string;
  channel?: 'in_app' | 'push_gateway_pending' | 'sms_gateway_pending';
  destination?: string;
  templateId?: string;
  sourceKind?: 'manual' | 'automated';
  title: string;
  body: string;
  status: 'sent' | 'scheduled' | 'cancelled';
  recipientCount: number;
  scheduledFor?: string;
  createdAt: string;
  createdBy: string;
  isPrototypeSample?: boolean;
}

export interface AdminNotificationTemplate {
  id: string;
  name: string;
  sourceKind: 'automated' | 'manual';
  eventTrigger: string;
  defaultAudience: AdminNotificationCampaign['audience'];
  defaultChannel: 'in_app' | 'push_gateway_pending';
  title: string;
  body: string;
  destination: string;
}

export interface AdminReportEvidenceItem {
  id: string;
  label: string;
  kind: 'image' | 'chat' | 'receipt' | 'document';
  previewUrl?: string;
  excerpt?: string;
}

export interface AdminExtraReport extends Report {
  isPrototypeSample?: boolean;
}

export interface AdminTimelineEntry {
  id: string;
  action: string;
  actor: string;
  note: string;
  at: string;
}

export interface AdminReportMeta {
  reportCategory: RaahiReportCategory;
  priority: SupportPriority;
  assignedTo: string;
  reportedUserId?: string;
  reportedListingId?: string;
  relatedTransactionId?: string;
  relatedUnlockId?: string;
  linkedTicketId?: string;
  evidence: AdminReportEvidenceItem[];
  timeline: AdminTimelineEntry[];
  moderationActionsTaken: Array<{
    id: string;
    action: string;
    actor: string;
    reason: string;
    at: string;
  }>;
}

export interface ReferralCampaignConfig {
  rewardAmountMinor: number;
  minBookingMinor: number;
  expiryDays: number;
  campaignActive: boolean;
}

export type CustomerAccountStatus = 'active' | 'suspended' | 'blocked' | 'deactivated';
export type ProviderAccountStatus = 'active' | 'suspended' | 'blocked' | 'deactivated';
export type ExtendedDocStatus =
  | 'not_submitted'
  | 'submitted'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'resubmission_required'
  | 'expired';
export type ExtendedKycStatus =
  | 'pending'
  | 'verified'
  | 'resubmission_required'
  | 'rejected'
  | 'expired';
export type AdminListingModerationStatus =
  | ListingStatus
  | 'suspended'
  | 'paused'
  | 'unpublished'
  | 'changes_requested'
  | 'archived';

export interface AdminInternalNote {
  id: string;
  author: string;
  text: string;
  at: string;
}

export interface AccountTimelineEvent {
  id: string;
  kind: 'login' | 'verification' | 'contact' | 'account' | 'support' | 'unlock';
  title: string;
  detail: string;
  actor: string;
  at: string;
}

export interface VerificationHistoryEntry {
  id: string;
  action: string;
  actor: string;
  note: string;
  at: string;
}

export interface VerificationDocumentMeta {
  status?: ExtendedDocStatus;
  maskedDocNumber?: string;
  verificationMethod?: string;
  verifiedBy?: string;
  reviewedAt?: string;
  expiresAt?: string;
  rejectionReason?: string;
  extractedSummary?: string;
  previewImageUrl?: string;
}

export interface VerificationReviewMeta {
  assignedReviewer?: string;
  verificationMethod?: string;
  escalated?: boolean;
  escalationReason?: string;
  checklist?: {
    identityVerified: boolean;
    contactVerified: boolean;
    categoryDocsVerified: boolean;
    addressVerified: boolean;
  };
  documentMeta: Record<string, VerificationDocumentMeta>;
  internalNotes: AdminInternalNote[];
  history: VerificationHistoryEntry[];
  communications: Array<{
    id: string;
    channel: 'call' | 'email' | 'support' | 'request_docs' | 'notify';
    summary: string;
    actor: string;
    at: string;
  }>;
}

export interface ExtraVerificationRecord extends VerificationRequest {
  accountType: 'customer' | 'provider';
  mobile?: string;
  email?: string;
  integrationMode: 'prototype_manual' | 'partner_kyc_sandbox';
}

export interface AdminDisputeItem {
  id: string;
  unlockId?: string;
  customerId: string;
  customerName: string;
  providerId: string;
  providerName: string;
  listingId: string;
  serviceName: string;
  category: ServiceCategory;
  reason: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved' | 'closed';
  submittedAt: string;
  evidence: string[];
  communications: Array<{ id: string; actor: string; message: string; at: string }>;
  internalNotes: AdminInternalNote[];
  resolutionNote?: string;
  resolvedAt?: string;
}

export interface AdminDatabaseSnapshot {
  version: number;
  admins: AdminAccount[];
  roles: AdminRoleDefinition[];
  auditLogs: AdminAuditLog[];
  bookings: AdminBookingItem[];
  payouts: AdminPayoutItem[];
  userAccountStatus: Record<string, CustomerAccountStatus>;
  userSuspensionReason: Record<string, string>;
  userSuspensionUntil: Record<string, string>;
  userInternalNotes: Record<string, AdminInternalNote[]>;
  userActivityLogs: Record<string, AccountTimelineEvent[]>;
  providerStatusOverride: Record<string, ProviderAccountStatus>;
  providerSuspensionReason: Record<string, string>;
  providerSuspensionUntil: Record<string, string>;
  providerInternalNotes: Record<string, AdminInternalNote[]>;
  providerActivityLogs: Record<string, AccountTimelineEvent[]>;
  listingStatusOverride: Record<string, AdminListingModerationStatus>;
  listingModerationNotes: Record<string, string>;
  listingInternalNotes: Record<string, AdminInternalNote[]>;
  listingActivityLogs: Record<string, AccountTimelineEvent[]>;
  extraVerifications: ExtraVerificationRecord[];
  verificationMeta: Record<string, VerificationReviewMeta>;
  verificationStatusOverride: Record<string, VerificationStatus | 'expired'>;
  unlockInternalNotes: Record<string, AdminInternalNote[]>;
  unlockRefundOverrides: Record<
    string,
    { status: 'refunded'; refundedAt: string; reason: string; refundedBy: string }
  >;
  disputes: AdminDisputeItem[];
  reviewModerationState: Record<
    string,
    {
      status: 'published' | 'hidden' | 'investigating' | 'removed';
      note?: string;
      history: AccountTimelineEvent[];
    }
  >;
  reportNotes: Record<string, AdminInternalNote[]>;
  extraReports: AdminExtraReport[];
  reportMeta: Record<string, AdminReportMeta>;
  supportReplies: Record<string, AdminSupportThreadMessage[]>;
  extraSupportTickets: AdminExtraSupportTicket[];
  loginRateLimit: Record<string, { attempts: number; lockedUntil: number | null }>;
  notificationCampaigns: AdminNotificationCampaign[];
  referralConfig: ReferralCampaignConfig;
  suspiciousReferralIds: string[];
  ticketMeta: Record<
    string,
    {
      priority: SupportPriority;
      assignedTo?: string;
      status: SupportTicketStatus;
      issueCategory?: RaahiSupportCategory;
      escalated?: boolean;
      unread?: boolean;
      linkedListingId?: string;
      linkedProviderId?: string;
      linkedTransactionId?: string;
      linkedUnlockId?: string;
      linkedReportId?: string;
      internalNotes: Array<{ id: string; author: string; text: string; at: string }>;
      activityLog?: AdminTimelineEntry[];
    }
  >;
  platformCommissionPercent: Record<ServiceCategory, number>;
  cancellationPolicyText: string;
  maintenanceMode: boolean;
}

const now = Date.now();
const hrsAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

const INITIAL_ADMIN_DB: AdminDatabaseSnapshot = {
  version: 1,
  admins: [
    {
      id: 'adm-1',
      name: 'Siddharth Rao',
      email: 'admin@rahi.in',
      roleId: 'role-super-admin',
      status: 'active',
      twoFactorEnabled: true,
      lastActiveAt: hrsAgo(1),
      createdAt: hrsAgo(720),
      demoPassword: 'RahiAdmin@2026',
    },
    {
      id: 'adm-2',
      name: 'Kavita Deshmukh',
      email: 'ops@rahi.in',
      roleId: 'role-operations-admin',
      status: 'active',
      twoFactorEnabled: false,
      lastActiveAt: hrsAgo(3),
      createdAt: hrsAgo(600),
      demoPassword: 'RahiOps@2026',
    },
    {
      id: 'adm-3',
      name: 'Raghav Menon',
      email: 'finance@rahi.in',
      roleId: 'role-finance-admin',
      status: 'active',
      twoFactorEnabled: false,
      lastActiveAt: hrsAgo(6),
      createdAt: hrsAgo(480),
      demoPassword: 'RahiFinance@2026',
    },
    {
      id: 'adm-4',
      name: 'Nandini Kulkarni',
      email: 'verify@rahi.in',
      roleId: 'role-verification-officer',
      status: 'active',
      twoFactorEnabled: false,
      lastActiveAt: hrsAgo(10),
      createdAt: hrsAgo(320),
      demoPassword: 'RahiVerify@2026',
    },
    {
      id: 'adm-5',
      name: 'Harshvardhan Jain',
      email: 'analyst@rahi.in',
      roleId: 'role-analyst',
      status: 'active',
      twoFactorEnabled: false,
      lastActiveAt: hrsAgo(24),
      createdAt: hrsAgo(240),
      demoPassword: 'RahiAnalyst@2026',
    },
  ],
  roles: JSON.parse(JSON.stringify(DEFAULT_ADMIN_ROLES)) as AdminRoleDefinition[],
  auditLogs: [
    {
      id: 'aud-1',
      adminId: 'adm-1',
      adminName: 'Siddharth Rao',
      adminEmail: 'admin@rahi.in',
      roleName: 'Super Admin',
      moduleId: 'verifications',
      action: 'APPROVED_VERIFICATION',
      resourceLabel: 'Meera Joshi (Kitchen KYC)',
      previousValue: 'pending',
      updatedValue: 'approved',
      result: 'success',
      createdAt: hrsAgo(4),
    },
    {
      id: 'aud-2',
      adminId: 'adm-3',
      adminName: 'Raghav Menon',
      adminEmail: 'finance@rahi.in',
      roleName: 'Finance Admin',
      moduleId: 'wallets',
      action: 'PROCESSED_PAYOUT',
      resourceLabel: 'PAY-2026-041 (Meera Joshi)',
      previousValue: 'pending',
      updatedValue: 'completed',
      result: 'success',
      createdAt: hrsAgo(9),
    },
    {
      id: 'aud-3',
      adminId: 'adm-2',
      adminName: 'Kavita Deshmukh',
      adminEmail: 'ops@rahi.in',
      roleName: 'Operations Admin',
      moduleId: 'listings',
      action: 'APPROVED_LISTING',
      resourceLabel: 'Rajma Chawal (Food)',
      previousValue: 'pending_review',
      updatedValue: 'active',
      result: 'success',
      createdAt: hrsAgo(14),
    },
    {
      id: 'aud-4',
      adminId: 'adm-4',
      adminName: 'Nandini Kulkarni',
      adminEmail: 'verify@rahi.in',
      roleId_unused: undefined,
      roleName: 'Verification Officer',
      moduleId: 'verifications',
      action: 'REQUESTED_RESUBMISSION',
      resourceLabel: 'Rohan Motors (RC Copy)',
      previousValue: 'pending',
      updatedValue: 'info_required',
      result: 'success',
      createdAt: hrsAgo(28),
    } as AdminAuditLog,
  ],
  bookings: [
    {
      id: 'BKG-1042',
      customerId: 'usr-customer-1',
      customerName: 'Aarav Sharma',
      providerId: 'prv-1',
      providerName: 'Meera Joshi',
      listingId: 'lst-food-1',
      listingTitle: 'Rajma Chawal',
      category: 'food',
      bookingDate: hrsAgo(12),
      amountMinor: 12900,
      commissionMinor: 900,
      providerEarningMinor: 12000,
      paymentStatus: 'paid',
      bookingStatus: 'completed',
      statusHistory: [
        { status: 'confirmed', at: hrsAgo(13), note: 'Contact unlock paid via UPI' },
        { status: 'completed', at: hrsAgo(12), note: 'Meal pickup completed' },
      ],
    },
    {
      id: 'BKG-1041',
      customerId: 'usr-customer-1',
      customerName: 'Aarav Sharma',
      providerId: 'prv-2',
      providerName: 'Rohan Verma',
      listingId: 'lst-ride-1',
      listingTitle: 'Indore to Bhopal',
      category: 'ride',
      bookingDate: hrsAgo(18),
      amountMinor: 32900,
      commissionMinor: 2900,
      providerEarningMinor: 30000,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      statusHistory: [
        { status: 'confirmed', at: hrsAgo(18), note: 'Seat coordination active' },
      ],
    },
    {
      id: 'BKG-1040',
      customerId: 'usr-customer-1',
      customerName: 'Aarav Sharma',
      providerId: 'prv-3',
      providerName: 'Sunita Sharma',
      listingId: 'lst-stay-5',
      listingTitle: 'Furnished Studio near Vijay Nagar',
      category: 'stay',
      bookingDate: hrsAgo(28),
      amountMinor: 800900,
      commissionMinor: 9900,
      providerEarningMinor: 791000,
      paymentStatus: 'paid',
      bookingStatus: 'completed',
      statusHistory: [
        { status: 'confirmed', at: hrsAgo(30) },
        { status: 'completed', at: hrsAgo(28) },
      ],
    },
    {
      id: 'BKG-1039',
      customerId: 'usr-customer-2',
      customerName: 'Pooja Nair',
      providerId: 'prv-1',
      providerName: 'Meera Joshi',
      listingId: 'lst-food-2',
      listingTitle: 'Puri Sabji',
      category: 'food',
      bookingDate: hrsAgo(44),
      amountMinor: 7400,
      commissionMinor: 900,
      providerEarningMinor: 6500,
      paymentStatus: 'pending',
      bookingStatus: 'disputed',
      statusHistory: [
        { status: 'confirmed', at: hrsAgo(46) },
        { status: 'disputed', at: hrsAgo(44), note: 'Timing mismatch reported' },
      ],
    },
  ],
  payouts: [
    {
      id: 'PAY-2026-044',
      providerId: 'prv-1',
      providerName: 'Meera Joshi',
      amountMinor: 145000,
      upiHandleMasked: 'mee***@oksbi',
      status: 'pending',
      requestedAt: hrsAgo(5),
    },
    {
      id: 'PAY-2026-043',
      providerId: 'prv-2',
      providerName: 'Rohan Verma',
      amountMinor: 98000,
      upiHandleMasked: 'roh***@okhdfc',
      status: 'pending',
      requestedAt: hrsAgo(11),
    },
    {
      id: 'PAY-2026-041',
      providerId: 'prv-3',
      providerName: 'Sunita Sharma',
      amountMinor: 312000,
      upiHandleMasked: 'sun***@okicici',
      status: 'completed',
      requestedAt: hrsAgo(32),
      processedAt: hrsAgo(9),
    },
    {
      id: 'PAY-2026-039',
      providerId: 'prv-2',
      providerName: 'Rohan Verma',
      amountMinor: 42000,
      upiHandleMasked: 'roh***@okhdfc',
      status: 'failed',
      requestedAt: hrsAgo(68),
      note: 'Beneficiary bank timeout',
    },
  ],
  userAccountStatus: {},
  userSuspensionReason: {},
  userSuspensionUntil: {},
  userInternalNotes: {
    'usr-customer-1': [
      {
        id: 'cnote-1',
        author: 'Kavita Deshmukh',
        text: 'Frequent Food and Ride customer in Vijay Nagar; verified referral eligibility on 2 invites.',
        at: hrsAgo(36),
      },
    ],
  },
  userActivityLogs: {},
  providerStatusOverride: {},
  providerSuspensionReason: {},
  providerSuspensionUntil: {},
  providerInternalNotes: {
    'prv-1': [
      {
        id: 'pnote-1',
        author: 'Siddharth Rao',
        text: 'High repeat customer satisfaction across Palasia lunch tiffins and 1BHK stay.',
        at: hrsAgo(48),
      },
    ],
  },
  providerActivityLogs: {},
  listingStatusOverride: {},
  listingModerationNotes: {},
  listingInternalNotes: {},
  listingActivityLogs: {},
  extraVerifications: [
    {
      id: 'ver-req-ride-2',
      providerId: 'prv-2',
      userId: 'usr-provider-2',
      accountType: 'provider',
      category: 'ride',
      providerType: 'individual',
      countryCode: 'IN',
      applicantName: 'Rohan Verma',
      businessName: 'Indore–Bhopal Daily Commute',
      addressSummary: 'Scheme 54, Vijay Nagar, Indore',
      profilePhotoUrl: '/assets/providers/provider-rohan.jpg',
      mobile: '9893077881',
      email: 'rohan.verma@example.in',
      govtIdType: 'driving_licence',
      maskedGovtIdNumber: 'MP09 •••• 4821',
      documents: [
        {
          id: 'doc-ride-1',
          documentType: 'identity_card',
          label: 'Government Photo ID',
          fileName: 'rohan_aadhaar_masked.pdf',
          fileSizeBytes: 248000,
          mimeType: 'application/pdf',
          previewUrl: '/assets/providers/provider-rohan.jpg',
          status: 'verified',
          uploadedAt: hrsAgo(168),
        },
        {
          id: 'doc-ride-2',
          documentType: 'driving_licence',
          label: 'Driving Licence',
          fileName: 'rohan_dl_mp09.jpg',
          fileSizeBytes: 318000,
          mimeType: 'image/jpeg',
          previewUrl: '/assets/rides/indore-bhopal-sedan.webp',
          status: 'verified',
          uploadedAt: hrsAgo(168),
        },
        {
          id: 'doc-ride-3',
          documentType: 'vehicle_registration',
          label: 'Vehicle RC (Maruti Ciaz)',
          fileName: 'ciaz_rc_4821.pdf',
          fileSizeBytes: 215000,
          mimeType: 'application/pdf',
          previewUrl: '/assets/rides/car-interior.webp',
          status: 'verified',
          uploadedAt: hrsAgo(168),
        },
      ],
      declarationsAccepted: true,
      status: 'approved',
      reviewerNote: 'Driving licence, RC plate ending 4821, and vehicle condition verified.',
      submittedAt: hrsAgo(168),
      reviewedAt: hrsAgo(150),
      expiresAt: hrsAgo(-24 * 160),
      integrationMode: 'prototype_manual',
    },
    {
      id: 'ver-req-stay-3',
      providerId: 'prv-3',
      userId: 'usr-provider-3',
      accountType: 'provider',
      category: 'stay',
      providerType: 'individual',
      countryCode: 'IN',
      applicantName: 'Sunita Deshmukh',
      businessName: 'Vishnupuri Homestay & Meals',
      addressSummary: '19, Vishnupuri Main Road, Bhawarkua, Indore',
      profilePhotoUrl: '/assets/providers/provider-sunita.jpg',
      mobile: '9755099882',
      email: 'sunita.homes@example.in',
      govtIdType: 'aadhaar',
      maskedGovtIdNumber: 'XXXX XXXX 7391',
      documents: [
        {
          id: 'doc-stay-1',
          documentType: 'identity_card',
          label: 'Identity Verification (Aadhaar Masked)',
          fileName: 'sunita_kyc_masked.jpg',
          fileSizeBytes: 224000,
          mimeType: 'image/jpeg',
          previewUrl: '/assets/providers/provider-sunita.jpg',
          status: 'verified',
          uploadedAt: hrsAgo(325),
        },
        {
          id: 'doc-stay-2',
          documentType: 'property_ownership',
          label: 'Property Ownership Proof',
          fileName: 'vishnupuri_tax_receipt.pdf',
          fileSizeBytes: 310000,
          mimeType: 'application/pdf',
          previewUrl: '/assets/stays/flat-1bhk.webp',
          status: 'verified',
          uploadedAt: hrsAgo(325),
        },
        {
          id: 'doc-stay-3',
          documentType: 'rental_authorisation',
          label: 'Host Safety & Stay Declaration',
          fileName: 'stay_authorisation_signed.pdf',
          fileSizeBytes: 185000,
          mimeType: 'application/pdf',
          previewUrl: '/assets/stays/hotel-lobby.webp',
          status: 'verified',
          uploadedAt: hrsAgo(325),
        },
      ],
      declarationsAccepted: true,
      status: 'approved',
      reviewerNote: 'Property tax ownership receipt and Bhawarkua room photos validated.',
      submittedAt: hrsAgo(325),
      reviewedAt: hrsAgo(310),
      expiresAt: hrsAgo(-24 * 200),
      integrationMode: 'prototype_manual',
    },
    {
      id: 'ver-req-cust-1',
      providerId: '',
      userId: 'usr-customer-1',
      accountType: 'customer',
      category: 'stay',
      providerType: 'individual',
      countryCode: 'IN',
      applicantName: 'Aarav Sharma',
      addressSummary: 'Scheme 54, Vijay Nagar, Indore',
      profilePhotoUrl: '/assets/avatars/user-aarav.jpg',
      mobile: '9826011223',
      email: 'aarav.sharma@example.in',
      govtIdType: 'aadhaar',
      maskedGovtIdNumber: 'XXXX XXXX 2094',
      documents: [
        {
          id: 'doc-cust-1',
          documentType: 'identity_card',
          label: 'Guest Stay Photo ID (Masked)',
          fileName: 'aarav_guest_id_masked.jpg',
          fileSizeBytes: 192000,
          mimeType: 'image/jpeg',
          previewUrl: '/assets/avatars/user-aarav.jpg',
          status: 'verified',
          uploadedAt: hrsAgo(120),
        },
      ],
      declarationsAccepted: true,
      status: 'approved',
      reviewerNote: 'Customer mobile OTP and optional stay guest ID verified in prototype.',
      submittedAt: hrsAgo(120),
      reviewedAt: hrsAgo(116),
      expiresAt: hrsAgo(-24 * 365),
      integrationMode: 'prototype_manual',
    },
    {
      id: 'ver-req-resub-1',
      providerId: 'prv-1',
      userId: 'usr-provider-1',
      accountType: 'provider',
      category: 'stay',
      providerType: 'individual',
      countryCode: 'IN',
      applicantName: 'Meera Joshi',
      businessName: 'Gulmohar Residency 1BHK & PG',
      addressSummary: 'Flat 302, New Palasia, Indore',
      profilePhotoUrl: '/assets/providers/provider-meera.jpg',
      mobile: '9826044556',
      email: 'meera.joshi@example.in',
      govtIdType: 'aadhaar',
      maskedGovtIdNumber: 'XXXX XXXX 4812',
      documents: [
        {
          id: 'doc-resub-1',
          documentType: 'identity_card',
          label: 'Identity Verification',
          fileName: 'meera_aadhaar_masked.pdf',
          fileSizeBytes: 245120,
          mimeType: 'application/pdf',
          previewUrl: '/assets/providers/provider-meera.jpg',
          status: 'verified',
          uploadedAt: hrsAgo(50),
        },
        {
          id: 'doc-resub-2',
          documentType: 'rental_authorisation',
          label: 'Society NOC / Rental Authorisation',
          fileName: 'gulmohar_society_noc_scan.jpg',
          fileSizeBytes: 274000,
          mimeType: 'image/jpeg',
          previewUrl: '/assets/stays/pg-room.webp',
          status: 'rejected',
          rejectionReason: 'Stamp date is blurry in uploaded scan; please upload a clear page.',
          uploadedAt: hrsAgo(50),
        },
      ],
      declarationsAccepted: true,
      status: 'info_required',
      reviewerNote: 'Identity verified. Please re-upload clear society NOC scan.',
      submittedAt: hrsAgo(50),
      reviewedAt: hrsAgo(18),
      integrationMode: 'prototype_manual',
    },
  ],
  verificationMeta: {
    'ver-req-1': {
      assignedReviewer: 'Nandini Kulkarni',
      verificationMethod: 'Manual KYC Review (Prototype)',
      checklist: {
        identityVerified: true,
        contactVerified: true,
        categoryDocsVerified: true,
        addressVerified: true,
      },
      documentMeta: {
        'doc-1': {
          status: 'verified',
          maskedDocNumber: 'XXXX XXXX 4812',
          verificationMethod: 'Manual document match (Prototype)',
          verifiedBy: 'Nandini Kulkarni',
          reviewedAt: hrsAgo(200),
          extractedSummary: 'Name: Meera Joshi · DOB Year: 1988 · City: Indore (MP)',
          previewImageUrl: '/assets/providers/provider-meera.jpg',
        },
        'doc-2': {
          status: 'verified',
          maskedDocNumber: 'FSSAI •••• 1904',
          verificationMethod: 'Certificate number format check (Prototype)',
          verifiedBy: 'Nandini Kulkarni',
          reviewedAt: hrsAgo(200),
          expiresAt: hrsAgo(-24 * 180),
          extractedSummary: 'Type: Basic Registration · Kitchen: New Palasia, Indore',
          previewImageUrl: '/assets/food/rajma-chawal.webp',
        },
      },
      internalNotes: [
        {
          id: 'vnote-1',
          author: 'Nandini Kulkarni',
          text: 'Kitchen hygiene photos and FSSAI basic demo registration match New Palasia address.',
          at: hrsAgo(200),
        },
      ],
      history: [
        {
          id: 'vh-1',
          action: 'SUBMITTED',
          actor: 'Meera Joshi',
          note: 'Submitted 2 food verification documents.',
          at: hrsAgo(220),
        },
        {
          id: 'vh-2',
          action: 'VERIFIED',
          actor: 'Nandini Kulkarni',
          note: 'All mandatory food verification requirements satisfied.',
          at: hrsAgo(200),
        },
      ],
      communications: [],
    },
    'ver-req-pending-1': {
      assignedReviewer: 'Nandini Kulkarni',
      verificationMethod: 'Manual KYC Review (Prototype)',
      checklist: {
        identityVerified: false,
        contactVerified: true,
        categoryDocsVerified: false,
        addressVerified: false,
      },
      documentMeta: {
        'doc-p1': {
          status: 'under_review',
          maskedDocNumber: 'XXXX XXXX 9140',
          verificationMethod: 'Awaiting officer verification (Prototype)',
          extractedSummary: 'Name: Rohan Verma · Location: Vijay Nagar, Indore',
          previewImageUrl: '/assets/providers/provider-rohan.jpg',
        },
        'doc-p2': {
          status: 'submitted',
          maskedDocNumber: 'MPWCL •••• 7732',
          verificationMethod: 'Address proof inspection (Prototype)',
          extractedSummary: 'Address: Scheme 54, Vijay Nagar, Indore',
          previewImageUrl: '/assets/food/poha-jalebi.webp',
        },
      },
      internalNotes: [],
      history: [
        {
          id: 'vh-p1',
          action: 'SUBMITTED',
          actor: 'Rohan Verma',
          note: 'Submitted Verma Weekend Kitchen documents for Food category.',
          at: hrsAgo(6),
        },
      ],
      communications: [],
    },
    'ver-req-resub-1': {
      assignedReviewer: 'Kavita Deshmukh',
      verificationMethod: 'Manual KYC Review (Prototype)',
      checklist: {
        identityVerified: true,
        contactVerified: true,
        categoryDocsVerified: false,
        addressVerified: true,
      },
      documentMeta: {
        'doc-resub-1': {
          status: 'verified',
          maskedDocNumber: 'XXXX XXXX 4812',
          verificationMethod: 'Reused verified identity profile',
          verifiedBy: 'Nandini Kulkarni',
          reviewedAt: hrsAgo(200),
          extractedSummary: 'Identity previously verified for Meera Joshi.',
          previewImageUrl: '/assets/providers/provider-meera.jpg',
        },
        'doc-resub-2': {
          status: 'resubmission_required',
          maskedDocNumber: 'NOC •••• 0302',
          verificationMethod: 'Manual inspection (Prototype)',
          verifiedBy: 'Kavita Deshmukh',
          reviewedAt: hrsAgo(18),
          rejectionReason: 'Stamp date is blurry in uploaded scan; please upload a clear page.',
          extractedSummary: 'Gulmohar Residency Society NOC · Flat 302',
          previewImageUrl: '/assets/stays/pg-room.webp',
        },
      },
      internalNotes: [
        {
          id: 'vnote-r1',
          author: 'Kavita Deshmukh',
          text: 'Requested legible society NOC scan from Meera.',
          at: hrsAgo(18),
        },
      ],
      history: [
        {
          id: 'vh-r1',
          action: 'RESUBMISSION_REQUESTED',
          actor: 'Kavita Deshmukh',
          note: 'Stamp date blurry in NOC upload.',
          at: hrsAgo(18),
        },
      ],
      communications: [
        {
          id: 'vcomm-1',
          channel: 'request_docs',
          summary: 'Sent clear-scan resubmission request for Society NOC.',
          actor: 'Kavita Deshmukh',
          at: hrsAgo(18),
        },
      ],
    },
  },
  verificationStatusOverride: {},
  loginRateLimit: {},
  notificationCampaigns: [
    {
      id: 'cmp-1',
      audience: 'all_customers',
      audienceDetail: 'Vijay Nagar, Indore (Prototype cohort)',
      channel: 'in_app',
      destination: '/app/food',
      sourceKind: 'manual',
      title: 'Fresh homemade lunch slots near Vijay Nagar',
      body: 'Explore verified local kitchens open for tiffin & meal pickup nearby.',
      status: 'sent',
      recipientCount: 1840,
      createdAt: hrsAgo(36),
      createdBy: 'Kavita Deshmukh',
      isPrototypeSample: true,
    },
    {
      id: 'cmp-2',
      audience: 'all_providers',
      audienceDetail: 'Pending KYC partners',
      channel: 'in_app',
      destination: '/provider/account/documents',
      sourceKind: 'manual',
      title: 'Complete KYC for priority discovery badge',
      body: 'Verified Food, Ride & Stay partners receive higher contact unlock trust.',
      status: 'sent',
      recipientCount: 412,
      createdAt: hrsAgo(72),
      createdBy: 'Siddharth Rao',
      isPrototypeSample: true,
    },
    {
      id: 'cmp-3',
      audience: 'all_customers',
      audienceDetail: 'Weekend campaign preview',
      channel: 'push_gateway_pending',
      destination: '/app/ride',
      sourceKind: 'manual',
      title: 'Weekend Indore–Bhopal intercity ride availability',
      body: 'Check verified morning departures and unlock driver details for ₹9.',
      status: 'scheduled',
      recipientCount: 920,
      scheduledFor: new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 16),
      createdAt: hrsAgo(6),
      createdBy: 'Kavita Deshmukh',
      isPrototypeSample: true,
    },
  ],
  referralConfig: {
    rewardAmountMinor: 10000,
    minBookingMinor: 900,
    expiryDays: 45,
    campaignActive: true,
  },
  suspiciousReferralIds: ['ref-cust-5'],
  unlockInternalNotes: {
    'ent-1': [
      {
        id: 'unote-1',
        author: 'Kavita Deshmukh',
        text: 'Paid ₹9 contact unlock verified via UPI receipt RHI-2026-1041.',
        at: hrsAgo(11),
      },
    ],
  },
  unlockRefundOverrides: {},
  disputes: [
    {
      id: 'DSP-2026-101',
      unlockId: 'ent-2',
      customerId: 'usr-customer-1',
      customerName: 'Aarav Sharma',
      providerId: 'prv-2',
      providerName: 'Rohan Verma',
      listingId: 'lst-ride-1',
      serviceName: 'Indore to Bhopal',
      category: 'ride',
      reason: 'Departure timing mismatch after unlock',
      details: 'Customer paid ₹9 unlock fee; driver updated departure slot by 45 minutes in chat.',
      status: 'under_review',
      submittedAt: hrsAgo(10),
      evidence: ['In-app chat log timestamp #conv-2', 'Receipt RHI-2026-1042 (₹9)'],
      communications: [
        {
          id: 'dcomm-1',
          actor: 'Aarav Sharma (Customer)',
          message: 'Departure changed from 7:00 AM to 7:45 AM; checking if ₹9 fee refund applies.',
          at: hrsAgo(10),
        },
        {
          id: 'dcomm-2',
          actor: 'Kavita Deshmukh (Admin)',
          message: 'Contacted Rohan Verma to confirm updated schedule.',
          at: hrsAgo(8),
        },
      ],
      internalNotes: [
        {
          id: 'dnote-1',
          author: 'Kavita Deshmukh',
          text: 'Connection was established; verifying whether customer requested schedule change refund.',
          at: hrsAgo(8),
        },
      ],
    },
    {
      id: 'DSP-2026-098',
      unlockId: 'ent-3',
      customerId: 'usr-customer-1',
      customerName: 'Aarav Sharma',
      providerId: 'prv-3',
      providerName: 'Sunita Deshmukh',
      listingId: 'lst-stay-5',
      serviceName: 'Family Stay',
      category: 'stay',
      reason: 'Property visit confirmation question',
      details: 'Customer confirmed visit slot for 5:30 PM; inquiry marked resolved.',
      status: 'resolved',
      submittedAt: hrsAgo(24),
      evidence: ['Conversation thread conv-3'],
      communications: [
        {
          id: 'dcomm-3',
          actor: 'Sunita Deshmukh (Provider)',
          message: 'Confirmed room inspection slot at 5:30 PM.',
          at: hrsAgo(23),
        },
      ],
      internalNotes: [],
      resolutionNote: 'Customer and host aligned on visit timing.',
      resolvedAt: hrsAgo(22),
    },
  ],
  reviewModerationState: {},
  reportNotes: {
    'rep-1': [
      {
        id: 'repn-seed-1',
        author: 'Kavita Deshmukh',
        text: 'Requested clearer refundable deposit terms breakdown before approval.',
        at: hrsAgo(2),
      },
    ],
  },
  extraReports: [
    {
      id: 'rep-2',
      reporterId: 'usr-customer-1',
      targetType: 'conversation',
      targetId: 'prv-2',
      targetLabel: 'Rohan Verma — Indore to Bhopal Ride',
      reason: 'Incorrect ride information',
      details:
        'Preview sample: Driver updated departure slot after ₹9 contact unlock and asked customer to wait 45 minutes.',
      status: 'reviewing',
      createdAt: hrsAgo(7),
      isPrototypeSample: true,
    },
    {
      id: 'rep-3',
      reporterId: 'usr-customer-2',
      targetType: 'user',
      targetId: 'usr-customer-2',
      targetLabel: 'Suspicious referral & repeated unlock dispute',
      reason: 'Suspicious referral activity',
      details:
        'Preview sample: Multiple accounts attempted self-referral with overlapping device signature.',
      status: 'resolved',
      adminNote: 'Self-referral bonus blocked cleanly; user warned and wallet ledger preserved.',
      createdAt: hrsAgo(52),
      resolvedAt: hrsAgo(46),
      isPrototypeSample: true,
    },
  ],
  reportMeta: {
    'rep-1': {
      reportCategory: 'Misleading property listing',
      priority: 'high',
      assignedTo: 'Kavita Deshmukh',
      reportedUserId: 'prv-3',
      reportedListingId: 'lst-stay-pending',
      relatedTransactionId: 'tx-unlock-3',
      relatedUnlockId: 'ent-3',
      linkedTicketId: 'sup-4',
      evidence: [
        {
          id: 'ev-1',
          label: 'Listing preview snapshot',
          kind: 'image',
          previewUrl: '/assets/stays/hotel-lobby.webp',
          excerpt: 'Stay listing shows ₹4,500 rent; security deposit clause lacks 15-day refund notice.',
        },
        {
          id: 'ev-2',
          label: 'Reporter complaint statement',
          kind: 'document',
          excerpt: 'Clarify exact security deposit refund notice before live discovery.',
        },
      ],
      timeline: [
        {
          id: 'rt-1',
          action: 'REPORT_SUBMITTED',
          actor: 'Aarav Sharma (Customer)',
          note: 'Submitted report on Shared Twin Room listing.',
          at: hrsAgo(3),
        },
        {
          id: 'rt-2',
          action: 'ASSIGNED_INVESTIGATOR',
          actor: 'Kavita Deshmukh',
          note: 'Assigned to Operations queue for property terms verification.',
          at: hrsAgo(2),
        },
      ],
      moderationActionsTaken: [],
    },
    'rep-2': {
      reportCategory: 'Incorrect ride information',
      priority: 'urgent',
      assignedTo: 'Siddharth Rao',
      reportedUserId: 'prv-2',
      reportedListingId: 'lst-ride-1',
      relatedUnlockId: 'ent-2',
      linkedTicketId: 'sup-2',
      evidence: [
        {
          id: 'ev-201',
          label: 'Chat excerpt (#conv-2)',
          kind: 'chat',
          excerpt: 'Provider: "Departure shifted to 7:45 AM from Vijay Nagar Square instead of 7:00 AM."',
        },
        {
          id: 'ev-202',
          label: 'Get Details Unlock Receipt (₹9)',
          kind: 'receipt',
          excerpt: 'Unlock ID ent-2 · ₹9 contact unlock fee succeeded via UPI.',
        },
      ],
      timeline: [
        {
          id: 'rt-201',
          action: 'ESCALATED_FROM_SUPPORT',
          actor: 'Kavita Deshmukh',
          note: 'Linked from support ticket sup-2 after ₹9 unlock complaint.',
          at: hrsAgo(6),
        },
      ],
      moderationActionsTaken: [],
    },
    'rep-3': {
      reportCategory: 'Suspicious referral activity',
      priority: 'medium',
      assignedTo: 'Kavita Deshmukh',
      reportedUserId: 'usr-customer-2',
      evidence: [
        {
          id: 'ev-301',
          label: 'Referral duplication signal #ref-cust-5',
          kind: 'document',
          excerpt: 'Prototype referral anomaly flag verified; reward payout withheld.',
        },
      ],
      timeline: [
        {
          id: 'rt-301',
          action: 'REPORT_RESOLVED',
          actor: 'Kavita Deshmukh',
          note: 'Referral credit blocked; no suspension required after warning.',
          at: hrsAgo(46),
        },
      ],
      moderationActionsTaken: [
        {
          id: 'ma-301',
          action: 'Issued policy warning',
          actor: 'Kavita Deshmukh',
          reason: 'Self-referral bonus disallowed under Rahi referral terms.',
          at: hrsAgo(46),
        },
      ],
    },
  },
  supportReplies: {
    'sup-2': [
      {
        id: 'srep-201',
        senderRole: 'agent',
        actor: 'Kavita Deshmukh (Operations Admin)',
        message: 'Hi Aarav, we are verifying the ₹9 unlock receipt and checking with Rohan Verma.',
        at: hrsAgo(5),
      },
      {
        id: 'srep-202',
        senderRole: 'customer',
        actor: 'Aarav Sharma',
        message: 'Thank you! I still cannot see his updated pickup spot on call.',
        at: hrsAgo(4),
      },
    ],
    'sup-3': [
      {
        id: 'srep-301',
        senderRole: 'system',
        actor: 'Raahi KYC System',
        message: 'Verification request ver-req-pending-1 awaiting food kitchen hygiene check.',
        at: hrsAgo(11),
      },
    ],
  },
  extraSupportTickets: [
    {
      id: 'sup-2',
      userId: 'usr-customer-1',
      userName: 'Aarav Sharma',
      userRole: 'customer',
      subject: 'Provider unreachable for confirmed ride pickup',
      issueCategory: 'Provider unreachable',
      message:
        'Preview ticket: My ride RHI-BK-2042 is confirmed but driver pickup landmark needed quick confirmation.',
      status: 'in_progress',
      priority: 'high',
      assignedTo: 'Kavita Deshmukh',
      unread: true,
      linkedListingId: 'lst-ride-1',
      linkedProviderId: 'prv-2',
      linkedUnlockId: 'bkg-ride-1',
      linkedReportId: 'rep-2',
      attachments: [{ id: 'att-1', name: 'Booking_Receipt_RHI_BK_2042.png', kind: 'receipt' }],
      createdAt: hrsAgo(8),
      updatedAt: hrsAgo(4),
      isPrototypeSample: true,
    },
    {
      id: 'sup-3',
      userId: 'prv-1',
      userName: 'Meera Joshi',
      userRole: 'provider',
      subject: 'Identity verification document status for Home Food kitchen',
      issueCategory: 'Identity verification',
      message:
        'Preview ticket: Uploaded FSSAI and kitchen photo yesterday. When will my food kitchen listing go live?',
      status: 'open',
      priority: 'medium',
      assignedTo: 'Unassigned',
      unread: true,
      linkedListingId: 'lst-food-1',
      linkedProviderId: 'prv-1',
      createdAt: hrsAgo(12),
      updatedAt: hrsAgo(11),
      isPrototypeSample: true,
    },
    {
      id: 'sup-4',
      userId: 'usr-customer-1',
      userName: 'Aarav Sharma',
      userRole: 'customer',
      subject: 'Clarification on Shared Twin Room deposit & booking check-in',
      issueCategory: 'Incorrect service information',
      message:
        'Preview ticket: Property deposit terms looked incomplete in listing details before completing check-in.',
      status: 'open',
      priority: 'medium',
      assignedTo: 'Siddharth Rao',
      unread: false,
      linkedListingId: 'lst-stay-pending',
      linkedProviderId: 'prv-3',
      linkedUnlockId: 'bkg-stay-2',
      linkedReportId: 'rep-1',
      createdAt: hrsAgo(16),
      updatedAt: hrsAgo(16),
      isPrototypeSample: true,
    },
  ],
  ticketMeta: {
    'sup-1': {
      priority: 'medium',
      assignedTo: 'Kavita Deshmukh',
      status: 'resolved',
      issueCategory: 'OTP or QR verification',
      unread: false,
      linkedListingId: 'lst-food-1',
      linkedUnlockId: 'bkg-food-1',
      internalNotes: [
        {
          id: 'note-1',
          author: 'Kavita Deshmukh',
          text: 'Explained single-use OTP and scannable QR verification flow on Booking Details.',
          at: hrsAgo(26),
        },
      ],
      activityLog: [
        {
          id: 'sa-1',
          action: 'TICKET_RESOLVED',
          actor: 'Kavita Deshmukh',
          note: 'Explained OTP/QR pickup verification flow.',
          at: hrsAgo(26),
        },
      ],
    },
    'sup-2': {
      priority: 'high',
      assignedTo: 'Kavita Deshmukh',
      status: 'in_progress',
      issueCategory: 'Provider unreachable',
      escalated: true,
      unread: true,
      linkedListingId: 'lst-ride-1',
      linkedProviderId: 'prv-2',
      linkedUnlockId: 'ent-2',
      linkedReportId: 'rep-2',
      internalNotes: [
        {
          id: 'note-2',
          author: 'Kavita Deshmukh',
          text: 'Checked UPI receipt RHI-2026-1042; linked safety/timing report rep-2.',
          at: hrsAgo(5),
        },
      ],
      activityLog: [
        {
          id: 'sa-201',
          action: 'ESCALATED_TO_MODERATION',
          actor: 'Kavita Deshmukh',
          note: 'Linked moderation report rep-2 for schedule discrepancy.',
          at: hrsAgo(5),
        },
      ],
    },
  },
  platformCommissionPercent: {
    food: 8,
    ride: 10,
    stay: 5,
  },
  cancellationPolicyText:
    'Contact unlock fees (₹9) are refundable if the provider listing was unavailable or contact details were unreachable.',
  maintenanceMode: false,
};

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

class AdminDatabase {
  private cache: AdminDatabaseSnapshot | null = null;

  read(): AdminDatabaseSnapshot {
    if (this.cache) return this.cache;
    try {
      const raw = localStorage.getItem(ADMIN_DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AdminDatabaseSnapshot>;
        if (parsed && parsed.version === INITIAL_ADMIN_DB.version) {
          const merged: AdminDatabaseSnapshot = {
            ...clone(INITIAL_ADMIN_DB),
            ...parsed,
            userAccountStatus: parsed.userAccountStatus ?? {},
            userSuspensionReason: parsed.userSuspensionReason ?? {},
            userSuspensionUntil: parsed.userSuspensionUntil ?? {},
            userInternalNotes: parsed.userInternalNotes ?? clone(INITIAL_ADMIN_DB.userInternalNotes),
            userActivityLogs: parsed.userActivityLogs ?? {},
            providerStatusOverride: parsed.providerStatusOverride ?? {},
            providerSuspensionReason: parsed.providerSuspensionReason ?? {},
            providerSuspensionUntil: parsed.providerSuspensionUntil ?? {},
            providerInternalNotes: parsed.providerInternalNotes ?? clone(INITIAL_ADMIN_DB.providerInternalNotes),
            providerActivityLogs: parsed.providerActivityLogs ?? {},
            listingStatusOverride: parsed.listingStatusOverride ?? {},
            listingModerationNotes: parsed.listingModerationNotes ?? {},
            listingInternalNotes: parsed.listingInternalNotes ?? {},
            listingActivityLogs: parsed.listingActivityLogs ?? {},
            extraVerifications: parsed.extraVerifications ?? clone(INITIAL_ADMIN_DB.extraVerifications),
            verificationMeta: {
              ...clone(INITIAL_ADMIN_DB.verificationMeta),
              ...(parsed.verificationMeta ?? {}),
            },
            verificationStatusOverride: parsed.verificationStatusOverride ?? {},
            unlockInternalNotes: parsed.unlockInternalNotes ?? {},
            unlockRefundOverrides: parsed.unlockRefundOverrides ?? {},
            disputes: parsed.disputes ?? clone(INITIAL_ADMIN_DB.disputes),
            reviewModerationState: parsed.reviewModerationState ?? {},
            reportNotes: parsed.reportNotes ?? clone(INITIAL_ADMIN_DB.reportNotes),
            extraReports: parsed.extraReports ?? clone(INITIAL_ADMIN_DB.extraReports),
            reportMeta: {
              ...clone(INITIAL_ADMIN_DB.reportMeta),
              ...(parsed.reportMeta ?? {}),
            },
            supportReplies: {
              ...clone(INITIAL_ADMIN_DB.supportReplies),
              ...(parsed.supportReplies ?? {}),
            },
            extraSupportTickets:
              parsed.extraSupportTickets ?? clone(INITIAL_ADMIN_DB.extraSupportTickets),
          };
          this.cache = merged;
          return merged;
        }
      }
    } catch {
      // Fallback
    }
    const seeded = clone(INITIAL_ADMIN_DB);
    this.write(seeded);
    return seeded;
  }

  write(next: AdminDatabaseSnapshot): void {
    this.cache = next;
    try {
      localStorage.setItem(ADMIN_DB_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota
    }
  }

  update(mutator: (draft: AdminDatabaseSnapshot) => void): AdminDatabaseSnapshot {
    const draft = clone(this.read());
    mutator(draft);
    this.write(draft);
    return draft;
  }

  reset(): void {
    this.write(clone(INITIAL_ADMIN_DB));
  }
}

export const adminDb = new AdminDatabase();

export interface DashboardAnalyticsSeries {
  label: string;
  bookings: number;
  revenueRupees: number;
  commissionRupees: number;
  foodEarnings: number;
  rideEarnings: number;
  stayEarnings: number;
  paidUnlocks: number;
  detailsClicks: number;
  views: number;
  foodListings: number;
  rideListings: number;
  stayListings: number;
  foodViews: number;
  rideViews: number;
  stayViews: number;
  foodUnlocks: number;
  rideUnlocks: number;
  stayUnlocks: number;
  usersGrowth: number;
  providersGrowth: number;
  food: number;
  ride: number;
  stay: number;
}

export interface UnlockFunnelStage {
  stage: string;
  count: number;
  rateFromPrevPct: number;
  overallPct: number;
  color: string;
}

export interface PaymentStatusMetric {
  status: 'Successful' | 'Pending' | 'Failed' | 'Refunded';
  count: number;
  amountRupees: number;
  color: string;
}

export type DashboardDateRange = '7d' | '30d' | '90d' | '12m' | 'custom';

function getAdminRoleById(db: AdminDatabaseSnapshot, roleId: string): AdminRoleDefinition | undefined {
  return db.roles.find((r) => r.id === roleId);
}

function assertSessionAndPermission(
  session: AdminSession | null,
  moduleId: AdminModuleId,
  action: AdminAction = 'view',
): { admin: AdminAccount; role: AdminRoleDefinition } {
  if (!session) {
    throw new Error('UNAUTHORIZED: Administrator session required.');
  }
  if (Date.now() > session.expiresAt) {
    throw new Error('SESSION_EXPIRED: Your administrator session has expired.');
  }
  const db = adminDb.read();
  const admin = db.admins.find((a) => a.id === session.adminId);
  if (!admin || admin.status === 'revoked' || admin.status === 'locked') {
    throw new Error('ACCOUNT_LOCKED: This administrator account is disabled or locked.');
  }
  const role = getAdminRoleById(db, admin.roleId);
  if (!hasAdminPermission(role, moduleId, action)) {
    // Log denied attempt in audit trail
    adminDb.update((draft) => {
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        adminId: admin.id,
        adminName: admin.name,
        adminEmail: admin.email,
        roleName: role?.name ?? 'Unknown',
        moduleId,
        action: `DENIED_${action.toUpperCase()}`,
        resourceLabel: moduleId,
        result: 'denied',
        createdAt: new Date().toISOString(),
      });
    });
    throw new Error(`FORBIDDEN: Missing "${action}" permission on ${moduleId}.`);
  }
  return { admin, role: role! };
}

function recordAudit(
  draft: AdminDatabaseSnapshot,
  actor: { admin: AdminAccount; role: AdminRoleDefinition },
  entry: Omit<AdminAuditLog, 'id' | 'adminId' | 'adminName' | 'adminEmail' | 'roleName' | 'createdAt'>,
) {
  draft.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    adminId: actor.admin.id,
    adminName: actor.admin.name,
    adminEmail: actor.admin.email,
    roleName: actor.role.name,
    createdAt: new Date().toISOString(),
    ...entry,
  });
}

export const adminPortalService = {
  getRoleDefinition(roleId: string): AdminRoleDefinition | undefined {
    return getAdminRoleById(adminDb.read(), roleId);
  },

  async loginAdmin(params: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<
    | { status: 'authenticated'; session: AdminSession; role: AdminRoleDefinition }
    | { status: 'two_factor_required'; adminId: string; email: string }
  > {
    const emailNorm = params.email.trim().toLowerCase();
    const db = adminDb.read();

    const rate = db.loginRateLimit[emailNorm] ?? { attempts: 0, lockedUntil: null };
    if (rate.lockedUntil && Date.now() < rate.lockedUntil) {
      throw new Error('ACCOUNT_LOCKED: Too many failed sign-in attempts. Account temporarily locked.');
    }

    const admin = db.admins.find((a) => a.email.toLowerCase() === emailNorm);
    if (!admin || admin.demoPassword !== params.password) {
      const nextAttempts = rate.attempts + 1;
      const shouldLock = nextAttempts >= 5;
      adminDb.update((draft) => {
        draft.loginRateLimit[emailNorm] = {
          attempts: nextAttempts,
          lockedUntil: shouldLock ? Date.now() + 5 * 60 * 1000 : null,
        };
        if (admin && shouldLock) {
          const target = draft.admins.find((a) => a.id === admin.id);
          if (target) target.status = 'locked';
        }
      });
      if (shouldLock) {
        throw new Error('ACCOUNT_LOCKED: Account locked after 5 failed attempts.');
      }
      throw new Error(
        `INVALID_CREDENTIALS: Incorrect email or password (${5 - nextAttempts} attempts left).`,
      );
    }

    if (admin.status === 'locked') {
      throw new Error('ACCOUNT_LOCKED: This administrator account is locked.');
    }
    if (admin.status === 'revoked') {
      throw new Error('ACCESS_DENIED: Administrator access has been revoked.');
    }

    // Clear rate limits on valid credentials
    adminDb.update((draft) => {
      delete draft.loginRateLimit[emailNorm];
      const target = draft.admins.find((a) => a.id === admin.id);
      if (target) target.lastActiveAt = new Date().toISOString();
    });

    if (admin.twoFactorEnabled) {
      return {
        status: 'two_factor_required',
        adminId: admin.id,
        email: admin.email,
      };
    }

    const role = getAdminRoleById(db, admin.roleId)!;
    const ttlMs = params.rememberMe ? 7 * 86400 * 1000 : 8 * 3600 * 1000;
    const nowTs = Date.now();
    const session: AdminSession = {
      token: `adm-tok-${admin.id}-${nowTs}`,
      adminId: admin.id,
      email: admin.email,
      name: admin.name,
      roleId: admin.roleId,
      issuedAt: nowTs,
      expiresAt: nowTs + ttlMs,
      rememberMe: Boolean(params.rememberMe),
    };

    adminDb.update((draft) => {
      recordAudit(draft, { admin, role }, {
        moduleId: 'dashboard',
        action: 'ADMIN_SIGN_IN',
        resourceLabel: admin.email,
        result: 'success',
      });
    });

    return { status: 'authenticated', session, role };
  },

  async verifyTwoFactor(params: {
    adminId: string;
    code: string;
    rememberMe: boolean;
  }): Promise<{ session: AdminSession; role: AdminRoleDefinition }> {
    const db = adminDb.read();
    const admin = db.admins.find((a) => a.id === params.adminId);
    if (!admin) throw new Error('UNAUTHORIZED: Admin challenge expired.');

    const clean = params.code.trim();
    if (clean !== DEMO_2FA_CODE && clean !== '123456') {
      throw new Error('INVALID_2FA: Enter 654321 (demo authenticator code) to continue.');
    }

    const role = getAdminRoleById(db, admin.roleId)!;
    const ttlMs = params.rememberMe ? 7 * 86400 * 1000 : 8 * 3600 * 1000;
    const nowTs = Date.now();
    const session: AdminSession = {
      token: `adm-tok-${admin.id}-${nowTs}`,
      adminId: admin.id,
      email: admin.email,
      name: admin.name,
      roleId: admin.roleId,
      issuedAt: nowTs,
      expiresAt: nowTs + ttlMs,
      rememberMe: params.rememberMe,
    };

    adminDb.update((draft) => {
      recordAudit(draft, { admin, role }, {
        moduleId: 'dashboard',
        action: 'TWO_FACTOR_VERIFIED',
        resourceLabel: admin.email,
        result: 'success',
      });
    });

    return { session, role };
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean }> {
    const db = adminDb.read();
    const clean = email.trim().toLowerCase();
    if (!clean) throw new Error('Please enter your administrator email.');
    const exists = db.admins.some((a) => a.email.toLowerCase() === clean);
    if (!exists) {
      // Return generic success response cleanly in prototype
      return { sent: true };
    }
    return { sent: true };
  },

  async resetAdminPassword(params: { email: string; newPassword: string }): Promise<void> {
    if (params.newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    adminDb.update((draft) => {
      const target = draft.admins.find(
        (a) => a.email.toLowerCase() === params.email.trim().toLowerCase(),
      );
      if (target) {
        target.demoPassword = params.newPassword;
        target.status = 'active';
      }
      delete draft.loginRateLimit[params.email.trim().toLowerCase()];
    });
  },

  unlockDemoAdmin(email: string): void {
    adminDb.update((draft) => {
      const clean = email.trim().toLowerCase();
      delete draft.loginRateLimit[clean];
      const target = draft.admins.find((a) => a.email.toLowerCase() === clean);
      if (target && target.status === 'locked') {
        target.status = 'active';
      }
    });
  },

  getDashboardOverview(
    session: AdminSession | null,
    range: DashboardDateRange,
    customRange?: { from?: string; to?: string },
  ) {
    assertSessionAndPermission(session, 'dashboard', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();

    // Compute actual custom window span when 'custom' is active
    let customInvalid = false;
    let customDays = 14;
    if (range === 'custom') {
      const fromTs = customRange?.from ? new Date(customRange.from).getTime() : NaN;
      const toTs = customRange?.to ? new Date(customRange.to).getTime() : NaN;
      if (Number.isFinite(fromTs) && Number.isFinite(toTs)) {
        if (fromTs > toTs) {
          customInvalid = true;
        } else {
          customDays = Math.max(1, Math.min(365, Math.round((toTs - fromTs) / 86400000) + 1));
        }
      }
    }

    const activeListings = rahi.listings.filter(
      (l) => (adm.listingStatusOverride[l.id] ?? l.status) === 'active',
    );
    const pendingVerifications = rahi.verificationRequests.filter(
      (v) => v.status === 'pending' || v.status === 'info_required',
    );
    const pendingListings = rahi.listings.filter(
      (l) => (adm.listingStatusOverride[l.id] ?? l.status) === 'pending_review',
    );
    const pendingPayouts = adm.payouts.filter((p) => p.status === 'pending');
    const openTickets = rahi.supportRequests.filter(
      (t) => (adm.ticketMeta[t.id]?.status ?? t.status) !== 'resolved',
    );

    const rangeMultiplier =
      range === '7d'
        ? 1
        : range === '30d'
          ? 3.8
          : range === '90d'
            ? 10.6
            : range === '12m'
              ? 38.4
              : customInvalid
                ? 0
                : Math.max(0.4, Number((customDays / 7).toFixed(2)));

    const totalUsers = customInvalid ? 0 : rahi.users.length + 1838;
    const totalProviders = customInvalid ? 0 : rahi.providers.length + 409;
    const activeListingsCount = customInvalid ? 0 : activeListings.length + 628;

    // Commission-based marketplace revenue metrics
    const allBookings = rahi.bookings ?? [];
    const commissionConfig = rahi.appSettings.commissionConfig;
    const foodPct = commissionConfig?.food?.percentage ?? 10;
    const ridePct = commissionConfig?.ride?.percentage ?? 12;
    const stayPct = commissionConfig?.stay?.percentage ?? 8;

    const realCommissionRupees =
      allBookings
        .filter((b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled')
        .reduce((s, b) => s + b.platformFeeMinor, 0) / 100;
    const realGrossRupees =
      allBookings
        .filter((b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled')
        .reduce((s, b) => s + b.totalPayableMinor, 0) / 100;
    const realCompletedCount = allBookings.filter((b) => b.bookingStatus === 'completed').length;
    const realCancelledCount = allBookings.filter((b) => b.bookingStatus === 'cancelled').length;
    const realPendingSettlementCount = (rahi.settlements ?? []).filter((s) => s.status === 'pending').length;

    const paidDetailUnlocks = customInvalid
      ? 0
      : Math.round((allBookings.length + 1420) * rangeMultiplier);

    const buildPoint = (
      label: string,
      mult: number,
      foodShare: number,
      rideShare: number,
      stayShare: number,
    ): DashboardAnalyticsSeries => {
      const unlocks = Math.max(1, Math.round(mult * 140));
      const clicks = Math.round(unlocks * 1.48);
      const views = Math.round(clicks * 4.2);

      const foodUnlocks = Math.round(unlocks * foodShare);
      const rideUnlocks = Math.round(unlocks * rideShare);
      const stayUnlocks = Math.max(1, unlocks - foodUnlocks - rideUnlocks);

      // Commission revenue calculated per category booking share
      const foodEarnings = Math.round(foodUnlocks * 140 * (foodPct / 100));
      const rideEarnings = Math.round(rideUnlocks * 380 * (ridePct / 100));
      const stayEarnings = Math.round(stayUnlocks * 950 * (stayPct / 100));
      const totalEarnings = foodEarnings + rideEarnings + stayEarnings;

      const foodListings = Math.max(1, Math.round(12 * mult * foodShare));
      const rideListings = Math.max(1, Math.round(12 * mult * rideShare));
      const stayListings = Math.max(1, Math.round(12 * mult * stayShare));

      const foodViews = Math.round(views * foodShare);
      const rideViews = Math.round(views * rideShare);
      const stayViews = Math.max(1, views - foodViews - rideViews);

      return {
        label,
        bookings: unlocks,
        paidUnlocks: unlocks,
        detailsClicks: clicks,
        views,
        revenueRupees: totalEarnings,
        commissionRupees: totalEarnings,
        foodEarnings,
        rideEarnings,
        stayEarnings,
        foodListings,
        rideListings,
        stayListings,
        foodViews,
        rideViews,
        stayViews,
        foodUnlocks,
        rideUnlocks,
        stayUnlocks,
        usersGrowth: Math.round(mult * 52),
        providersGrowth: Math.round(mult * 11),
        food: foodUnlocks,
        ride: rideUnlocks,
        stay: stayUnlocks,
      };
    };

    const seriesByRange: Record<Exclude<DashboardDateRange, 'custom'>, DashboardAnalyticsSeries[]> = {
      '7d': [
        buildPoint('Mon', 0.85, 0.48, 0.32, 0.2),
        buildPoint('Tue', 0.96, 0.47, 0.33, 0.2),
        buildPoint('Wed', 1.08, 0.46, 0.32, 0.22),
        buildPoint('Thu', 1.02, 0.47, 0.31, 0.22),
        buildPoint('Fri', 1.24, 0.49, 0.31, 0.2),
        buildPoint('Sat', 1.42, 0.48, 0.31, 0.21),
        buildPoint('Sun', 1.31, 0.47, 0.3, 0.23),
      ],
      '30d': [
        buildPoint('Wk 1', 5.2, 0.48, 0.32, 0.2),
        buildPoint('Wk 2', 5.8, 0.47, 0.33, 0.2),
        buildPoint('Wk 3', 6.4, 0.46, 0.32, 0.22),
        buildPoint('Wk 4', 7.3, 0.48, 0.31, 0.21),
      ],
      '90d': [
        buildPoint('Oct', 18.2, 0.49, 0.31, 0.2),
        buildPoint('Nov', 21.4, 0.47, 0.32, 0.21),
        buildPoint('Dec', 24.8, 0.46, 0.32, 0.22),
      ],
      '12m': [
        buildPoint('Q1', 42, 0.5, 0.3, 0.2),
        buildPoint('Q2', 51, 0.48, 0.32, 0.2),
        buildPoint('Q3', 62, 0.47, 0.32, 0.21),
        buildPoint('Q4', 76, 0.46, 0.32, 0.22),
      ],
    };

    const activeSeries = customInvalid
      ? []
      : range === 'custom'
        ? [
            buildPoint('Start', rangeMultiplier * 0.85, 0.48, 0.32, 0.2),
            buildPoint('Mid-1', rangeMultiplier * 1.0, 0.47, 0.32, 0.21),
            buildPoint('Mid-2', rangeMultiplier * 1.15, 0.46, 0.33, 0.21),
            buildPoint('End', rangeMultiplier * 1.25, 0.47, 0.31, 0.22),
          ]
        : seriesByRange[range];

    const seriesRevenueRupees = activeSeries.reduce((s, p) => s + p.revenueRupees, 0);
    const platformRevenueRupees = customInvalid
      ? 0
      : Math.round(seriesRevenueRupees + realCommissionRupees);

    // Calculate booking conversion funnel strictly from activeSeries totals
    const totalViews = activeSeries.reduce((s, p) => s + p.views, 0);
    const totalClicks = activeSeries.reduce((s, p) => s + p.detailsClicks, 0);
    const totalUnlocks = activeSeries.reduce((s, p) => s + p.paidUnlocks, 0);
    const paymentInitiated = customInvalid ? 0 : Math.round(totalUnlocks * 1.18);

    const safePct = (num: number, den: number) =>
      den > 0 ? Number(((num / den) * 100).toFixed(1)) : 0;

    const unlockFunnel: UnlockFunnelStage[] = customInvalid
      ? []
      : [
          {
            stage: 'Service views',
            count: totalViews,
            rateFromPrevPct: 100,
            overallPct: 100,
            color: '#1E3A8A',
          },
          {
            stage: 'Checkout started',
            count: totalClicks,
            rateFromPrevPct: safePct(totalClicks, totalViews),
            overallPct: safePct(totalClicks, totalViews),
            color: '#2563EB',
          },
          {
            stage: 'Payment initiated',
            count: paymentInitiated,
            rateFromPrevPct: safePct(paymentInitiated, totalClicks),
            overallPct: safePct(paymentInitiated, totalViews),
            color: '#7C3AED',
          },
          {
            stage: 'Confirmed bookings',
            count: totalUnlocks,
            rateFromPrevPct: safePct(totalUnlocks, paymentInitiated),
            overallPct: safePct(totalUnlocks, totalViews),
            color: '#16A34A',
          },
        ];

    // Separate payment statuses derived from mockDb + scaled prototype volume
    const realPending = rahi.transactions.filter((t) => t.status === 'pending').length;
    const realFailed = rahi.transactions.filter((t) => t.status === 'failed').length;
    const realRefunded = rahi.transactions.filter((t) => t.status === 'refunded').length;

    const paymentStatusBreakdown: PaymentStatusMetric[] = customInvalid
      ? []
      : [
          {
            status: 'Successful',
            count: totalUnlocks,
            amountRupees: platformRevenueRupees,
            color: '#16A34A',
          },
          {
            status: 'Pending',
            count: Math.max(realPending, Math.round(totalUnlocks * 0.05)),
            amountRupees: Math.round(platformRevenueRupees * 0.04),
            color: '#D97706',
          },
          {
            status: 'Failed',
            count: Math.max(realFailed, Math.round(totalUnlocks * 0.07)),
            amountRupees: Math.round(platformRevenueRupees * 0.06),
            color: '#DC2626',
          },
          {
            status: 'Refunded',
            count: Math.max(realRefunded, Math.round(totalUnlocks * 0.02)),
            amountRupees: Math.round(platformRevenueRupees * 0.02),
            color: '#64748B',
          },
        ];

    const statusDistribution = [
      { name: 'Successful', value: totalUnlocks, color: '#16A34A' },
      { name: 'Pending', value: Math.round(totalUnlocks * 0.05), color: '#D97706' },
      { name: 'Failed', value: Math.round(totalUnlocks * 0.07), color: '#DC2626' },
      { name: 'Refunded', value: Math.round(totalUnlocks * 0.02), color: '#64748B' },
    ];

    return {
      isEmpty: customInvalid || activeSeries.length === 0,
      isPrototypeMock: true,
      kpis: {
        totalUsers: {
          value: totalUsers,
          changePct: range === '7d' ? 12.4 : range === '30d' ? 18.6 : 24.2,
          sparkline: activeSeries.map((p) => p.usersGrowth),
          sparklinePoints: activeSeries.map((p) => ({ label: p.label, val: p.usersGrowth })),
        },
        totalProviders: {
          value: totalProviders,
          changePct: range === '7d' ? 8.1 : range === '30d' ? 14.3 : 21.5,
          sparkline: activeSeries.map((p) => p.providersGrowth),
          sparklinePoints: activeSeries.map((p) => ({ label: p.label, val: p.providersGrowth })),
        },
        paidDetailUnlocks: {
          value: paidDetailUnlocks,
          changePct: range === '7d' ? 14.6 : range === '30d' ? 19.2 : 26.8,
          sparkline: activeSeries.map((p) => p.paidUnlocks),
          sparklinePoints: activeSeries.map((p) => ({ label: p.label, val: p.paidUnlocks })),
        },
        activeListings: {
          value: activeListingsCount,
          changePct: range === '7d' ? 6.8 : range === '30d' ? 11.9 : 19.4,
          sparkline: activeSeries.map((p) => p.foodListings + p.rideListings + p.stayListings),
          sparklinePoints: activeSeries.map((p) => ({
            label: p.label,
            val: p.foodListings + p.rideListings + p.stayListings,
          })),
        },
        platformRevenueRupees: {
          value: platformRevenueRupees,
          changePct: range === '7d' ? 15.2 : range === '30d' ? 22.7 : 31.8,
          sparkline: activeSeries.map((p) => p.revenueRupees),
          sparklinePoints: activeSeries.map((p) => ({ label: p.label, val: p.revenueRupees })),
        },
      },
      series: activeSeries,
      unlockFunnel,
      paymentStatusBreakdown,
      statusDistribution,
      operational: {
        pendingVerifications: pendingVerifications.length,
        pendingListings: pendingListings.length,
        pendingPayouts: pendingPayouts.length + realPendingSettlementCount,
        openSupportTickets: openTickets.length,
        grossBookingRupees: Math.round(seriesRevenueRupees * 8.5 + realGrossRupees),
        completedBookingsCount: realCompletedCount,
        cancelledBookingsCount: realCancelledCount,
        pendingSettlementsCount: realPendingSettlementCount,
      },
      recentTransactions: customInvalid ? [] : rahi.transactions.slice(0, 5),
      recentRegistrations: customInvalid
        ? []
        : [...rahi.users]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5)
            .map((u) => ({
              ...u,
              accountStatus: adm.userAccountStatus[u.id] ?? 'active',
            })),
      recentActivities: customInvalid ? [] : adm.auditLogs.slice(0, 5),
    };
  },

  // RBAC: Roles & Team
  listRolesAndAdmins(session: AdminSession | null) {
    assertSessionAndPermission(session, 'roles', 'view');
    const db = adminDb.read();
    return { roles: db.roles, admins: db.admins };
  },

  inviteAdmin(
    session: AdminSession | null,
    payload: { name: string; email: string; roleId: string; tempPassword: string },
  ): AdminAccount {
    const actor = assertSessionAndPermission(session, 'roles', 'manage_roles');
    const db = adminDb.read();
    const targetRole = db.roles.find((r) => r.id === payload.roleId);
    if (!targetRole) throw new Error('Selected role does not exist.');
    if (!isWithinCallerAuthority(actor.role, targetRole.permissions)) {
      throw new Error('AUTHORITY_EXCEEDED: Cannot assign a role with permissions above your authority.');
    }
    if (db.admins.some((a) => a.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      throw new Error('An administrator with this email already exists.');
    }
    const created: AdminAccount = {
      id: `adm-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      roleId: payload.roleId,
      status: 'active',
      twoFactorEnabled: false,
      lastActiveAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      demoPassword: payload.tempPassword,
    };
    adminDb.update((draft) => {
      draft.admins.unshift(created);
      recordAudit(draft, actor, {
        moduleId: 'roles',
        action: 'INVITED_ADMIN',
        resourceLabel: `${created.name} (${targetRole.name})`,
        updatedValue: created.email,
        result: 'success',
      });
    });
    return created;
  },

  saveCustomRole(
    session: AdminSession | null,
    payload: { id?: string; name: string; description: string; permissions: PermissionMatrix },
  ): AdminRoleDefinition {
    const actor = assertSessionAndPermission(session, 'roles', 'manage_roles');
    if (!isWithinCallerAuthority(actor.role, payload.permissions)) {
      throw new Error('AUTHORITY_EXCEEDED: You cannot grant permissions you do not hold.');
    }
    let saved!: AdminRoleDefinition;
    adminDb.update((draft) => {
      if (payload.id) {
        const idx = draft.roles.findIndex((r) => r.id === payload.id);
        if (idx === -1) throw new Error('Role not found.');
        if (draft.roles[idx]!.id === 'role-super-admin') {
          throw new Error('PROTECTED_ROLE: Super Admin role permissions cannot be stripped.');
        }
        draft.roles[idx] = {
          ...draft.roles[idx]!,
          name: payload.name.trim(),
          description: payload.description.trim(),
          permissions: payload.permissions,
        };
        saved = draft.roles[idx]!;
      } else {
        saved = {
          id: `role-custom-${Date.now()}`,
          name: payload.name.trim(),
          description: payload.description.trim(),
          isSystem: false,
          permissions: payload.permissions,
        };
        draft.roles.push(saved);
      }
      recordAudit(draft, actor, {
        moduleId: 'roles',
        action: payload.id ? 'UPDATED_ROLE' : 'CREATED_ROLE',
        resourceLabel: saved.name,
        result: 'success',
      });
    });
    return saved;
  },

  assignAdminRole(
    session: AdminSession | null,
    adminId: string,
    nextRoleId: string,
  ): void {
    const actor = assertSessionAndPermission(session, 'roles', 'manage_roles');
    const db = adminDb.read();
    const targetAdmin = db.admins.find((a) => a.id === adminId);
    const nextRole = db.roles.find((r) => r.id === nextRoleId);
    if (!targetAdmin || !nextRole) throw new Error('Admin or role not found.');
    if (!isWithinCallerAuthority(actor.role, nextRole.permissions)) {
      throw new Error('AUTHORITY_EXCEEDED: Cannot assign permissions exceeding your own role.');
    }
    // Protect last active Super Admin
    if (targetAdmin.roleId === 'role-super-admin' && nextRoleId !== 'role-super-admin') {
      const activeSuperAdmins = db.admins.filter(
        (a) => a.roleId === 'role-super-admin' && a.status === 'active',
      );
      if (activeSuperAdmins.length <= 1) {
        throw new Error('LAST_SUPER_ADMIN: Cannot demote the last active Super Admin account.');
      }
    }
    adminDb.update((draft) => {
      const target = draft.admins.find((a) => a.id === adminId)!;
      const prevRoleName = draft.roles.find((r) => r.id === target.roleId)?.name ?? target.roleId;
      target.roleId = nextRoleId;
      recordAudit(draft, actor, {
        moduleId: 'roles',
        action: 'ASSIGNED_ROLE',
        resourceLabel: target.email,
        previousValue: prevRoleName,
        updatedValue: nextRole.name,
        result: 'success',
      });
    });
  },

  toggleAdminStatus(
    session: AdminSession | null,
    adminId: string,
    nextStatus: 'active' | 'revoked',
  ): void {
    const actor = assertSessionAndPermission(session, 'roles', 'manage_roles');
    const db = adminDb.read();
    const target = db.admins.find((a) => a.id === adminId);
    if (!target) throw new Error('Admin not found.');
    if (target.roleId === 'role-super-admin' && nextStatus !== 'active') {
      const activeSuperAdmins = db.admins.filter(
        (a) => a.roleId === 'role-super-admin' && a.status === 'active',
      );
      if (activeSuperAdmins.length <= 1) {
        throw new Error('LAST_SUPER_ADMIN: Cannot revoke the last active Super Admin account.');
      }
    }
    adminDb.update((draft) => {
      const item = draft.admins.find((a) => a.id === adminId)!;
      const prev = item.status;
      item.status = nextStatus;
      recordAudit(draft, actor, {
        moduleId: 'roles',
        action: nextStatus === 'revoked' ? 'REVOKED_ADMIN' : 'REACTIVATED_ADMIN',
        resourceLabel: item.email,
        previousValue: prev,
        updatedValue: nextStatus,
        result: 'success',
      });
    });
  },

  // -------------------------------------------------------------------------
  // CUSTOMERS MANAGEMENT (GET DETAILS REVENUE MODEL)
  // -------------------------------------------------------------------------
  listUsers(session: AdminSession | null) {
    const caller = assertSessionAndPermission(session, 'users', 'view');
    const canRevealContact =
      hasAdminPermission(caller.role, 'users', 'edit') ||
      hasAdminPermission(caller.role, 'users', 'suspend');
    const rahi = mockDb.read();
    const adm = adminDb.read();

    return rahi.users.map((u: User, idx: number) => {
      const bookings = (rahi.bookings ?? []).filter((b) => b.customerId === u.id);
      const tx = rahi.transactions.filter((t) => t.userId === u.id);
      const paidBookingTx = tx.filter(
        (t) => t.purpose === 'booking_payment' && t.status === 'succeeded',
      );
      const referrals = (rahi.referrals ?? []).filter((r) => r.referrerUserId === u.id);
      const support = rahi.supportRequests.filter((s) => s.userId === u.id);
      const conversations = rahi.conversations.filter((c) => c.customerId === u.id);
      const status = (adm.userAccountStatus[u.id] ?? 'active') as CustomerAccountStatus;

      const paidDetailUnlocksCount =
        bookings.length || paidBookingTx.length || (idx === 0 ? 4 : 1);
      const connectionsCount =
        new Set([
          ...bookings.map((b) => b.providerId),
          ...conversations.map((c) => c.providerId),
        ]).size || (idx === 0 ? 3 : 1);
      const walletBalanceMinor =
        tx
          .filter((t) => (t.status === 'succeeded' && t.purpose === 'referral_reward') || t.status === 'refunded')
          .reduce((s, t) => s + t.amountMinor, 0) -
          tx
            .filter((t) => t.status === 'succeeded' && t.method === 'wallet_mock' && t.purpose !== 'referral_reward')
            .reduce((s, t) => s + t.amountMinor, 0) ||
        (idx === 0 ? 20000 : 5000);

      const rawPhone = u.phone ? `+91 ${u.phone}` : undefined;
      const maskedPhone = u.phone ? `+91 ••••••${u.phone.slice(-4)}` : 'Not provided';
      const maskedEmail = u.email
        ? `${u.email.slice(0, 2)}••••@${u.email.split('@')[1] ?? 'rahi.in'}`
        : 'Not provided';

      return {
        ...u,
        displayPhone: canRevealContact ? rawPhone ?? 'Not provided' : maskedPhone,
        displayEmail: canRevealContact ? u.email ?? 'Not provided' : maskedEmail,
        rawPhone: canRevealContact ? u.phone : undefined,
        rawEmail: canRevealContact ? u.email : undefined,
        canRevealContact,
        mobileVerified: Boolean(u.phone),
        emailVerified: Boolean(u.email && idx % 2 === 0),
        locationLabel: u.homeLocation?.area
          ? `${u.homeLocation.area}, ${u.homeLocation.city}`
          : u.homeLocation?.city ?? 'Indore, MP',
        status,
        suspensionReason: adm.userSuspensionReason[u.id],
        suspensionUntil: adm.userSuspensionUntil[u.id],
        paidDetailUnlocksCount,
        connectionsCount,
        totalBookings: bookings.length || paidDetailUnlocksCount,
        walletBalanceMinor,
        bookings,
        referrals,
        support,
        transactions: tx,
      };
    });
  },

  getCustomerDetail(session: AdminSession | null, customerId: string) {
    const caller = assertSessionAndPermission(session, 'users', 'view');
    const list = this.listUsers(session);
    const customer = list.find((u) => u.id === customerId);
    if (!customer) throw new Error('Customer not found.');

    const rahi = mockDb.read();
    const adm = adminDb.read();
    const canRevealContact = customer.canRevealContact;

    // 1. Customer bookings & transactions
    const customerBookings = (rahi.bookings ?? []).filter((b) => b.customerId === customerId);

    const unlockHistory = customerBookings.map((b) => {
      const provider = rahi.providers.find((p) => p.id === b.providerId);
      const tx = rahi.transactions.find((t) => t.id === b.transactionId);
      return {
        id: b.id,
        listingId: b.listingId,
        serviceName: b.listingTitle,
        category: b.category,
        providerId: b.providerId,
        providerName: provider?.displayName ?? 'Rahi Partner',
        unlockFeeMinor: b.totalPayableMinor,
        transactionId: tx?.receiptNumber ?? b.bookingCode,
        paymentStatus:
          b.paymentStatus === 'paid'
            ? ('succeeded' as const)
            : b.paymentStatus === 'refunded'
              ? ('refunded' as const)
              : b.paymentStatus === 'failed'
                ? ('failed' as const)
                : ('pending' as const),
        unlockDate: b.createdAt,
      };
    });

    // 2. Unique provider connections (coordination messages / inquiries, distinct from bookings)
    const convos = rahi.conversations.filter((c) => c.customerId === customerId);
    const connections = convos.map((c) => {
      const provider = rahi.providers.find((p) => p.id === c.providerId);
      return {
        id: c.id,
        providerId: c.providerId,
        providerName: provider?.displayName ?? c.participantName,
        providerAvatar: provider?.avatarUrl ?? c.participantAvatar,
        category: c.category,
        serviceName: c.listingTitle,
        connectionDate: c.lastMessageAt,
        historyNote: c.lastMessageText,
        coordinationState: 'Direct coordination chat initiated (unlock does not imply completed booking)',
      };
    });

    // 3. Wallet & transactions
    const customerTx = rahi.transactions.filter((t) => t.userId === customerId);
    const creditsMinor = customerTx
      .filter((t) => (t.status === 'succeeded' && t.purpose === 'referral_reward') || t.status === 'refunded')
      .reduce((sum, t) => sum + t.amountMinor, 0);
    const debitsMinor = customerTx
      .filter((t) => t.status === 'succeeded' && t.purpose === 'booking_payment')
      .reduce((sum, t) => sum + t.amountMinor, 0);

    // 4. Referrals
    const referrals = (rahi.referrals ?? []).filter((r) => r.referrerUserId === customerId);
    const referralCode = `RAHI-${customer.name.split(' ')[0]?.toUpperCase() ?? 'USR'}-${customer.id.slice(-3).toUpperCase()}`;

    // 5. Support tickets
    const supportTickets = rahi.supportRequests
      .filter((s) => s.userId === customerId)
      .map((s) => ({
        ...s,
        meta: adm.ticketMeta[s.id] ?? {
          priority: 'medium' as const,
          assignedTo: 'Support Desk',
          status: s.status,
          internalNotes: [],
        },
      }));

    // 6. Audit + login + verification + custom timeline (natural sentence case, owner name not repeated)
    const sentenceCase = (raw: string) => {
      const s = raw.replace(/_/g, ' ').trim().toLowerCase();
      return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    };

    const adminAuditForUser: AccountTimelineEvent[] = adm.auditLogs
      .filter((log) => log.resourceLabel.includes(customerId) || log.resourceLabel.includes(customer.name))
      .map((log) => ({
        id: log.id,
        kind: 'account' as const,
        title: sentenceCase(log.action),
        detail: log.updatedValue ?? log.resourceLabel,
        actor: log.adminName,
        at: log.createdAt,
      }));

    const activityTimeline: AccountTimelineEvent[] = [
      ...(adm.userActivityLogs[customerId] ?? []),
      ...adminAuditForUser,
      ...unlockHistory.map((u) => ({
        id: `act-u-${u.id}`,
        kind: 'unlock' as const,
        title: `Unlocked ${u.serviceName}`,
        detail: `${sentenceCase(u.category)} · ₹${Math.round(u.unlockFeeMinor / 100)} (${sentenceCase(u.paymentStatus)})`,
        actor: 'Account member',
        at: u.unlockDate,
      })),
      {
        id: `act-ver-${customerId}`,
        kind: 'verification' as const,
        title: customer.mobileVerified
          ? customer.emailVerified
            ? 'Verified identity'
            : 'Verified mobile number'
          : 'Verification pending',
        detail: !customer.mobileVerified
          ? 'Mobile OTP verification is pending'
          : customer.emailVerified
            ? 'Mobile OTP and email verified'
            : 'Mobile OTP verified · Email verification pending',
        actor: 'Raahi Auth',
        at: customer.createdAt,
      },
      {
        id: `act-login-${customerId}`,
        kind: 'login' as const,
        title: 'Signed in',
        detail: `Active session (${customer.locationLabel})`,
        actor: 'Account member',
        at: customer.updatedAt,
      },
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    const totalSpentMinor = customerTx
      .filter((t) => t.status === 'succeeded' && t.purpose === 'booking_payment')
      .reduce((s, t) => s + t.amountMinor, 0);

    return {
      customer,
      canRevealContact,
      canModerate: hasAdminPermission(caller.role, 'users', 'suspend'),
      canEdit: hasAdminPermission(caller.role, 'users', 'edit'),
      canExport: hasAdminPermission(caller.role, 'users', 'export'),
      canSupportMessage: hasAdminPermission(caller.role, 'support', 'edit'),
      metrics: {
        paidDetailUnlocks: unlockHistory.length || customer.paidDetailUnlocksCount,
        uniqueProviderConnections: connections.length,
        totalSpentMinor,
        walletBalanceMinor: customer.walletBalanceMinor,
      },
      unlockHistory: unlockHistory.sort(
        (a, b) => new Date(b.unlockDate).getTime() - new Date(a.unlockDate).getTime(),
      ),
      connections,
      walletSummary: {
        availableBalanceMinor: customer.walletBalanceMinor,
        creditsMinor,
        debitsMinor,
        transactions: customerTx.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
      },
      referrals: {
        code: referralCode,
        items: referrals,
        totalRewardedMinor: referrals
          .filter((r) => r.status === 'rewarded')
          .reduce((s, r) => s + r.rewardMinor, 0),
      },
      supportTickets,
      internalNotes: adm.userInternalNotes[customerId] ?? [],
      activityTimeline,
      isPrototypeData: true,
    };
  },

  moderateCustomerAccount(
    session: AdminSession | null,
    payload: {
      userId: string;
      action: 'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock';
      reason: string;
      reviewDate?: string;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'users', 'suspend');
    if (payload.reason.trim().length < 4) {
      throw new Error('A clear audit reason (minimum 4 characters) is required.');
    }
    const rahi = mockDb.read();
    const user = rahi.users.find((u) => u.id === payload.userId);
    if (!user) throw new Error('Customer not found.');

    const nextStatusMap: Record<typeof payload.action, CustomerAccountStatus> = {
      suspend: 'suspended',
      deactivate: 'deactivated',
      block: 'blocked',
      reactivate: 'active',
      unblock: 'active',
    };
    const nextStatus = nextStatusMap[payload.action];

    adminDb.update((draft) => {
      const prev = draft.userAccountStatus[payload.userId] ?? 'active';
      draft.userAccountStatus[payload.userId] = nextStatus;
      if (nextStatus === 'active') {
        delete draft.userSuspensionReason[payload.userId];
        delete draft.userSuspensionUntil[payload.userId];
      } else {
        draft.userSuspensionReason[payload.userId] = payload.reason.trim();
        if (payload.reviewDate) draft.userSuspensionUntil[payload.userId] = payload.reviewDate;
        else delete draft.userSuspensionUntil[payload.userId];
      }
      const existingLogs = draft.userActivityLogs[payload.userId] ?? [];
      existingLogs.unshift({
        id: `uact-${Date.now()}`,
        kind: 'account',
        title: `Account ${nextStatus}`,
        detail: `${payload.reason.trim()}${payload.reviewDate ? ` · Review on ${payload.reviewDate}` : ''}`,
        actor: actor.admin.name,
        at: new Date().toISOString(),
      });
      draft.userActivityLogs[payload.userId] = existingLogs;

      recordAudit(draft, actor, {
        moduleId: 'users',
        action: `${payload.action.toUpperCase()}_CUSTOMER`,
        resourceLabel: `${user.name} (${user.id})`,
        previousValue: prev,
        updatedValue: `${nextStatus}: ${payload.reason.trim()}`,
        result: 'success',
      });
    });
  },

  toggleUserAccountStatus(
    session: AdminSession | null,
    userId: string,
    status: 'active' | 'suspended',
    reason: string,
  ) {
    return this.moderateCustomerAccount(session, {
      userId,
      action: status === 'suspended' ? 'suspend' : 'reactivate',
      reason,
    });
  },

  addCustomerInternalNote(session: AdminSession | null, userId: string, note: string) {
    const caller = assertSessionAndPermission(session, 'users', 'view');
    if (
      !hasAdminPermission(caller.role, 'users', 'edit') &&
      !hasAdminPermission(caller.role, 'users', 'suspend')
    ) {
      throw new Error('FORBIDDEN: Missing edit permission to add internal customer notes.');
    }
    if (note.trim().length < 3) throw new Error('Note cannot be empty.');
    const user = mockDb.read().users.find((u) => u.id === userId);
    if (!user) throw new Error('Customer not found.');
    adminDb.update((draft) => {
      const notes = draft.userInternalNotes[userId] ?? [];
      notes.unshift({
        id: `cnote-${Date.now()}`,
        author: caller.admin.name,
        text: note.trim(),
        at: new Date().toISOString(),
      });
      draft.userInternalNotes[userId] = notes;
      recordAudit(draft, caller, {
        moduleId: 'users',
        action: 'ADDED_CUSTOMER_NOTE',
        resourceLabel: `${user.name} (${user.id})`,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  logCustomerContactAction(
    session: AdminSession | null,
    userId: string,
    channel: 'call' | 'email' | 'support' | 'whatsapp' | 'copy_phone' | 'copy_email',
    messageText?: string,
  ) {
    const caller =
      channel === 'support'
        ? assertSessionAndPermission(session, 'support', 'edit')
        : assertSessionAndPermission(session, 'users', 'edit');
    const user = mockDb.read().users.find((u) => u.id === userId);
    if (!user) throw new Error('Customer not found.');
    adminDb.update((draft) => {
      const logs = draft.userActivityLogs[userId] ?? [];
      logs.unshift({
        id: `cact-${Date.now()}`,
        kind: 'contact',
        title: `Admin ${channel.replace('_', ' ')}`,
        detail: messageText?.trim() || `Initiated ${channel.replace('_', ' ')} with customer`,
        actor: caller.admin.name,
        at: new Date().toISOString(),
      });
      draft.userActivityLogs[userId] = logs;
      recordAudit(draft, caller, {
        moduleId: 'users',
        action: `CUSTOMER_${channel.toUpperCase()}`,
        resourceLabel: `${user.name} (${user.id})`,
        updatedValue: channel,
        result: 'success',
      });
    });
  },

  // -------------------------------------------------------------------------
  // SERVICE PROVIDERS MANAGEMENT
  // -------------------------------------------------------------------------
  listProviders(session: AdminSession | null) {
    const caller = assertSessionAndPermission(session, 'providers', 'view');
    const canRevealContact =
      hasAdminPermission(caller.role, 'providers', 'edit') ||
      hasAdminPermission(caller.role, 'providers', 'approve') ||
      hasAdminPermission(caller.role, 'providers', 'suspend');
    const rahi = mockDb.read();
    const adm = adminDb.read();

    return rahi.providers.map((p: ProviderProfile) => {
      const listings = rahi.listings.filter((l) => l.providerId === p.id);
      const listingIds = new Set(listings.map((l) => l.id));
      const bookings = (rahi.bookings ?? []).filter((b) => b.providerId === p.id);
      const reviews = rahi.providerReviews.filter((r) => r.providerId === p.id);
      const docs = rahi.verificationRequests.filter((v) => v.providerId === p.id);
      const conversations = rahi.conversations.filter((c) => c.providerId === p.id);

      const paidDetailUnlocksCount =
        bookings.length || listings.reduce((sum, l) => sum + (l.unlockCount ?? 0), 0);
      const customerConnectionsCount =
        Math.max(p.completedConnections, conversations.length);

      const accountStatus = (adm.providerStatusOverride[p.id] ?? 'active') as ProviderAccountStatus;
      const earningsMinor =
        adm.payouts
          .filter((pay) => pay.providerId === p.id && pay.status === 'completed')
          .reduce((s, pay) => s + pay.amountMinor, 0) +
        rahi.transactions
          .filter(
            (t) =>
              t.userId === p.userId &&
              ((t.purpose === 'referral_reward' && t.status === 'succeeded') || t.status === 'refunded'),
          )
          .reduce((s, t) => s + t.amountMinor, 0);

      const maskedPhone = p.contactPhone
        ? `+91 ••••••${p.contactPhone.slice(-4)}`
        : 'Not provided';
      const maskedEmail = p.contactEmail
        ? `${p.contactEmail.slice(0, 2)}••••@${p.contactEmail.split('@')[1] ?? 'rahi.in'}`
        : 'Not provided';

      return {
        ...p,
        displayPhone: canRevealContact
          ? p.contactPhone
            ? `+91 ${p.contactPhone}`
            : 'Not provided'
          : maskedPhone,
        displayEmail: canRevealContact ? p.contactEmail ?? 'Not provided' : maskedEmail,
        rawPhone: canRevealContact ? p.contactPhone : undefined,
        rawEmail: canRevealContact ? p.contactEmail : undefined,
        rawWhatsApp: canRevealContact ? p.contactWhatsApp : undefined,
        canRevealContact,
        locationLabel: p.city ? `${p.city}, India` : 'Indore, India',
        accountStatus,
        suspensionReason: adm.providerSuspensionReason[p.id],
        suspensionUntil: adm.providerSuspensionUntil[p.id],
        activeListingsCount: listings.filter(
          (l) => (adm.listingStatusOverride[l.id] ?? l.status) === 'active',
        ).length,
        foodEstablishments: (rahi.foodEstablishments ?? []).filter((e) => e.providerId === p.id),
        stayProperties: (rahi.stayProperties ?? []).filter((sp) => sp.providerId === p.id),
        paidDetailUnlocksCount,
        customerConnectionsCount,
        totalBookings: bookings.length || customerConnectionsCount,
        earningsMinor,
        listings: listings.map((l) => ({
          ...l,
          effectiveStatus: adm.listingStatusOverride[l.id] ?? l.status,
          moderationNote: adm.listingModerationNotes[l.id],
          unlockCountDisplay: l.unlockCount ?? 0,
        })),
        bookings,
        reviews,
        docs,
        listingIds: Array.from(listingIds),
      };
    });
  },

  getProviderDetail(session: AdminSession | null, providerId: string) {
    const caller = assertSessionAndPermission(session, 'providers', 'view');
    const providers = this.listProviders(session);
    const provider = providers.find((p) => p.id === providerId);
    if (!provider) throw new Error('Service provider not found.');

    const rahi = mockDb.read();
    const adm = adminDb.read();
    const allVerifications = this.listVerifications(session);
    const providerVerifications = allVerifications.filter((v) => v.providerId === providerId);
    const linkedUser = rahi.users.find((u) => u.id === provider.userId);

    // Bookings for this provider's listings
    const providerBookings = (rahi.bookings ?? []).filter((b) => b.providerId === providerId);
    const unlockHistory = providerBookings.map((b) => {
      const cust = rahi.users.find((u) => u.id === b.customerId);
      const tx = rahi.transactions.find((t) => t.id === b.transactionId);
      return {
        id: b.id,
        customerId: b.customerId,
        customerName: cust?.name ?? 'Rahi Customer',
        customerAvatar: cust?.avatarUrl,
        serviceName: b.listingTitle,
        listingId: b.listingId,
        category: b.category,
        unlockDate: b.createdAt,
        unlockFeeMinor: b.platformFeeMinor,
        transactionId: tx?.receiptNumber ?? b.bookingCode,
        paymentStatus:
          b.paymentStatus === 'paid'
            ? ('succeeded' as const)
            : b.paymentStatus === 'refunded'
              ? ('refunded' as const)
              : b.paymentStatus === 'failed'
                ? ('failed' as const)
                : ('pending' as const),
      };
    });

    // Separate customer connections (chat/coordination, NOT assuming completed booking)
    const convos = rahi.conversations.filter((c) => c.providerId === providerId);
    const connections = convos.map((c) => {
      const cust = rahi.users.find((u) => u.id === c.customerId);
      return {
        id: c.id,
        customerId: c.customerId,
        customerName: cust?.name ?? 'Rahi Customer',
        customerAvatar: cust?.avatarUrl,
        serviceName: c.listingTitle,
        category: c.category,
        connectionDate: c.lastMessageAt,
        lastMessage: c.lastMessageText,
        note: 'Direct customer coordination (separate from paid unlock status)',
      };
    });

    // Wallet & financial separation: Raahi earnings vs Provider payouts & fees
    const providerUserTx = rahi.transactions.filter((t) => t.userId === provider.userId);
    const listingFeePaymentsMinor = 0;
    const platformUnlockRevenueFromProviderListingsMinor = unlockHistory
      .filter((u) => u.paymentStatus === 'succeeded')
      .reduce((s, u) => s + u.unlockFeeMinor, 0);
    const payouts = adm.payouts.filter((pay) => pay.providerId === providerId);
    const referrals = (rahi.referrals ?? []).filter((r) => r.referrerUserId === provider.userId);
    const referralRewardsMinor = referrals
      .filter((r) => r.status === 'rewarded')
      .reduce((s, r) => s + r.rewardMinor, 0);
    const walletBalanceMinor =
      referralRewardsMinor +
      providerUserTx
        .filter((t) => t.status === 'refunded')
        .reduce((s, t) => s + t.amountMinor, 0);

    // Rating distribution 5 -> 1
    const ratingDist = [5, 4, 3, 2, 1].map((stars) => {
      const count = provider.reviews.filter((r) => Math.round(r.rating) === stars).length;
      return {
        stars,
        count,
        percent: provider.reviews.length ? Math.round((count / provider.reviews.length) * 100) : 0,
      };
    });

    const supportTickets = rahi.supportRequests
      .filter((s) => s.userId === provider.userId)
      .map((s) => ({
        ...s,
        meta: adm.ticketMeta[s.id] ?? {
          priority: 'medium' as const,
          assignedTo: 'Support Desk',
          status: s.status,
          internalNotes: [],
        },
      }));

    const toSentence = (raw: string) => {
      const s = raw.replace(/_/g, ' ').trim().toLowerCase();
      return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    };

    const auditEvents: AccountTimelineEvent[] = adm.auditLogs
      .filter((l) => l.resourceLabel.includes(providerId) || l.resourceLabel.includes(provider.displayName))
      .map((l) => ({
        id: l.id,
        kind: 'account',
        title: toSentence(l.action),
        detail: l.updatedValue ?? l.resourceLabel,
        actor: l.adminName,
        at: l.createdAt,
      }));

    const activityTimeline: AccountTimelineEvent[] = [
      ...(adm.providerActivityLogs[providerId] ?? []),
      ...auditEvents,
      ...providerVerifications.map((v) => ({
        id: `pver-${v.id}`,
        kind: 'verification' as const,
        title: `${toSentence(v.category)} verification ${v.status.replace(/_/g, ' ')}`,
        detail: v.reviewerNote ?? 'Verification submission recorded',
        actor: v.assignedReviewer ?? 'Verification Desk',
        at: v.reviewedAt ?? v.submittedAt,
      })),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return {
      provider,
      linkedUser,
      canRevealContact: provider.canRevealContact,
      canModerate: hasAdminPermission(caller.role, 'providers', 'suspend'),
      canEdit: hasAdminPermission(caller.role, 'providers', 'edit'),
      canModerateListings: hasAdminPermission(caller.role, 'listings', 'approve'),
      canModerateReviews: hasAdminPermission(caller.role, 'reviews', 'edit'),
      canReviewKyc: hasAdminPermission(caller.role, 'verifications', 'approve'),
      canExport: hasAdminPermission(caller.role, 'providers', 'export'),
      canSupportMessage: hasAdminPermission(caller.role, 'support', 'edit'),
      metrics: {
        activeListings: provider.activeListingsCount,
        paidDetailUnlocks: provider.paidDetailUnlocksCount,
        customerConnections: provider.customerConnectionsCount,
        averageRating: provider.ratingAverage,
        reviewCount: provider.reviewCount,
      },
      verifications: providerVerifications,
      unlockHistory,
      connections,
      walletAndFinance: {
        walletBalanceMinor,
        listingFeePaymentsMinor,
        platformUnlockRevenueFromProviderListingsMinor,
        referralRewardsMinor,
        payouts,
        transactions: providerUserTx.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
      },
      ratingDistribution: ratingDist,
      referrals: {
        code: `RAHI-PRV-${provider.id.toUpperCase()}`,
        items: referrals,
        totalRewardedMinor: referralRewardsMinor,
      },
      supportTickets,
      internalNotes: adm.providerInternalNotes[providerId] ?? [],
      activityTimeline,
      isPrototypeData: true,
    };
  },

  moderateProviderAccount(
    session: AdminSession | null,
    payload: {
      providerId: string;
      action: 'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock';
      reason: string;
      reviewDate?: string;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'providers', 'suspend');
    if (payload.reason.trim().length < 4) {
      throw new Error('A clear audit reason (minimum 4 characters) is required.');
    }
    const provider = mockDb.read().providers.find((p) => p.id === payload.providerId);
    if (!provider) throw new Error('Service provider not found.');

    const nextStatusMap: Record<typeof payload.action, ProviderAccountStatus> = {
      suspend: 'suspended',
      deactivate: 'deactivated',
      block: 'blocked',
      reactivate: 'active',
      unblock: 'active',
    };
    const nextStatus = nextStatusMap[payload.action];

    adminDb.update((draft) => {
      const prev = draft.providerStatusOverride[payload.providerId] ?? 'active';
      draft.providerStatusOverride[payload.providerId] = nextStatus;
      if (nextStatus === 'active') {
        delete draft.providerSuspensionReason[payload.providerId];
        delete draft.providerSuspensionUntil[payload.providerId];
      } else {
        draft.providerSuspensionReason[payload.providerId] = payload.reason.trim();
        if (payload.reviewDate) draft.providerSuspensionUntil[payload.providerId] = payload.reviewDate;
        else delete draft.providerSuspensionUntil[payload.providerId];
      }
      const logs = draft.providerActivityLogs[payload.providerId] ?? [];
      logs.unshift({
        id: `pact-${Date.now()}`,
        kind: 'account',
        title: `Provider account ${nextStatus}`,
        detail: `${payload.reason.trim()}${payload.reviewDate ? ` · Review on ${payload.reviewDate}` : ''}`,
        actor: actor.admin.name,
        at: new Date().toISOString(),
      });
      draft.providerActivityLogs[payload.providerId] = logs;

      recordAudit(draft, actor, {
        moduleId: 'providers',
        action: `${payload.action.toUpperCase()}_PROVIDER`,
        resourceLabel: `${provider.displayName} (${provider.id})`,
        previousValue: prev,
        updatedValue: `${nextStatus} (${payload.reason.trim()})`,
        result: 'success',
      });
    });
  },

  updateProviderAccountStatus(
    session: AdminSession | null,
    providerId: string,
    status: 'active' | 'suspended',
    reason: string,
  ) {
    return this.moderateProviderAccount(session, {
      providerId,
      action: status === 'suspended' ? 'suspend' : 'reactivate',
      reason,
    });
  },

  addProviderInternalNote(session: AdminSession | null, providerId: string, note: string) {
    const caller = assertSessionAndPermission(session, 'providers', 'edit');
    if (note.trim().length < 3) throw new Error('Note cannot be empty.');
    const provider = mockDb.read().providers.find((p) => p.id === providerId);
    if (!provider) throw new Error('Service provider not found.');
    adminDb.update((draft) => {
      const notes = draft.providerInternalNotes[providerId] ?? [];
      notes.unshift({
        id: `pnote-${Date.now()}`,
        author: caller.admin.name,
        text: note.trim(),
        at: new Date().toISOString(),
      });
      draft.providerInternalNotes[providerId] = notes;
      recordAudit(draft, caller, {
        moduleId: 'providers',
        action: 'ADDED_PROVIDER_NOTE',
        resourceLabel: `${provider.displayName} (${provider.id})`,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  logProviderContactAction(
    session: AdminSession | null,
    providerId: string,
    channel: 'call' | 'email' | 'support' | 'whatsapp' | 'copy_phone' | 'copy_email',
    messageText?: string,
  ) {
    const caller =
      channel === 'support'
        ? assertSessionAndPermission(session, 'support', 'edit')
        : assertSessionAndPermission(session, 'providers', 'edit');
    const provider = mockDb.read().providers.find((p) => p.id === providerId);
    if (!provider) throw new Error('Service provider not found.');
    adminDb.update((draft) => {
      const logs = draft.providerActivityLogs[providerId] ?? [];
      logs.unshift({
        id: `pcon-${Date.now()}`,
        kind: 'contact',
        title: `Admin ${channel.replace('_', ' ')}`,
        detail: messageText?.trim() || `Contacted provider via ${channel.replace('_', ' ')}`,
        actor: caller.admin.name,
        at: new Date().toISOString(),
      });
      draft.providerActivityLogs[providerId] = logs;
      recordAudit(draft, caller, {
        moduleId: 'providers',
        action: `PROVIDER_${channel.toUpperCase()}`,
        resourceLabel: `${provider.displayName} (${provider.id})`,
        updatedValue: channel,
        result: 'success',
      });
    });
  },

  moderateProviderListing(
    session: AdminSession | null,
    listingId: string,
    decision:
      | 'active'
      | 'rejected'
      | 'changes_requested'
      | 'unpublished'
      | 'paused'
      | 'archived'
      | 'suspended',
    reason?: string,
  ) {
    const actionNeeded: AdminAction =
      decision === 'suspended' ||
      decision === 'paused' ||
      decision === 'unpublished' ||
      decision === 'archived'
        ? 'suspend'
        : 'approve';
    const actor = assertSessionAndPermission(session, 'listings', actionNeeded);
    if (
      (decision === 'rejected' || decision === 'changes_requested') &&
      (!reason || reason.trim().length < 4)
    ) {
      throw new Error('Please enter a moderation reason.');
    }
    const resolvedReason =
      reason?.trim() ||
      (decision === 'paused'
        ? 'Paused by administrator'
        : decision === 'unpublished'
          ? 'Unpublished by administrator'
          : decision === 'archived'
            ? 'Archived by administrator'
            : decision === 'suspended'
              ? 'Suspended by administrator'
              : undefined);
    const rahi = mockDb.read();
    const listing = rahi.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Listing not found.');

    mockDb.update((draft) => {
      const target = draft.listings.find((l) => l.id === listingId);
      if (target && (decision === 'active' || decision === 'rejected')) {
        target.status = decision;
        target.rejectionReason = decision === 'rejected' ? resolvedReason : undefined;
      }
    });
    adminDb.update((draft) => {
      const prev = draft.listingStatusOverride[listingId] ?? listing.status;
      draft.listingStatusOverride[listingId] = decision;
      if (resolvedReason) draft.listingModerationNotes[listingId] = resolvedReason;
      else if (decision === 'active') delete draft.listingModerationNotes[listingId];

      const logs = draft.listingActivityLogs[listingId] ?? [];
      logs.unshift({
        id: `lact-${Date.now()}`,
        kind: 'account',
        title: `Listing ${decision.replace(/_/g, ' ')}`,
        detail: `${reason?.trim() || 'Status updated'} · Provider notified via in-app alert (prototype)`,
        actor: actor.admin.name,
        at: new Date().toISOString(),
      });
      draft.listingActivityLogs[listingId] = logs;

      recordAudit(draft, actor, {
        moduleId: 'listings',
        action: `LISTING_${decision.toUpperCase()}`,
        resourceLabel: `${listing.title} (${listing.id})`,
        previousValue: prev,
        updatedValue: reason?.trim() ? `${decision}: ${reason.trim()}` : decision,
        result: 'success',
      });
    });
  },

  // -------------------------------------------------------------------------
  // IDENTITY & KYC VERIFICATIONS WORKSPACE
  // -------------------------------------------------------------------------
  listVerifications(session: AdminSession | null) {
    const caller = assertSessionAndPermission(session, 'verifications', 'view');
    const canRevealContact =
      hasAdminPermission(caller.role, 'verifications', 'approve') ||
      hasAdminPermission(caller.role, 'verifications', 'edit');
    const rahi = mockDb.read();
    const adm = adminDb.read();

    const combined: ExtraVerificationRecord[] = [
      ...rahi.verificationRequests.map((v) => ({
        ...v,
        accountType: 'provider' as const,
        integrationMode: 'prototype_manual' as const,
      })),
      ...adm.extraVerifications.filter(
        (ev) => !rahi.verificationRequests.some((rv) => rv.id === ev.id),
      ),
    ];

    return combined.map((req) => {
      const provider = rahi.providers.find((p) => p.id === req.providerId);
      const user = rahi.users.find((u) => u.id === req.userId);
      const meta = adm.verificationMeta[req.id];
      const effectiveStatus = adm.verificationStatusOverride[req.id] ?? req.status;

      const requiredDocTypes =
        req.accountType === 'customer'
          ? (['identity_card'] as const)
          : rahi.appSettings.verificationRequirementsByCategory[req.category]?.requiredDocTypes ??
            (['identity_card'] as const);

      const enrichedDocs = req.documents.map((doc) => {
        const dMeta = meta?.documentMeta?.[doc.id];
        const status: ExtendedDocStatus =
          dMeta?.status ??
          (doc.status === 'verified'
            ? 'verified'
            : doc.status === 'rejected'
              ? 'rejected'
              : 'submitted');
        return {
          ...doc,
          effectiveStatus: status,
          maskedDocNumber: dMeta?.maskedDocNumber ?? req.maskedGovtIdNumber ?? 'XXXX •••• 0000',
          verificationMethod: dMeta?.verificationMethod ?? meta?.verificationMethod ?? 'Manual KYC Review (Prototype)',
          verifiedBy: dMeta?.verifiedBy ?? (status === 'verified' ? meta?.assignedReviewer ?? 'Nandini Kulkarni' : undefined),
          reviewedAt: dMeta?.reviewedAt ?? (status === 'verified' ? req.reviewedAt : undefined),
          expiresAt: dMeta?.expiresAt ?? req.expiresAt,
          rejectionReason: dMeta?.rejectionReason ?? doc.rejectionReason,
          extractedSummary: dMeta?.extractedSummary ?? `Submitted by ${req.applicantName}`,
          previewImageUrl: (() => {
            const candidate = dMeta?.previewImageUrl ?? doc.previewUrl;
            if (!candidate) return undefined;
            if (candidate === req.profilePhotoUrl || candidate === provider?.avatarUrl) {
              return undefined;
            }
            if (
              /\/assets\/(?:avatars|providers|food|foods|stays|rides|onboarding)\//i.test(
                candidate,
              ) ||
              /\/assets\/\d+\.(?:jpg|jpeg|png|webp)$/i.test(candidate)
            ) {
              return undefined;
            }
            return candidate;
          })(),
        };
      });

      const totalRequired = Math.max(requiredDocTypes.length, enrichedDocs.length);
      const verifiedCount = enrichedDocs.filter((d) => d.effectiveStatus === 'verified').length;
      const completionPct = Math.min(100, Math.round((verifiedCount / Math.max(1, totalRequired)) * 100));

      const rawPhone = req.mobile ?? provider?.contactPhone ?? user?.phone;
      const rawEmail = req.email ?? provider?.contactEmail ?? user?.email;
      const maskedPhone = rawPhone ? `+91 ••••••${rawPhone.slice(-4)}` : 'Not provided';
      const maskedEmail = rawEmail
        ? `${rawEmail.slice(0, 2)}••••@${rawEmail.split('@')[1] ?? 'rahi.in'}`
        : 'Not provided';

      return {
        ...req,
        status: effectiveStatus,
        applicantAvatar: req.profilePhotoUrl ?? provider?.avatarUrl ?? user?.avatarUrl,
        displayPhone: canRevealContact ? (rawPhone ? `+91 ${rawPhone}` : 'Not provided') : maskedPhone,
        displayEmail: canRevealContact ? rawEmail ?? 'Not provided' : maskedEmail,
        rawPhone: canRevealContact ? rawPhone : undefined,
        rawEmail: canRevealContact ? rawEmail : undefined,
        canRevealContact,
        maskedGovtIdNumber: req.maskedGovtIdNumber ?? provider?.maskedGovtIdNumber ?? 'XXXX XXXX ••••',
        requiredDocTypes,
        requiredCount: totalRequired,
        verifiedCount,
        completionPct,
        assignedReviewer: meta?.assignedReviewer ?? 'Unassigned',
        verificationMethod: meta?.verificationMethod ?? 'Manual KYC Review (Prototype)',
        escalated: Boolean(meta?.escalated),
        escalationReason: meta?.escalationReason,
        enrichedDocs,
      };
    });
  },

  getVerificationDetail(session: AdminSession | null, requestId: string) {
    const caller = assertSessionAndPermission(session, 'verifications', 'view');
    const items = this.listVerifications(session);
    const req = items.find((r) => r.id === requestId);
    if (!req) throw new Error('Verification record not found.');

    const adm = adminDb.read();
    const meta = adm.verificationMeta[requestId] ?? {
      assignedReviewer: req.assignedReviewer,
      verificationMethod: req.verificationMethod,
      checklist: {
        identityVerified: req.enrichedDocs.some(
          (d) => d.documentType === 'identity_card' && d.effectiveStatus === 'verified',
        ),
        contactVerified: true,
        categoryDocsVerified: req.verifiedCount >= req.requiredCount,
        addressVerified: req.status === 'approved',
      },
      documentMeta: {},
      internalNotes: [],
      history: [
        {
          id: `vh-init-${requestId}`,
          action: 'SUBMITTED',
          actor: req.applicantName,
          note: `Submitted ${req.enrichedDocs.length} verification document(s).`,
          at: req.submittedAt,
        },
      ],
      communications: [],
    };

    const allMandatoryVerified =
      req.enrichedDocs.length > 0 && req.enrichedDocs.every((d) => d.effectiveStatus === 'verified');

    return {
      request: req,
      checklist: meta.checklist ?? {
        identityVerified: allMandatoryVerified,
        contactVerified: true,
        categoryDocsVerified: allMandatoryVerified,
        addressVerified: req.status === 'approved',
      },
      allMandatoryVerified,
      internalNotes: meta.internalNotes ?? [],
      history: meta.history ?? [],
      communications: meta.communications ?? [],
      canApprove: hasAdminPermission(caller.role, 'verifications', 'approve'),
      canEdit: hasAdminPermission(caller.role, 'verifications', 'edit'),
      canDownloadDocument:
        hasAdminPermission(caller.role, 'verifications', 'export') ||
        hasAdminPermission(caller.role, 'verifications', 'approve'),
      canSupportMessage: hasAdminPermission(caller.role, 'support', 'edit'),
      integrationNotice:
        'Prototype verification workspace: Aadhaar OTP, DigiLocker, FSSAI and Parivahan live API integrations are not active in this demo.',
    };
  },

  logVerificationDocumentView(
    session: AdminSession | null,
    requestId: string,
    documentId: string,
  ) {
    const caller = assertSessionAndPermission(session, 'verifications', 'view');
    adminDb.update((draft) => {
      recordAudit(draft, caller, {
        moduleId: 'verifications',
        action: 'VIEWED_KYC_DOCUMENT',
        resourceLabel: `${requestId} · ${documentId}`,
        result: 'success',
      });
    });
  },

  reviewVerificationDocument(
    session: AdminSession | null,
    payload: {
      requestId: string;
      documentId: string;
      status: 'verified' | 'rejected' | 'resubmission_required' | 'under_review';
      reason?: string;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'verifications', 'approve');
    if (
      (payload.status === 'rejected' || payload.status === 'resubmission_required') &&
      (!payload.reason || payload.reason.trim().length < 4)
    ) {
      throw new Error('A clear reason is required when rejecting or requesting document resubmission.');
    }

    const req = this.listVerifications(session).find((r) => r.id === payload.requestId);
    if (!req) throw new Error('Verification request not found.');
    const doc = req.enrichedDocs.find((d) => d.id === payload.documentId);
    if (!doc) throw new Error('Document not found.');

    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const meta = draft.verificationMeta[payload.requestId] ?? {
        assignedReviewer: actor.admin.name,
        verificationMethod: 'Manual KYC Review (Prototype)',
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      meta.assignedReviewer = actor.admin.name;
      const existingDocMeta = meta.documentMeta[payload.documentId] ?? {};
      meta.documentMeta[payload.documentId] = {
        ...existingDocMeta,
        status: payload.status,
        verifiedBy: actor.admin.name,
        reviewedAt: nowIso,
        rejectionReason:
          payload.status === 'rejected' || payload.status === 'resubmission_required'
            ? payload.reason?.trim()
            : undefined,
      };
      meta.history.unshift({
        id: `vh-${Date.now()}`,
        action: `DOC_${payload.status.toUpperCase()}`,
        actor: actor.admin.name,
        note: `${doc.label}: ${payload.reason?.trim() || payload.status.replace(/_/g, ' ')}`,
        at: nowIso,
      });

      if (payload.status === 'resubmission_required') {
        draft.verificationStatusOverride[payload.requestId] = 'info_required';
      } else if (payload.status === 'rejected') {
        draft.verificationStatusOverride[payload.requestId] = 'rejected';
      } else if (payload.status === 'verified') {
        const allOthersVerified = req.enrichedDocs
          .filter((d) => d.id !== payload.documentId)
          .every((d) => (meta.documentMeta[d.id]?.status ?? d.effectiveStatus) === 'verified');
        meta.checklist = {
          identityVerified:
            doc.documentType === 'identity_card'
              ? true
              : meta.checklist?.identityVerified ?? false,
          contactVerified: true,
          categoryDocsVerified: allOthersVerified,
          addressVerified: meta.checklist?.addressVerified ?? allOthersVerified,
        };
      }

      draft.verificationMeta[payload.requestId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'verifications',
        action: `KYC_DOC_${payload.status.toUpperCase()}`,
        resourceLabel: `${req.applicantName} · ${doc.label}`,
        updatedValue: payload.reason?.trim() || payload.status,
        result: 'success',
      });
    });
  },

  escalateVerification(session: AdminSession | null, requestId: string, reason: string) {
    const actor = assertSessionAndPermission(session, 'verifications', 'approve');
    if (reason.trim().length < 4) throw new Error('Escalation reason is required.');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const meta = draft.verificationMeta[requestId] ?? {
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      meta.escalated = true;
      meta.escalationReason = reason.trim();
      meta.history.unshift({
        id: `vh-esc-${Date.now()}`,
        action: 'ESCALATED_MANUAL_REVIEW',
        actor: actor.admin.name,
        note: reason.trim(),
        at: nowIso,
      });
      draft.verificationMeta[requestId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'verifications',
        action: 'ESCALATED_VERIFICATION',
        resourceLabel: requestId,
        updatedValue: reason.trim(),
        result: 'success',
      });
    });
  },

  requestReverification(session: AdminSession | null, requestId: string, reason: string) {
    const actor = assertSessionAndPermission(session, 'verifications', 'approve');
    if (reason.trim().length < 4) throw new Error('Re-verification reason is required.');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const meta = draft.verificationMeta[requestId] ?? {
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      draft.verificationStatusOverride[requestId] = 'info_required';
      meta.history.unshift({
        id: `vh-rev-${Date.now()}`,
        action: 'REVERIFICATION_REQUESTED',
        actor: actor.admin.name,
        note: reason.trim(),
        at: nowIso,
      });
      draft.verificationMeta[requestId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'verifications',
        action: 'REQUESTED_REVERIFICATION',
        resourceLabel: requestId,
        updatedValue: reason.trim(),
        result: 'success',
      });
    });
  },

  addVerificationNote(session: AdminSession | null, requestId: string, note: string) {
    const actor = assertSessionAndPermission(session, 'verifications', 'edit');
    if (!note.trim()) throw new Error('Note cannot be empty.');
    adminDb.update((draft) => {
      const meta = draft.verificationMeta[requestId] ?? {
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      meta.internalNotes.unshift({
        id: `vnote-${Date.now()}`,
        author: actor.admin.name,
        text: note.trim(),
        at: new Date().toISOString(),
      });
      draft.verificationMeta[requestId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'verifications',
        action: 'ADDED_KYC_NOTE',
        resourceLabel: requestId,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  logVerificationContact(
    session: AdminSession | null,
    requestId: string,
    channel: 'call' | 'email' | 'support' | 'request_docs' | 'notify',
    summary: string,
  ) {
    const actor =
      channel === 'support'
        ? assertSessionAndPermission(session, 'support', 'edit')
        : assertSessionAndPermission(session, 'verifications', 'edit');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const meta = draft.verificationMeta[requestId] ?? {
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      meta.communications.unshift({
        id: `vcomm-${Date.now()}`,
        channel,
        summary: summary.trim(),
        actor: actor.admin.name,
        at: nowIso,
      });
      draft.verificationMeta[requestId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'verifications',
        action: `KYC_CONTACT_${channel.toUpperCase()}`,
        resourceLabel: requestId,
        updatedValue: summary.trim(),
        result: 'success',
      });
    });
  },

  decideVerification(
    session: AdminSession | null,
    requestId: string,
    decision: Extract<VerificationStatus, 'approved' | 'rejected' | 'info_required'>,
    note: string,
  ) {
    const actor = assertSessionAndPermission(session, 'verifications', 'approve');
    if ((decision === 'rejected' || decision === 'info_required') && note.trim().length < 4) {
      throw new Error('Please record a clear reason for rejection or resubmission.');
    }
    const existing = this.listVerifications(session).find((r) => r.id === requestId);
    if (!existing) throw new Error('Verification request not found.');
    if (
      decision === 'approved' &&
      existing.enrichedDocs.some((d) => d.effectiveStatus !== 'verified')
    ) {
      throw new Error(
        'INCOMPLETE_REQUIREMENTS: Verify every mandatory document individually before approving overall KYC.',
      );
    }

    const nowIso = new Date().toISOString();
    mockDb.update((draft) => {
      const req = draft.verificationRequests.find((r) => r.id === requestId);
      if (req) {
        req.status = decision;
        req.reviewerNote = note.trim() || 'Verified by operations officer.';
        req.reviewedAt = nowIso;
      }
      const prv = draft.providers.find((p) => p.id === existing.providerId);
      if (prv) {
        prv.verificationStatus = decision;
        prv.categoryVerification[existing.category] = decision;
      }
    });
    adminDb.update((aDraft) => {
      const prev = existing.status;
      aDraft.verificationStatusOverride[requestId] = decision;
      const ev = aDraft.extraVerifications.find((x) => x.id === requestId);
      if (ev) {
        ev.status = decision;
        ev.reviewerNote = note.trim() || 'Verified by operations officer.';
        ev.reviewedAt = nowIso;
      }
      const meta = aDraft.verificationMeta[requestId] ?? {
        documentMeta: {},
        internalNotes: [],
        history: [],
        communications: [],
      };
      meta.assignedReviewer = actor.admin.name;
      meta.checklist = {
        identityVerified: decision === 'approved',
        contactVerified: true,
        categoryDocsVerified: decision === 'approved',
        addressVerified: decision === 'approved',
      };
      meta.history.unshift({
        id: `vh-${Date.now()}`,
        action: `KYC_${decision.toUpperCase()}`,
        actor: actor.admin.name,
        note: note.trim() || 'All mandatory KYC requirements verified.',
        at: nowIso,
      });
      aDraft.verificationMeta[requestId] = meta;
      recordAudit(aDraft, actor, {
        moduleId: 'verifications',
        action: `VERIFICATION_${decision.toUpperCase()}`,
        resourceLabel: `${existing.applicantName} (${existing.category})`,
        previousValue: prev,
        updatedValue: decision,
        result: 'success',
      });
    });
  },

  // -------------------------------------------------------------------------
  // SERVICE LISTINGS MANAGEMENT & MODERATION
  // -------------------------------------------------------------------------
  listListings(session: AdminSession | null) {
    assertSessionAndPermission(session, 'listings', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    return rahi.listings.map((l: Listing) => {
      const provider = rahi.providers.find((p) => p.id === l.providerId);
      const establishment =
        l.category === 'food' && l.establishmentId
          ? (rahi.foodEstablishments ?? []).find((e) => e.id === l.establishmentId)
          : undefined;
      const stayProperty =
        l.category === 'stay' && l.propertyId
          ? (rahi.stayProperties ?? []).find((sp) => sp.id === l.propertyId)
          : undefined;
      const rawStatus = adm.listingStatusOverride[l.id] ?? l.status;
      const effectiveStatus = rawStatus === 'suspended' ? 'paused' : rawStatus;
      const bookingsForListing = (rahi.bookings ?? []).filter(
        (b) => b.listingId === l.id || Boolean(b.items?.some((it) => it.listingId === l.id)),
      );
      const convos = rahi.conversations.filter((c) => c.listingId === l.id);
      return {
        ...l,
        effectiveStatus,
        moderationNote: adm.listingModerationNotes[l.id] ?? l.rejectionReason,
        providerName: provider?.displayName ?? 'Rahi Partner',
        providerAvatar: provider?.avatarUrl,
        providerVerificationStatus: provider?.verificationStatus ?? 'pending',
        establishmentName: establishment?.name ?? (l.category === 'food' ? l.kitchenOrBusinessName : undefined),
        propertyName: stayProperty?.name ?? (l.category === 'stay' ? l.propertyBusinessName : undefined),
        locationLabel: `${l.publicLocation.area}, ${l.publicLocation.city}`,
        paidDetailUnlocksCount: Math.max(l.unlockCount ?? 0, bookingsForListing.length),
        customerConnectionsCount: convos.length,
      };
    });
  },

  getListingDetail(session: AdminSession | null, listingId: string) {
    const caller = assertSessionAndPermission(session, 'listings', 'view');
    const listing = this.listListings(session).find((l) => l.id === listingId);
    if (!listing) throw new Error('Service listing not found.');

    const rahi = mockDb.read();
    const adm = adminDb.read();
    const provider = rahi.providers.find((p) => p.id === listing.providerId);
    const canRevealContact =
      hasAdminPermission(caller.role, 'providers', 'edit') ||
      hasAdminPermission(caller.role, 'listings', 'edit');

    const listingBookings = (rahi.bookings ?? []).filter((b) => b.listingId === listingId);
    const bookingTransactions = rahi.transactions.filter(
      (t) => t.listingId === listingId && t.purpose === 'booking_payment',
    );

    const unlockHistory = listingBookings.map((b) => {
      const cust = rahi.users.find((u) => u.id === b.customerId);
      const tx = rahi.transactions.find((t) => t.id === b.transactionId);
      return {
        id: b.id,
        customerId: b.customerId,
        customerName: cust?.name ?? 'Rahi Customer',
        customerAvatar: cust?.avatarUrl,
        unlockDate: b.createdAt,
        unlockFeeMinor: b.platformFeeMinor,
        transactionId: tx?.receiptNumber ?? b.bookingCode,
        paymentStatus:
          b.paymentStatus === 'paid'
            ? ('succeeded' as const)
            : b.paymentStatus === 'refunded'
              ? ('refunded' as const)
              : b.paymentStatus === 'failed'
                ? ('failed' as const)
                : ('pending' as const),
      };
    });

    const connections = rahi.conversations
      .filter((c) => c.listingId === listingId)
      .map((c) => {
        const cust = rahi.users.find((u) => u.id === c.customerId);
        return {
          id: c.id,
          customerId: c.customerId,
          customerName: cust?.name ?? 'Rahi Customer',
          customerAvatar: cust?.avatarUrl,
          connectedAt: c.lastMessageAt,
          lastMessage: c.lastMessageText,
        };
      });

    const reviews = rahi.providerReviews.filter(
      (r) =>
        r.listingTitle?.toLowerCase() === listing.title.toLowerCase() ||
        (r.providerId === listing.providerId && r.category === listing.category),
    );

    const reports = rahi.reports.filter(
      (rep) => rep.targetId === listingId || rep.targetType === 'listing',
    );

    // Strictly calculate Raahi commission earnings from customer bookings minus refunds (zero listing fees)
    let successfulCommissionRevenueMinor = 0;
    for (const b of listingBookings) {
      if (b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled') {
        successfulCommissionRevenueMinor += Math.max(0, b.platformFeeMinor);
      }
    }
    const refundedBookingCommissionMinor = bookingTransactions
      .filter((t) => t.status === 'refunded')
      .reduce((s, t) => s + Math.max(0, t.commissionAmountMinor ?? 0), 0);
    const platformEarningsMinor = Math.max(
      0,
      successfulCommissionRevenueMinor - refundedBookingCommissionMinor,
    );

    const auditForListing: AccountTimelineEvent[] = adm.auditLogs
      .filter(
        (log) =>
          log.resourceLabel.includes(listing.id) || log.resourceLabel.includes(listing.title),
      )
      .map((log) => ({
        id: log.id,
        kind: 'account' as const,
        title: log.action.replace(/_/g, ' ').toLowerCase(),
        detail: log.updatedValue ?? log.resourceLabel,
        actor: log.adminName,
        at: log.createdAt,
      }));

    const activityTimeline: AccountTimelineEvent[] = [
      ...(adm.listingActivityLogs[listingId] ?? []),
      ...auditForListing,
      {
        id: `lact-create-${listingId}`,
        kind: 'account' as const,
        title: 'Listing created',
        detail: `${listing.title} submitted by ${listing.providerName}`,
        actor: listing.providerName,
        at: listing.createdAt,
      },
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return {
      listing,
      provider: {
        id: listing.providerId,
        name: listing.providerName,
        avatarUrl: listing.providerAvatar,
        verificationStatus: listing.providerVerificationStatus,
        rawPhone: canRevealContact ? provider?.contactPhone : undefined,
        rawEmail: canRevealContact ? provider?.contactEmail : undefined,
        displayPhone: canRevealContact
          ? provider?.contactPhone
            ? `+91 ${provider.contactPhone}`
            : 'Not provided'
          : provider?.contactPhone
            ? `+91 ••••••${provider.contactPhone.slice(-4)}`
            : 'Not provided',
        whatsappSupported: Boolean(provider?.contactWhatsApp),
      },
      canRevealContact,
      canApprove: hasAdminPermission(caller.role, 'listings', 'approve'),
      canSuspend: hasAdminPermission(caller.role, 'listings', 'suspend'),
      canEdit: hasAdminPermission(caller.role, 'listings', 'edit'),
      canModerateReviews: hasAdminPermission(caller.role, 'reviews', 'edit'),
      canSupportMessage: hasAdminPermission(caller.role, 'support', 'edit'),
      metrics: {
        serviceViews: listing.viewCount,
        paidDetailUnlocks: listing.paidDetailUnlocksCount,
        customerConnections: listing.customerConnectionsCount,
        platformEarningsMinor,
        getDetailsFeeMinor: Math.round(
          (listing.priceMinor * (rahi.appSettings.commissionConfig?.[listing.category]?.percentage ?? 10)) /
            100,
        ),
      },
      unlockHistory,
      connections,
      reviews,
      reports,
      internalNotes: adm.listingInternalNotes[listingId] ?? [],
      activityTimeline,
      notificationNotice:
        'Live push/SMS gateway is inactive in this prototype; provider moderation notices are logged locally.',
    };
  },

  addListingInternalNote(session: AdminSession | null, listingId: string, note: string) {
    const caller = assertSessionAndPermission(session, 'listings', 'edit');
    if (!note.trim()) throw new Error('Note cannot be empty.');
    const listing = mockDb.read().listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Service listing not found.');
    adminDb.update((draft) => {
      const notes = draft.listingInternalNotes[listingId] ?? [];
      notes.unshift({
        id: `lnote-${Date.now()}`,
        author: caller.admin.name,
        text: note.trim(),
        at: new Date().toISOString(),
      });
      draft.listingInternalNotes[listingId] = notes;
      recordAudit(draft, caller, {
        moduleId: 'listings',
        action: 'ADDED_LISTING_NOTE',
        resourceLabel: `${listing.title} (${listing.id})`,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  moderateListing(
    session: AdminSession | null,
    listingId: string,
    decision: 'active' | 'rejected' | 'suspended',
    reason?: string,
  ) {
    return this.moderateProviderListing(session, listingId, decision, reason);
  },

  // Bookings (preserved for legacy compatibility alongside Unlocks & Connections)
  listBookings(session: AdminSession | null): AdminBookingItem[] {
    assertSessionAndPermission(session, 'bookings', 'view');
    return adminDb.read().bookings;
  },

  // -------------------------------------------------------------------------
  // UNLOCKS & CONNECTIONS (GET DETAILS REVENUE MODEL)
  // -------------------------------------------------------------------------
  listUnlocksAndConnections(session: AdminSession | null) {
    const caller = assertSessionAndPermission(session, 'bookings', 'view');
    const canRevealContact =
      hasAdminPermission(caller.role, 'users', 'edit') ||
      hasAdminPermission(caller.role, 'bookings', 'edit');
    const rahi = mockDb.read();
    const adm = adminDb.read();

    const unlockMap = new Map<
      string,
      {
        id: string;
        transactionId: string;
        receiptNumber: string;
        listingId: string;
        serviceName: string;
        serviceImage?: string;
        servicePriceMinor: number;
        category: ServiceCategory;
        providerId: string;
        providerName: string;
        providerAvatar?: string;
        customerId: string;
        customerName: string;
        customerAvatar?: string;
        unlockFeeMinor: number;
        paymentMethod: string;
        paymentStatus: 'succeeded' | 'pending' | 'failed' | 'refunded';
        refundInfo?: { refundedAt: string; reason: string; refundedBy: string };
        netUnlockRevenueMinor: number;
        connectionStatus: 'connected' | 'not_connected';
        createdAt: string;
      }
    >();

    for (const b of rahi.bookings ?? []) {
      const listing = rahi.listings.find((l) => l.id === b.listingId);
      const provider = rahi.providers.find((p) => p.id === b.providerId);
      const customer = rahi.users.find((u) => u.id === b.customerId);
      const tx = rahi.transactions.find((t) => t.id === b.transactionId);
      const refundOverride = adm.unlockRefundOverrides[b.id];
      const rawStatus = refundOverride
        ? 'refunded'
        : b.paymentStatus === 'refunded' || b.bookingStatus === 'cancelled'
          ? 'refunded'
          : b.paymentStatus === 'failed'
            ? 'failed'
            : b.paymentStatus === 'pending'
              ? 'pending'
              : 'succeeded';

      const feeMinor = b.platformFeeMinor;
      const hasConvo = rahi.conversations.some(
        (c) =>
          c.customerId === b.customerId &&
          (c.listingId === b.listingId || c.providerId === b.providerId),
      );

      unlockMap.set(b.id, {
        id: b.id,
        transactionId: tx?.id ?? b.transactionId,
        receiptNumber: tx?.receiptNumber ?? b.bookingCode,
        listingId: b.listingId,
        serviceName:
          b.items && b.items.length > 1
            ? `${b.establishmentName || b.listingTitle} (${b.items.map((it) => `${it.quantity}× ${it.title}`).join(', ')})`
            : listing?.title ?? b.listingTitle,
        serviceImage: listing?.images[0] ?? b.listingImage,
        servicePriceMinor: b.totalPayableMinor,
        category: b.category,
        providerId: b.providerId,
        providerName: provider?.displayName ?? 'Rahi Partner',
        providerAvatar: provider?.avatarUrl,
        customerId: b.customerId,
        customerName: customer?.name ?? 'Rahi Customer',
        customerAvatar: customer?.avatarUrl,
        unlockFeeMinor: feeMinor,
        paymentMethod: b.paymentMethod,
        paymentStatus: rawStatus,
        refundInfo: refundOverride
          ? {
              refundedAt: refundOverride.refundedAt,
              reason: refundOverride.reason,
              refundedBy: refundOverride.refundedBy,
            }
          : rawStatus === 'refunded'
            ? {
                refundedAt: b.refundedAt ?? b.updatedAt,
                reason: b.cancellationReason ?? 'Processed refund',
                refundedBy: 'Finance Admin',
              }
            : undefined,
        netUnlockRevenueMinor: rawStatus === 'succeeded' ? feeMinor : 0,
        connectionStatus: hasConvo ? 'connected' : 'not_connected',
        createdAt: b.createdAt,
      });
    }

    for (const tx of rahi.transactions.filter((t) => t.purpose === 'booking_payment')) {
      const alreadyTracked = Array.from(unlockMap.values()).some(
        (u) => u.transactionId === tx.id || u.receiptNumber === tx.receiptNumber,
      );
      if (alreadyTracked) continue;
      const listing = rahi.listings.find((l) => l.id === tx.listingId);
      const provider = rahi.providers.find((p) => p.id === listing?.providerId);
      const customer = rahi.users.find((u) => u.id === tx.userId);
      const refundOverride = adm.unlockRefundOverrides[tx.id];
      const status = refundOverride
        ? 'refunded'
        : tx.status === 'refunded'
          ? 'refunded'
          : tx.status === 'failed' || tx.status === 'cancelled'
            ? 'failed'
            : tx.status === 'succeeded'
              ? 'succeeded'
              : 'pending';
      unlockMap.set(tx.id, {
        id: tx.id,
        transactionId: tx.id,
        receiptNumber: tx.receiptNumber,
        listingId: tx.listingId,
        serviceName: listing?.title ?? tx.listingTitle,
        serviceImage: listing?.images[0],
        servicePriceMinor: tx.amountMinor,
        category: listing?.category ?? tx.category,
        providerId: provider?.id ?? '',
        providerName: provider?.displayName ?? 'Rahi Partner',
        providerAvatar: provider?.avatarUrl,
        customerId: tx.userId,
        customerName: customer?.name ?? 'Rahi Customer',
        customerAvatar: customer?.avatarUrl,
        unlockFeeMinor: tx.commissionAmountMinor ?? 0,
        paymentMethod: tx.method,
        paymentStatus: status,
        refundInfo: refundOverride,
        netUnlockRevenueMinor: status === 'succeeded' ? (tx.commissionAmountMinor ?? 0) : 0,
        connectionStatus: 'not_connected',
        createdAt: tx.createdAt,
      });
    }

    const unlocks = Array.from(unlockMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const connections = rahi.conversations
      .map((c) => {
        const cust = rahi.users.find((u) => u.id === c.customerId);
        const prov = rahi.providers.find((p) => p.id === c.providerId);
        return {
          id: c.id,
          customerId: c.customerId,
          customerName: cust?.name ?? 'Rahi Customer',
          customerAvatar: cust?.avatarUrl,
          providerId: c.providerId,
          providerName: prov?.displayName ?? c.participantName,
          providerAvatar: prov?.avatarUrl ?? c.participantAvatar,
          listingId: c.listingId,
          serviceName: c.listingTitle,
          category: c.category,
          connectedAt: c.lastMessageAt,
          method: 'In-app coordination',
          status: 'connected' as const,
          lastMessage: c.lastMessageText,
        };
      })
      .sort((a, b) => new Date(b.connectedAt).getTime() - new Date(a.connectedAt).getTime());

    const disputes = adm.disputes
      .slice()
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    const unlockRevenueMinor = unlocks.reduce((s, u) => s + u.netUnlockRevenueMinor, 0);

    return {
      unlocks,
      connections,
      disputes,
      canRevealContact,
      summary: {
        paidUnlocks: unlocks.filter((u) => u.paymentStatus === 'succeeded').length,
        customerConnections: connections.length,
        unlockRevenueMinor,
        openDisputes: disputes.filter((d) => d.status === 'open' || d.status === 'under_review')
          .length,
      },
    };
  },

  getUnlockDetail(session: AdminSession | null, unlockId: string) {
    const caller = assertSessionAndPermission(session, 'bookings', 'view');
    const data = this.listUnlocksAndConnections(session);
    const unlock = data.unlocks.find((u) => u.id === unlockId);
    if (!unlock) throw new Error('Unlock record not found.');

    const rahi = mockDb.read();
    const adm = adminDb.read();
    const customer = rahi.users.find((u) => u.id === unlock.customerId);
    const provider = rahi.providers.find((p) => p.id === unlock.providerId);
    const canRevealContact = data.canRevealContact;

    const customerPhone = customer?.phone
      ? canRevealContact
        ? `+91 ${customer.phone}`
        : `+91 ••••••${customer.phone.slice(-4)}`
      : 'Not provided';
    const customerEmail = customer?.email
      ? canRevealContact
        ? customer.email
        : `${customer.email.slice(0, 2)}••••@${customer.email.split('@')[1] ?? 'rahi.in'}`
      : 'Not provided';

    const providerPhone = provider?.contactPhone
      ? canRevealContact
        ? `+91 ${provider.contactPhone}`
        : `+91 ••••••${provider.contactPhone.slice(-4)}`
      : 'Not provided';
    const providerEmail = provider?.contactEmail
      ? canRevealContact
        ? provider.contactEmail
        : `${provider.contactEmail.slice(0, 2)}••••@${provider.contactEmail.split('@')[1] ?? 'rahi.in'}`
      : 'Not provided';

    const relatedDispute = data.disputes.find((d) => d.unlockId === unlock.id) ?? null;

    const auditEvents: AccountTimelineEvent[] = adm.auditLogs
      .filter((l) => l.resourceLabel.includes(unlock.id) || l.resourceLabel.includes(unlock.receiptNumber))
      .map((l) => ({
        id: l.id,
        kind: 'account' as const,
        title: l.action.replace(/_/g, ' ').toLowerCase(),
        detail: l.updatedValue ?? l.resourceLabel,
        actor: l.adminName,
        at: l.createdAt,
      }));

    const activityTimeline: AccountTimelineEvent[] = [
      ...auditEvents,
      ...(unlock.refundInfo
        ? [
            {
              id: `uref-${unlock.id}`,
              kind: 'account' as const,
              title: 'Unlock fee refunded',
              detail: unlock.refundInfo.reason,
              actor: unlock.refundInfo.refundedBy,
              at: unlock.refundInfo.refundedAt,
            },
          ]
        : []),
      {
        id: `upay-${unlock.id}`,
        kind: 'unlock' as const,
        title: `Detail unlock payment ${unlock.paymentStatus}`,
        detail: `Receipt ${unlock.receiptNumber} · Fee ₹${Math.round(unlock.unlockFeeMinor / 100)} (${unlock.paymentMethod.replace(/_/g, ' ')})`,
        actor: unlock.customerName,
        at: unlock.createdAt,
      },
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return {
      unlock,
      customerProfile: {
        id: unlock.customerId,
        name: unlock.customerName,
        avatarUrl: unlock.customerAvatar,
        displayPhone: customerPhone,
        displayEmail: customerEmail,
        rawPhone: canRevealContact ? customer?.phone : undefined,
        rawEmail: canRevealContact ? customer?.email : undefined,
      },
      providerProfile: {
        id: unlock.providerId,
        name: unlock.providerName,
        avatarUrl: unlock.providerAvatar,
        displayPhone: providerPhone,
        displayEmail: providerEmail,
        rawPhone: canRevealContact ? provider?.contactPhone : undefined,
        rawEmail: canRevealContact ? provider?.contactEmail : undefined,
      },
      relatedDispute,
      internalNotes: adm.unlockInternalNotes[unlockId] ?? [],
      activityTimeline,
      canRefund: hasAdminPermission(caller.role, 'bookings', 'refund'),
      canEdit: hasAdminPermission(caller.role, 'bookings', 'edit'),
      canExport: hasAdminPermission(caller.role, 'bookings', 'export'),
      canRevealContact,
      canSupportMessage: hasAdminPermission(caller.role, 'support', 'edit'),
    };
  },

  processUnlockRefund(session: AdminSession | null, unlockId: string, reason: string) {
    const actor = assertSessionAndPermission(session, 'bookings', 'refund');
    if (reason.trim().length < 4) {
      throw new Error('A clear refund reason (minimum 4 characters) is required.');
    }
    const existing = this.getUnlockDetail(session, unlockId);
    if (existing.unlock.paymentStatus !== 'succeeded') {
      throw new Error('REFUND_INELIGIBLE: Only successful paid unlocks can be refunded.');
    }

    const nowIso = new Date().toISOString();
    mockDb.update((draft) => {
      const tx = draft.transactions.find(
        (t) => t.id === existing.unlock.transactionId || t.receiptNumber === existing.unlock.receiptNumber,
      );
      if (tx) {
        tx.status = 'refunded';
        tx.updatedAt = nowIso;
      }
    });
    adminDb.update((draft) => {
      draft.unlockRefundOverrides[unlockId] = {
        status: 'refunded',
        refundedAt: nowIso,
        reason: reason.trim(),
        refundedBy: actor.admin.name,
      };
      recordAudit(draft, actor, {
        moduleId: 'bookings',
        action: 'UNLOCK_FEE_REFUNDED',
        resourceLabel: `${existing.unlock.id} (${existing.unlock.receiptNumber})`,
        previousValue: 'succeeded',
        updatedValue: `refunded: ${reason.trim()}`,
        result: 'success',
      });
    });
  },

  addUnlockInternalNote(session: AdminSession | null, unlockId: string, note: string) {
    const actor = assertSessionAndPermission(session, 'bookings', 'edit');
    if (!note.trim()) throw new Error('Note cannot be empty.');
    adminDb.update((draft) => {
      const notes = draft.unlockInternalNotes[unlockId] ?? [];
      notes.unshift({
        id: `unote-${Date.now()}`,
        author: actor.admin.name,
        text: note.trim(),
        at: new Date().toISOString(),
      });
      draft.unlockInternalNotes[unlockId] = notes;
      recordAudit(draft, actor, {
        moduleId: 'bookings',
        action: 'ADDED_UNLOCK_NOTE',
        resourceLabel: unlockId,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  getDisputeDetail(session: AdminSession | null, disputeId: string) {
    const caller = assertSessionAndPermission(session, 'bookings', 'view');
    const dispute = adminDb.read().disputes.find((d) => d.id === disputeId);
    if (!dispute) throw new Error('Dispute not found.');
    return {
      dispute,
      canEdit: hasAdminPermission(caller.role, 'bookings', 'edit'),
      canRefund: hasAdminPermission(caller.role, 'bookings', 'refund'),
    };
  },

  updateDispute(
    session: AdminSession | null,
    disputeId: string,
    patch: {
      status?: AdminDisputeItem['status'];
      note?: string;
      message?: string;
      resolutionNote?: string;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'bookings', 'edit');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const d = draft.disputes.find((item) => item.id === disputeId);
      if (!d) throw new Error('Dispute not found.');
      const prev = d.status;
      if (patch.status) {
        d.status = patch.status;
        if (patch.status === 'resolved' || patch.status === 'closed') {
          d.resolvedAt = nowIso;
          if (patch.resolutionNote?.trim()) d.resolutionNote = patch.resolutionNote.trim();
        }
      }
      if (patch.note?.trim()) {
        d.internalNotes.unshift({
          id: `dnote-${Date.now()}`,
          author: actor.admin.name,
          text: patch.note.trim(),
          at: nowIso,
        });
      }
      if (patch.message?.trim()) {
        d.communications.push({
          id: `dcomm-${Date.now()}`,
          actor: `${actor.admin.name} (Admin)`,
          message: patch.message.trim(),
          at: nowIso,
        });
      }
      recordAudit(draft, actor, {
        moduleId: 'bookings',
        action: 'UPDATED_DISPUTE',
        resourceLabel: disputeId,
        previousValue: prev,
        updatedValue: patch.status ?? 'note/communication added',
        result: 'success',
      });
    });
  },

  updateBookingStatus(
    session: AdminSession | null,
    bookingId: string,
    nextStatus: AdminBookingItem['bookingStatus'],
    note: string,
  ) {
    const actionNeeded: AdminAction = nextStatus === 'cancelled' ? 'refund' : 'edit';
    const actor = assertSessionAndPermission(session, 'bookings', actionNeeded);
    adminDb.update((draft) => {
      const b = draft.bookings.find((item) => item.id === bookingId);
      if (!b) throw new Error('Booking not found.');
      const prev = b.bookingStatus;
      b.bookingStatus = nextStatus;
      if (nextStatus === 'cancelled') b.paymentStatus = 'refunded';
      b.statusHistory.push({
        status: nextStatus,
        at: new Date().toISOString(),
        note: note.trim(),
      });
      recordAudit(draft, actor, {
        moduleId: 'bookings',
        action: `BOOKING_${nextStatus.toUpperCase()}`,
        resourceLabel: `${b.id} (${b.listingTitle})`,
        previousValue: prev,
        updatedValue: nextStatus,
        result: 'success',
      });
    });
  },

  // Finance: Transactions, Wallets & Payouts
  listFinanceData(session: AdminSession | null) {
    assertSessionAndPermission(session, 'transactions', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    return {
      transactions: rahi.transactions,
      payouts: adm.payouts,
    };
  },

  processPayoutDecision(
    session: AdminSession | null,
    payoutId: string,
    decision: 'completed' | 'failed',
    note: string,
  ) {
    const actor = assertSessionAndPermission(session, 'wallets', 'approve');
    adminDb.update((draft) => {
      const p = draft.payouts.find((item) => item.id === payoutId);
      if (!p) throw new Error('Payout not found.');
      const prev = p.status;
      p.status = decision;
      p.processedAt = new Date().toISOString();
      p.note = note.trim() || undefined;
      recordAudit(draft, actor, {
        moduleId: 'wallets',
        action: `PAYOUT_${decision.toUpperCase()}`,
        resourceLabel: `${p.id} (${p.providerName})`,
        previousValue: prev,
        updatedValue: decision,
        result: 'success',
      });
    });
  },

  recordWalletAdjustmentLedger(
    session: AdminSession | null,
    params: { userId: string; amountRupees: number; direction: 'credit' | 'debit'; reason: string },
  ): Transaction {
    const actor = assertSessionAndPermission(session, 'wallets', 'refund');
    if (params.reason.trim().length < 5) {
      throw new Error('Audit reason is mandatory for wallet ledger entries.');
    }
    const nowIso = new Date().toISOString();
    const tx: Transaction = {
      id: `tx-led-${Date.now()}`,
      userId: params.userId,
      purpose: 'referral_reward',
      listingId: '',
      listingTitle: `Ledger ${params.direction === 'credit' ? 'Credit' : 'Debit'}: ${params.reason.trim()}`,
      category: 'food',
      amountMinor: Math.round(Math.abs(params.amountRupees) * 100),
      currency: 'INR',
      method: 'wallet_mock',
      status: 'succeeded',
      receiptNumber: `RHI-LED-${Math.floor(10000 + Math.random() * 90000)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    mockDb.update((draft) => {
      draft.transactions.unshift(tx);
    });
    adminDb.update((draft) => {
      recordAudit(draft, actor, {
        moduleId: 'wallets',
        action: 'WALLET_LEDGER_ENTRY',
        resourceLabel: `${params.userId} (${params.direction} ₹${params.amountRupees})`,
        updatedValue: tx.receiptNumber,
        result: 'success',
      });
    });
    return tx;
  },

  // Referrals & Rewards Admin
  getReferralsAdminData(session: AdminSession | null) {
    assertSessionAndPermission(session, 'referrals', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const referrals: ReferralRecord[] = rahi.referrals ?? [];
    return {
      referrals,
      config: adm.referralConfig,
      suspiciousIds: adm.suspiciousReferralIds,
      rewardTransactions: rahi.transactions.filter((t) => t.purpose === 'referral_reward'),
    };
  },

  updateReferralConfig(
    session: AdminSession | null,
    nextConfig: ReferralCampaignConfig,
  ) {
    const actor = assertSessionAndPermission(session, 'referrals', 'edit');
    adminDb.update((draft) => {
      const prev = JSON.stringify(draft.referralConfig);
      draft.referralConfig = nextConfig;
      recordAudit(draft, actor, {
        moduleId: 'referrals',
        action: 'UPDATED_REFERRAL_CONFIG',
        resourceLabel: 'Referral Programme Rules',
        previousValue: prev,
        updatedValue: JSON.stringify(nextConfig),
        result: 'success',
      });
    });
  },

  // Extended Transactions, Wallets, Referrals, Reviews, Support & Reports
  getTransactionDetail(session: AdminSession | null, txId: string) {
    assertSessionAndPermission(session, 'transactions', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const tx = rahi.transactions.find((t) => t.id === txId || t.receiptNumber === txId);
    if (!tx) throw new Error('Transaction not found.');
    const user = rahi.users.find((u) => u.id === tx.userId);
    const listing = rahi.listings.find((l) => l.id === tx.listingId);
    const linkedBooking = (rahi.bookings ?? []).find((b) => b.transactionId === tx.id || b.id === tx.bookingId);
    const refundOverride = linkedBooking ? adm.unlockRefundOverrides[linkedBooking.id] : undefined;
    return {
      transaction: tx,
      effectiveStatus: refundOverride ? 'refunded' : tx.status,
      customerName: user?.name ?? 'Rahi Member',
      customerId: tx.userId,
      listingTitle: listing?.title ?? tx.listingTitle,
      linkedUnlockId: linkedBooking?.id,
      refundInfo: refundOverride,
      revenueClassification:
        tx.purpose === 'booking_payment'
          ? 'Customer Booking Payment (Split: Provider + Commission)'
          : tx.purpose === 'provider_settlement'
            ? 'Provider Settlement Payout'
            : tx.purpose === 'listing_publish' || tx.purpose === 'listing_edit'
              ? 'Raahi Listing Plan Revenue'
              : 'Promotional / Referral Credit (Non-Platform Revenue)',
    };
  },

  listWallets(session: AdminSession | null) {
    assertSessionAndPermission(session, 'wallets', 'view');
    const rahi = mockDb.read();
    return rahi.users.map((u, idx) => {
      const tx = rahi.transactions.filter((t) => t.userId === u.id);
      const promoCreditsMinor = tx
        .filter((t) => t.purpose === 'referral_reward' && t.status === 'succeeded')
        .reduce((s, t) => s + t.amountMinor, 0);
      const refundsMinor = tx
        .filter((t) => t.status === 'refunded')
        .reduce((s, t) => s + t.amountMinor, 0);
      const availableBalanceMinor = (idx === 0 ? 20000 : 5000) + refundsMinor;
      const isProvider = rahi.providers.some((p) => p.userId === u.id);
      return {
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        accountType: isProvider ? ('provider' as const) : ('customer' as const),
        availableBalanceMinor,
        promotionalBalanceMinor: promoCreditsMinor,
        txCount: tx.length,
        updatedAt: u.updatedAt,
      };
    });
  },

  getWalletDetail(session: AdminSession | null, userId: string) {
    const caller = assertSessionAndPermission(session, 'wallets', 'view');
    const wallet = this.listWallets(session).find((w) => w.id === userId);
    if (!wallet) throw new Error('Wallet account not found.');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const provider = rahi.providers.find((p) => p.userId === userId);
    const transactions = rahi.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const payouts = provider
      ? adm.payouts.filter((p) => p.providerId === provider.id)
      : [];
    return {
      wallet,
      providerId: provider?.id,
      transactions,
      payouts,
      canAdjust: hasAdminPermission(caller.role, 'wallets', 'refund'),
    };
  },

  getReferralDetail(session: AdminSession | null, referralId: string) {
    const caller = assertSessionAndPermission(session, 'referrals', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const referral = (rahi.referrals ?? []).find((r) => r.id === referralId);
    if (!referral) throw new Error('Referral record not found.');
    const referrer = rahi.users.find((u) => u.id === referral.referrerUserId);
    const referred = referral.referredUserId
      ? rahi.users.find((u) => u.id === referral.referredUserId)
      : undefined;
    const rewardTx = referral.walletTransactionId
      ? rahi.transactions.find((t) => t.id === referral.walletTransactionId)
      : undefined;
    return {
      referral,
      referrer: {
        id: referral.referrerUserId,
        name: referrer?.name ?? 'Rahi Member',
        avatarUrl: referrer?.avatarUrl,
      },
      referredUser: referred
        ? { id: referred.id, name: referred.name, avatarUrl: referred.avatarUrl }
        : null,
      rewardTx,
      flagged: adm.suspiciousReferralIds.includes(referral.id),
      config: adm.referralConfig,
      canEdit: hasAdminPermission(caller.role, 'referrals', 'edit'),
    };
  },

  toggleSuspiciousReferral(
    session: AdminSession | null,
    referralId: string,
    flagged: boolean,
    note: string,
  ) {
    const actor = assertSessionAndPermission(session, 'referrals', 'edit');
    adminDb.update((draft) => {
      draft.suspiciousReferralIds = flagged
        ? Array.from(new Set([...draft.suspiciousReferralIds, referralId]))
        : draft.suspiciousReferralIds.filter((id) => id !== referralId);
      recordAudit(draft, actor, {
        moduleId: 'referrals',
        action: flagged ? 'FLAGGED_REFERRAL' : 'CLEARED_REFERRAL_FLAG',
        resourceLabel: referralId,
        updatedValue: note.trim(),
        result: 'success',
      });
    });
  },

  // Reviews, Support, Reports, Notifications, Audit Logs, Settings
  listReviews(session: AdminSession | null) {
    assertSessionAndPermission(session, 'reviews', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    return rahi.providerReviews.map((rev) => {
      const provider = rahi.providers.find((p) => p.id === rev.providerId);
      const matchedCustomer = rahi.users.find(
        (u) => u.name.trim().toLowerCase() === rev.customerName.trim().toLowerCase(),
      );
      const state = adm.reviewModerationState[rev.id];
      return {
        ...rev,
        customerId: matchedCustomer?.id,
        providerName: provider?.displayName ?? 'Rahi Partner',
        moderationStatus: state?.status ?? (rev.reportedReason ? 'investigating' : 'published'),
        moderationHistory: state?.history ?? [],
      };
    });
  },

  getReviewDetail(session: AdminSession | null, reviewId: string) {
    const caller = assertSessionAndPermission(session, 'reviews', 'view');
    const rev = this.listReviews(session).find((r) => r.id === reviewId);
    if (!rev) throw new Error('Review not found.');
    return {
      review: rev,
      canModerate: hasAdminPermission(caller.role, 'reviews', 'suspend'),
    };
  },

  moderateReview(
    session: AdminSession | null,
    reviewId: string,
    action: 'dismiss' | 'remove' | 'hide' | 'restore' | 'investigate',
    reason: string,
  ) {
    const actor = assertSessionAndPermission(session, 'reviews', 'suspend');
    if (action === 'remove' && reason.trim().length < 4) {
      throw new Error('A clear policy reason is required to remove a review.');
    }
    mockDb.update((draft) => {
      if (action === 'remove') {
        draft.providerReviews = draft.providerReviews.filter((r) => r.id !== reviewId);
      } else if (action === 'dismiss' || action === 'restore') {
        const target = draft.providerReviews.find((r) => r.id === reviewId);
        if (target) target.reportedReason = undefined;
      }
    });
    adminDb.update((draft) => {
      const prev = draft.reviewModerationState[reviewId] ?? {
        status: 'published',
        history: [],
      };
      const nextStatus =
        action === 'remove'
          ? 'removed'
          : action === 'hide'
            ? 'hidden'
            : action === 'investigate'
              ? 'investigating'
              : 'published';
      prev.status = nextStatus;
      prev.note = reason.trim();
      prev.history.unshift({
        id: `revh-${Date.now()}`,
        kind: 'account',
        title: `Review ${action}`,
        detail: reason.trim() || `Marked ${nextStatus}`,
        actor: actor.admin.name,
        at: new Date().toISOString(),
      });
      draft.reviewModerationState[reviewId] = prev;
      recordAudit(draft, actor, {
        moduleId: 'reviews',
        action: `REVIEW_${action.toUpperCase()}`,
        resourceLabel: reviewId,
        updatedValue: reason.trim() || nextStatus,
        result: 'success',
      });
    });
  },

  listSupportTickets(session: AdminSession | null) {
    const caller = assertSessionAndPermission(session, 'support', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const canRevealCustomer = hasAdminPermission(caller.role, 'users', 'edit');
    const canRevealProvider = hasAdminPermission(caller.role, 'providers', 'edit');

    const mapCategory = (cat: string, subject: string): RaahiSupportCategory => {
      if (subject.toLowerCase().includes('otp') || subject.toLowerCase().includes('qr')) {
        return 'OTP or QR verification';
      }
      if (cat === 'payment') {
        return subject.toLowerCase().includes('unreachable')
          ? 'Provider unreachable'
          : 'Booking & payment';
      }
      if (cat === 'verification') return 'Identity verification';
      if (cat === 'safety') return 'Safety concern';
      return 'Account access';
    };

    const baseTickets: AdminExtraSupportTicket[] = rahi.supportRequests.map((s: SupportRequest) => ({
      id: s.id,
      userId: s.userId,
      userName: s.userName,
      userRole: rahi.providers.some((p) => p.userId === s.userId || p.id === s.userId)
        ? 'provider'
        : 'customer',
      subject: s.subject,
      issueCategory: mapCategory(s.category, s.subject),
      message: s.message,
      status: s.status,
      priority: 'medium',
      assignedTo: 'Unassigned',
      unread: s.status === 'open',
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      isPrototypeSample: false,
    }));

    const unified = [...adm.extraSupportTickets, ...baseTickets];
    const allTransactions = rahi.transactions;
    const allListings = rahi.listings;
    const allBookings = rahi.bookings ?? [];
    const allReports = [...adm.extraReports, ...rahi.reports];

    return unified
      .map((s) => {
        const meta = adm.ticketMeta[s.id] ?? {
          priority: s.priority,
          assignedTo: s.assignedTo,
          status: s.status,
          issueCategory: s.issueCategory,
          escalated: false,
          unread: s.unread,
          linkedListingId: s.linkedListingId,
          linkedProviderId: s.linkedProviderId,
          linkedTransactionId: s.linkedTransactionId,
          linkedUnlockId: s.linkedUnlockId,
          linkedReportId: s.linkedReportId,
          internalNotes: [],
          activityLog: [],
        };
        const replies = adm.supportReplies[s.id] ?? [];
        const userRecord = rahi.users.find((u) => u.id === s.userId);
        const providerRecord = rahi.providers.find(
          (p) => p.id === s.userId || p.userId === s.userId || p.id === meta.linkedProviderId,
        );
        const accountId = userRecord?.id ?? providerRecord?.id ?? s.userId;
        const canReveal = s.userRole === 'provider' ? canRevealProvider : canRevealCustomer;
        const rawPhone = userRecord?.phone ?? providerRecord?.contactPhone ?? '+91 98260 11234';
        const rawEmail = userRecord?.email ?? providerRecord?.contactEmail ?? 'member@rahi.in';

        const recentUnlocks = allBookings.filter(
          (b) => b.customerId === accountId || b.providerId === providerRecord?.id,
        );
        const relatedTransactions = allTransactions.filter(
          (t) =>
            t.userId === accountId ||
            t.id === meta.linkedTransactionId ||
            recentUnlocks.some((b) => b.transactionId === t.id),
        );
        const relatedListings = allListings.filter(
          (l) =>
            l.id === meta.linkedListingId ||
            l.providerId === providerRecord?.id ||
            recentUnlocks.some((b) => b.listingId === l.id),
        );
        const previousTickets = unified
          .filter((other) => other.id !== s.id && other.userId === s.userId)
          .map((o) => ({ id: o.id, subject: o.subject, status: adm.ticketMeta[o.id]?.status ?? o.status, createdAt: o.createdAt }));
        const linkedReport = allReports.find((r) => r.id === meta.linkedReportId) ?? null;

        const lastReply = replies[replies.length - 1];
        const lastMessagePreview = lastReply ? lastReply.message : s.message;
        const lastMessageAt = lastReply ? lastReply.at : s.updatedAt;

        const thread: AdminSupportThreadMessage[] = [
          {
            id: `${s.id}-initial`,
            senderRole: s.userRole,
            actor: s.userName,
            message: s.message,
            at: s.createdAt,
            attachmentName: s.attachments?.[0]?.name,
          },
          ...replies,
        ];

        return {
          ...s,
          issueCategory: meta.issueCategory ?? s.issueCategory,
          replies,
          thread,
          lastMessagePreview,
          lastMessageAt,
          meta: {
            ...meta,
            status: meta.status ?? s.status,
            priority: meta.priority ?? s.priority,
            assignedTo: meta.assignedTo ?? s.assignedTo,
            unread: meta.unread ?? s.unread,
            internalNotes: meta.internalNotes ?? [],
            activityLog: meta.activityLog ?? [],
          },
          accountSnapshot: {
            accountId,
            role: s.userRole,
            avatarUrl: userRecord?.avatarUrl ?? providerRecord?.avatarUrl,
            displayPhone: canReveal
              ? rawPhone
              : rawPhone
                ? `+91 ••••••${rawPhone.slice(-4)}`
                : 'Not provided',
            displayEmail: canReveal
              ? rawEmail
              : rawEmail
                ? `${rawEmail.slice(0, 2)}••••@${rawEmail.split('@')[1] ?? 'rahi.in'}`
                : 'Not provided',
            accountStatus:
              s.userRole === 'provider'
                ? (adm.providerStatusOverride[providerRecord?.id ?? ''] ?? 'active')
                : (adm.userAccountStatus[userRecord?.id ?? ''] ?? 'active'),
            verificationStatus: providerRecord?.verificationStatus ?? 'verified',
            walletBalanceMinor:
              relatedTransactions
                .filter((t) => t.status === 'succeeded' && t.purpose === 'referral_reward')
                .reduce((sum, t) => sum + t.amountMinor, 0) || 20000,
            profileRoute:
              s.userRole === 'provider' && providerRecord
                ? `/admin/providers/${providerRecord.id}`
                : `/admin/customers/${accountId}`,
          },
          recentUnlocks: recentUnlocks.slice(0, 4).map((b) => ({
            id: b.id,
            listingTitle: allListings.find((l) => l.id === b.listingId)?.title ?? b.listingTitle,
            grantedAt: b.createdAt,
          })),
          relatedTransactions: relatedTransactions.slice(0, 5),
          relatedListings: relatedListings.slice(0, 4),
          previousTickets,
          linkedReport,
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  },

  getSupportTicketDetail(session: AdminSession | null, ticketId: string) {
    const caller = assertSessionAndPermission(session, 'support', 'view');
    const all = this.listSupportTickets(session);
    const ticket = all.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('Support ticket not found.');
    return {
      ticket,
      canEdit: hasAdminPermission(caller.role, 'support', 'edit'),
      canModerate: hasAdminPermission(caller.role, 'reports', 'edit'),
      canRefund: hasAdminPermission(caller.role, 'bookings', 'refund'),
      agents: adminDb.read().admins.map((a) => ({ id: a.id, name: a.name, email: a.email })),
      availableTransactions: mockDb.read().transactions.slice(0, 12),
    };
  },

  sendSupportReply(
    session: AdminSession | null,
    ticketId: string,
    message: string,
    attachmentName?: string,
  ) {
    const actor = assertSessionAndPermission(session, 'support', 'edit');
    if (message.trim().length < 2) throw new Error('Reply cannot be empty.');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const list = draft.supportReplies[ticketId] ?? [];
      list.push({
        id: `srep-${Date.now()}`,
        senderRole: 'agent',
        actor: `${actor.admin.name} (${actor.role.name})`,
        message: message.trim(),
        at: nowIso,
        attachmentName,
      });
      draft.supportReplies[ticketId] = list;
      const meta = draft.ticketMeta[ticketId] ?? {
        priority: 'medium',
        assignedTo: actor.admin.name,
        status: 'in_progress',
        internalNotes: [],
        activityLog: [],
      };
      if (meta.status === 'open') meta.status = 'in_progress';
      meta.unread = false;
      meta.activityLog = meta.activityLog ?? [];
      meta.activityLog.unshift({
        id: `sa-${Date.now()}`,
        action: 'AGENT_REPLY',
        actor: actor.admin.name,
        note: `Sent public reply (${message.trim().slice(0, 60)})`,
        at: nowIso,
      });
      draft.ticketMeta[ticketId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'support',
        action: 'REPLIED_SUPPORT_TICKET',
        resourceLabel: ticketId,
        updatedValue: message.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  updateSupportTicket(
    session: AdminSession | null,
    ticketId: string,
    patch: {
      status?: SupportTicketStatus;
      assignedTo?: string;
      priority?: SupportPriority;
      issueCategory?: RaahiSupportCategory;
      escalated?: boolean;
      unread?: boolean;
      linkedTransactionId?: string;
      linkedReportId?: string;
      note?: string;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'support', 'edit');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const seedTicket = draft.extraSupportTickets.find((t) => t.id === ticketId);
      const existing = draft.ticketMeta[ticketId] ?? {
        priority: seedTicket?.priority ?? 'medium',
        assignedTo: seedTicket?.assignedTo ?? 'Unassigned',
        status: seedTicket?.status ?? 'open',
        issueCategory: seedTicket?.issueCategory,
        escalated: false,
        unread: seedTicket?.unread ?? false,
        linkedListingId: seedTicket?.linkedListingId,
        linkedProviderId: seedTicket?.linkedProviderId,
        linkedTransactionId: seedTicket?.linkedTransactionId,
        linkedUnlockId: seedTicket?.linkedUnlockId,
        linkedReportId: seedTicket?.linkedReportId,
        internalNotes: [],
        activityLog: [],
      };
      const changes: string[] = [];
      if (patch.status && patch.status !== existing.status) {
        existing.status = patch.status;
        changes.push(`Status -> ${patch.status.replace('_', ' ')}`);
      }
      if (patch.assignedTo !== undefined && patch.assignedTo !== existing.assignedTo) {
        existing.assignedTo = patch.assignedTo;
        changes.push(`Assigned to ${patch.assignedTo}`);
      }
      if (patch.priority && patch.priority !== existing.priority) {
        existing.priority = patch.priority;
        changes.push(`Priority -> ${patch.priority}`);
      }
      if (patch.issueCategory) {
        existing.issueCategory = patch.issueCategory;
        changes.push(`Category -> ${patch.issueCategory}`);
      }
      if (patch.escalated !== undefined) {
        existing.escalated = patch.escalated;
        changes.push(patch.escalated ? 'Escalated to senior team' : 'Cleared escalation');
      }
      if (patch.unread !== undefined) {
        existing.unread = patch.unread;
      }
      if (patch.linkedTransactionId !== undefined) {
        existing.linkedTransactionId = patch.linkedTransactionId;
        changes.push(`Linked transaction ${patch.linkedTransactionId}`);
      }
      if (patch.linkedReportId !== undefined) {
        existing.linkedReportId = patch.linkedReportId;
        changes.push(`Linked moderation report ${patch.linkedReportId}`);
      }
      if (patch.note?.trim()) {
        existing.internalNotes.unshift({
          id: `note-${Date.now()}`,
          author: actor.admin.name,
          text: patch.note.trim(),
          at: nowIso,
        });
        changes.push('Added private internal note');
      }
      if (changes.length > 0) {
        existing.activityLog = existing.activityLog ?? [];
        existing.activityLog.unshift({
          id: `sa-${Date.now()}`,
          action: 'TICKET_UPDATED',
          actor: actor.admin.name,
          note: changes.join(' · '),
          at: nowIso,
        });
        // Add subtle system line inside public thread ONLY for major lifecycle changes, NEVER private notes
        if (patch.status === 'resolved' || patch.status === 'open') {
          const thread = draft.supportReplies[ticketId] ?? [];
          thread.push({
            id: `sys-${Date.now()}`,
            senderRole: 'system',
            actor: 'System',
            message:
              patch.status === 'resolved'
                ? `Ticket marked resolved by ${actor.admin.name}.`
                : `Ticket reopened by ${actor.admin.name}.`,
            at: nowIso,
          });
          draft.supportReplies[ticketId] = thread;
        }
      }
      draft.ticketMeta[ticketId] = existing;
      if (changes.length > 0) {
        recordAudit(draft, actor, {
          moduleId: 'support',
          action: 'UPDATED_TICKET',
          resourceLabel: ticketId,
          updatedValue: changes.join(' · '),
          result: 'success',
        });
      }
    });
  },

  escalateSupportTicketToModeration(
    session: AdminSession | null,
    ticketId: string,
    payload: {
      targetType: Report['targetType'];
      targetId: string;
      targetLabel: string;
      reportCategory: RaahiReportCategory;
      reason: string;
      priority?: SupportPriority;
    },
  ): string {
    const actor = assertSessionAndPermission(session, 'support', 'edit');
    const allTickets = this.listSupportTickets(session);
    const ticket = allTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('Ticket not found.');

    // Avoid duplicate linked report if one already exists
    if (ticket.meta.linkedReportId) return ticket.meta.linkedReportId;

    const newReportId = `rep-${Date.now()}`;
    const nowIso = new Date().toISOString();

    adminDb.update((draft) => {
      draft.extraReports.unshift({
        id: newReportId,
        reporterId: ticket.userId,
        targetType: payload.targetType,
        targetId: payload.targetId,
        targetLabel: payload.targetLabel,
        reason: payload.reportCategory,
        details: payload.reason.trim(),
        status: 'open',
        createdAt: nowIso,
        isPrototypeSample: ticket.isPrototypeSample,
      });
      draft.reportMeta[newReportId] = {
        reportCategory: payload.reportCategory,
        priority: payload.priority ?? 'high',
        assignedTo: actor.admin.name,
        reportedUserId: ticket.accountSnapshot.role === 'provider' ? ticket.userId : ticket.meta.linkedProviderId,
        reportedListingId: ticket.meta.linkedListingId,
        relatedTransactionId: ticket.meta.linkedTransactionId,
        relatedUnlockId: ticket.meta.linkedUnlockId,
        linkedTicketId: ticketId,
        evidence: [
          {
            id: `ev-${Date.now()}`,
            label: `Escalated from support ticket ${ticketId}`,
            kind: 'document',
            excerpt: payload.reason.trim(),
          },
        ],
        timeline: [
          {
            id: `rt-${Date.now()}`,
            action: 'REPORT_CREATED_FROM_SUPPORT',
            actor: actor.admin.name,
            note: `Created from ${ticketId}: ${payload.reason.trim()}`,
            at: nowIso,
          },
        ],
        moderationActionsTaken: [],
      };
      const meta = draft.ticketMeta[ticketId] ?? {
        priority: ticket.meta.priority,
        assignedTo: ticket.meta.assignedTo,
        status: ticket.meta.status,
        internalNotes: [],
        activityLog: [],
      };
      meta.linkedReportId = newReportId;
      meta.escalated = true;
      meta.activityLog = meta.activityLog ?? [];
      meta.activityLog.unshift({
        id: `sa-${Date.now()}`,
        action: 'REFERRED_TO_MODERATION',
        actor: actor.admin.name,
        note: `Created moderation report ${newReportId} (${payload.reportCategory})`,
        at: nowIso,
      });
      draft.ticketMeta[ticketId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'support',
        action: 'REFERRED_TICKET_TO_MODERATION',
        resourceLabel: `${ticketId} -> ${newReportId}`,
        updatedValue: payload.reportCategory,
        result: 'success',
      });
    });

    return newReportId;
  },

  listNotificationTemplates(session: AdminSession | null): AdminNotificationTemplate[] {
    assertSessionAndPermission(session, 'notifications', 'view');
    return [
      {
        id: 'tpl-nearby-services',
        name: 'New nearby services',
        sourceKind: 'manual',
        eventTrigger: 'Manual promotional discovery push/in-app announcement',
        defaultAudience: 'all_customers',
        defaultChannel: 'in_app',
        title: 'Fresh home-cooked meals & rides added near you',
        body: 'Check newly verified local providers nearby on Raahi.',
        destination: '/app/food',
      },
      {
        id: 'tpl-listing-approved',
        name: 'Listing approved',
        sourceKind: 'automated',
        eventTrigger: 'Admin approves listing after review',
        defaultAudience: 'all_providers',
        defaultChannel: 'in_app',
        title: 'Your Raahi listing is live',
        body: 'Customers nearby can now discover and book your service directly.',
        destination: '/provider/services',
      },
      {
        id: 'tpl-listing-rejected',
        name: 'Listing rejected',
        sourceKind: 'automated',
        eventTrigger: 'Moderation declines or pauses listing',
        defaultAudience: 'specific_providers',
        defaultChannel: 'in_app',
        title: 'Action needed on your listing',
        body: 'Please review compliance feedback in Service Management and resubmit.',
        destination: '/provider/services',
      },
      {
        id: 'tpl-kyc-verified',
        name: 'Verification completed',
        sourceKind: 'automated',
        eventTrigger: 'All mandatory KYC documents approved',
        defaultAudience: 'verification',
        defaultChannel: 'in_app',
        title: 'Identity verification approved',
        body: 'Your provider profile now carries the Verified badge across Food, Ride & Stay.',
        destination: '/provider/account/documents',
      },
      {
        id: 'tpl-kyc-pending',
        name: 'Verification pending',
        sourceKind: 'automated',
        eventTrigger: 'KYC resubmission requested or missing docs',
        defaultAudience: 'verification',
        defaultChannel: 'in_app',
        title: 'Clearer document photo required for KYC',
        body: 'Re-upload a sharp scan in Documents & Verification to complete review.',
        destination: '/provider/account/documents',
      },
      {
        id: 'tpl-booking-confirmed',
        name: 'Booking confirmed',
        sourceKind: 'automated',
        eventTrigger: 'Customer completes booking payment',
        defaultAudience: 'all_customers',
        defaultChannel: 'in_app',
        title: 'Booking confirmed with OTP & QR',
        body: 'Your service booking is confirmed. View your verification OTP, QR code, and directions.',
        destination: '/app/bookings',
      },
      {
        id: 'tpl-wallet-credited',
        name: 'Wallet credited',
        sourceKind: 'automated',
        eventTrigger: 'Provider settlement or refund credited to wallet',
        defaultAudience: 'specific_customers',
        defaultChannel: 'in_app',
        title: 'Wallet balance updated',
        body: 'Your Raahi Wallet credit has been posted and is visible in transaction history.',
        destination: '/app/wallet',
      },
      {
        id: 'tpl-referral-reward',
        name: 'Referral reward received',
        sourceKind: 'automated',
        eventTrigger: 'Referred friend completes first eligible booking',
        defaultAudience: 'all_customers',
        defaultChannel: 'in_app',
        title: '₹100 referral reward credited',
        body: 'Your friend completed their first eligible booking on Raahi. Enjoy ₹100 in wallet credits.',
        destination: '/app/account/refer',
      },
      {
        id: 'tpl-support-reply',
        name: 'Support ticket reply',
        sourceKind: 'automated',
        eventTrigger: 'Support agent responds to an open ticket',
        defaultAudience: 'specific_customers',
        defaultChannel: 'in_app',
        title: 'Update on your Raahi support request',
        body: 'Our support team replied to your inquiry. Tap to view the message thread.',
        destination: '/app/account/support',
      },
      {
        id: 'tpl-security-alert',
        name: 'Account security alert',
        sourceKind: 'manual',
        eventTrigger: 'Safety/security broadcast or warning notice',
        defaultAudience: 'all',
        defaultChannel: 'in_app',
        title: 'Important account & safety reminder',
        body: 'Only complete bookings and OTP/QR service verification inside the official Raahi app.',
        destination: '/app/notifications',
      },
    ];
  },

  estimateNotificationRecipients(
    session: AdminSession | null,
    audience: AdminNotificationCampaign['audience'],
  ): { count: number; isPrototypeEstimate: boolean; basisNote: string } {
    assertSessionAndPermission(session, 'notifications', 'view');
    const rahi = mockDb.read();
    const customerCount = Math.max(rahi.users.length, 1);
    const providerCount = Math.max(rahi.providers.length, 1);

    if (audience === 'all' || audience === 'all_customers') {
      return {
        count: audience === 'all' ? 2250 : 1840,
        isPrototypeEstimate: true,
        basisNote: `${customerCount} live mock store customer(s) + prototype city cohort`,
      };
    }
    if (audience === 'all_providers' || audience === 'providers') {
      return {
        count: 410,
        isPrototypeEstimate: true,
        basisNote: `${providerCount} live mock store provider(s) + prototype partner cohort`,
      };
    }
    if (audience === 'food_providers' || audience === 'food') {
      return { count: 196, isPrototypeEstimate: true, basisNote: 'Food category partners cohort' };
    }
    if (audience === 'ride_providers' || audience === 'ride') {
      return { count: 132, isPrototypeEstimate: true, basisNote: 'Ride category partners cohort' };
    }
    if (audience === 'stay_providers' || audience === 'stay') {
      return { count: 82, isPrototypeEstimate: true, basisNote: 'Stay category partners cohort' };
    }
    if (audience === 'verification') {
      const pendingV = rahi.verificationRequests.filter((v) => v.status !== 'approved').length;
      return {
        count: pendingV + 18,
        isPrototypeEstimate: true,
        basisNote: `${pendingV} active KYC review record(s) + preview cohort`,
      };
    }
    if (audience === 'location') {
      return { count: 320, isPrototypeEstimate: true, basisNote: 'Location radius filter (requires geo-index backend)' };
    }
    return {
      count: 1,
      isPrototypeEstimate: false,
      basisNote: 'Targeted specific account selection',
    };
  },

  listNotificationCampaigns(session: AdminSession | null) {
    assertSessionAndPermission(session, 'notifications', 'view');
    return adminDb.read().notificationCampaigns;
  },

  sendNotificationCampaign(
    session: AdminSession | null,
    payload: {
      audience: AdminNotificationCampaign['audience'];
      audienceDetail?: string;
      channel?: AdminNotificationCampaign['channel'];
      destination?: string;
      templateId?: string;
      sourceKind?: 'manual' | 'automated';
      title: string;
      body: string;
      scheduledFor?: string;
    },
  ): AdminNotificationCampaign {
    const actor = assertSessionAndPermission(session, 'notifications', 'create');
    const estimate = this.estimateNotificationRecipients(session, payload.audience);
    const channel = payload.channel ?? 'in_app';
    const created: AdminNotificationCampaign = {
      id: `cmp-${Date.now()}`,
      audience: payload.audience,
      audienceDetail: payload.audienceDetail?.trim() || undefined,
      channel,
      destination: payload.destination?.trim() || undefined,
      templateId: payload.templateId,
      sourceKind: payload.sourceKind ?? 'manual',
      title: payload.title.trim(),
      body: payload.body.trim(),
      status: payload.scheduledFor ? 'scheduled' : 'sent',
      recipientCount: estimate.count,
      scheduledFor: payload.scheduledFor || undefined,
      createdAt: new Date().toISOString(),
      createdBy: actor.admin.name,
    };

    // Deliver into live local in-app store immediately when channel is 'in_app' & not scheduled
    if (channel === 'in_app' && !payload.scheduledFor) {
      mockDb.update((draft) => {
        draft.notifications.unshift({
          id: `notif-adm-${Date.now()}`,
          userId: 'usr-customer-1',
          targetRole:
            payload.audience.includes('provider') ? 'provider' : 'customer',
          type: 'promo',
          title: created.title,
          body: created.body,
          actionRoute: created.destination || '/app/notifications',
          isRead: false,
          createdAt: created.createdAt,
        });
      });
    }

    adminDb.update((draft) => {
      draft.notificationCampaigns.unshift(created);
      recordAudit(draft, actor, {
        moduleId: 'notifications',
        action: payload.scheduledFor ? 'SCHEDULED_NOTIFICATION' : 'SENT_BULK_NOTIFICATION',
        resourceLabel: `${created.title} (${created.audience})`,
        updatedValue: `Channel: ${channel}`,
        result: 'success',
      });
    });
    return created;
  },

  cancelNotificationCampaign(session: AdminSession | null, campaignId: string) {
    const actor = assertSessionAndPermission(session, 'notifications', 'edit');
    adminDb.update((draft) => {
      const target = draft.notificationCampaigns.find((c) => c.id === campaignId);
      if (target && target.status === 'scheduled') {
        target.status = 'cancelled';
        recordAudit(draft, actor, {
          moduleId: 'notifications',
          action: 'CANCELLED_SCHEDULED_NOTIFICATION',
          resourceLabel: target.title,
          result: 'success',
        });
      }
    });
  },

  listReports(session: AdminSession | null): Report[] {
    assertSessionAndPermission(session, 'reports', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    return [...adm.extraReports, ...rahi.reports];
  },

  listReportsEnriched(session: AdminSession | null) {
    assertSessionAndPermission(session, 'reports', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const allReports = [...adm.extraReports, ...rahi.reports];
    return allReports.map((r) => {
      const meta = adm.reportMeta[r.id];
      const reporter = rahi.users.find((u) => u.id === r.reporterId);
      return {
        ...r,
        reportCategory: (meta?.reportCategory ?? 'Other policy violations') as RaahiReportCategory,
        priority: meta?.priority ?? ('medium' as SupportPriority),
        assignedTo: meta?.assignedTo ?? 'Unassigned',
        reporterName: reporter?.name ?? 'Raahi Member',
        reportedListingId: meta?.reportedListingId ?? (r.targetType === 'listing' ? r.targetId : undefined),
        reportedUserId: meta?.reportedUserId ?? (r.targetType === 'user' ? r.targetId : undefined),
        relatedTransactionId: meta?.relatedTransactionId,
        linkedTicketId: meta?.linkedTicketId,
        evidenceCount: meta?.evidence?.length ?? 0,
        moderationActionsCount: meta?.moderationActionsTaken?.length ?? 0,
        isPrototypeSample: (r as AdminExtraReport).isPrototypeSample ?? false,
      };
    });
  },

  getReportDetail(session: AdminSession | null, reportId: string) {
    const caller = assertSessionAndPermission(session, 'reports', 'view');
    const rahi = mockDb.read();
    const adm = adminDb.read();
    const allReports: AdminExtraReport[] = [...adm.extraReports, ...rahi.reports];
    const report = allReports.find((r) => r.id === reportId);
    if (!report) throw new Error('Report not found.');

    const meta: AdminReportMeta = adm.reportMeta[reportId] ?? {
      reportCategory: 'Other policy violations',
      priority: 'medium',
      assignedTo: 'Unassigned',
      reportedListingId: report.targetType === 'listing' ? report.targetId : undefined,
      reportedUserId: report.targetType === 'user' ? report.targetId : undefined,
      evidence: [],
      timeline: [
        {
          id: `rt-base-${report.id}`,
          action: 'REPORT_SUBMITTED',
          actor: 'Reporter',
          note: report.details,
          at: report.createdAt,
        },
      ],
      moderationActionsTaken: [],
    };

    const canRevealCustomer = hasAdminPermission(caller.role, 'users', 'edit');
    const reporter = rahi.users.find((u) => u.id === report.reporterId);
    const associatedListing = rahi.listings.find(
      (l) => l.id === meta.reportedListingId || (report.targetType === 'listing' && l.id === report.targetId),
    );
    const reportedProvider = rahi.providers.find(
      (p) =>
        p.id === meta.reportedUserId ||
        p.userId === meta.reportedUserId ||
        p.id === associatedListing?.providerId,
    );
    const reportedUser = rahi.users.find(
      (u) => u.id === meta.reportedUserId || u.id === reportedProvider?.userId,
    );

    const relatedTransactions = rahi.transactions.filter(
      (t) =>
        t.id === meta.relatedTransactionId ||
        (associatedListing && t.listingId === associatedListing.id) ||
        (reportedUser && t.userId === reportedUser.id),
    );
    const previousIncidents = allReports.filter(
      (other) =>
        other.id !== report.id &&
        (other.targetId === report.targetId || other.reporterId === report.reporterId),
    );

    return {
      report,
      meta,
      notes: adm.reportNotes[reportId] ?? [],
      reporter: reporter
        ? {
            id: reporter.id,
            name: reporter.name,
            avatarUrl: reporter.avatarUrl,
            displayPhone: canRevealCustomer
              ? reporter.phone ?? 'Not provided'
              : reporter.phone
                ? `+91 ••••••${reporter.phone.slice(-4)}`
                : 'Not provided',
            profileRoute: `/admin/customers/${reporter.id}`,
          }
        : null,
      reportedEntityAccount: reportedProvider
        ? {
            kind: 'provider' as const,
            id: reportedProvider.id,
            name: reportedProvider.displayName,
            subtitle:
              reportedProvider.businessName ??
              reportedProvider.categories[0] ??
              'Provider',
            avatarUrl: reportedProvider.avatarUrl,
            status: adm.providerStatusOverride[reportedProvider.id] ?? 'active',
            profileRoute: `/admin/providers/${reportedProvider.id}`,
          }
        : reportedUser
          ? {
              kind: 'customer' as const,
              id: reportedUser.id,
              name: reportedUser.name,
              subtitle: 'Customer Account',
              avatarUrl: reportedUser.avatarUrl,
              status: adm.userAccountStatus[reportedUser.id] ?? 'active',
              profileRoute: `/admin/customers/${reportedUser.id}`,
            }
          : null,
      associatedListing: associatedListing
        ? {
            ...associatedListing,
            effectiveStatus: adm.listingStatusOverride[associatedListing.id] ?? associatedListing.status,
          }
        : null,
      relatedTransactions: relatedTransactions.slice(0, 5),
      previousIncidents,
      agents: adm.admins.map((a) => ({ id: a.id, name: a.name })),
      canResolve: hasAdminPermission(caller.role, 'reports', 'approve'),
      canEdit: hasAdminPermission(caller.role, 'reports', 'edit'),
      canModerateUsers: hasAdminPermission(caller.role, 'users', 'suspend'),
      canModerateListings: hasAdminPermission(caller.role, 'listings', 'edit'),
    };
  },

  addReportNote(session: AdminSession | null, reportId: string, note: string) {
    const actor = assertSessionAndPermission(session, 'reports', 'edit');
    if (note.trim().length < 3) throw new Error('Note cannot be empty.');
    const nowIso = new Date().toISOString();
    adminDb.update((draft) => {
      const notes = draft.reportNotes[reportId] ?? [];
      notes.unshift({
        id: `repn-${Date.now()}`,
        author: actor.admin.name,
        text: note.trim(),
        at: nowIso,
      });
      draft.reportNotes[reportId] = notes;
      const meta = draft.reportMeta[reportId] ?? {
        reportCategory: 'Other policy violations',
        priority: 'medium',
        assignedTo: actor.admin.name,
        evidence: [],
        timeline: [],
        moderationActionsTaken: [],
      };
      meta.timeline.unshift({
        id: `rt-${Date.now()}`,
        action: 'INVESTIGATION_NOTE',
        actor: actor.admin.name,
        note: note.trim(),
        at: nowIso,
      });
      draft.reportMeta[reportId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'reports',
        action: 'ADDED_REPORT_NOTE',
        resourceLabel: reportId,
        updatedValue: note.trim().slice(0, 80),
        result: 'success',
      });
    });
  },

  updateReportInvestigation(
    session: AdminSession | null,
    reportId: string,
    payload: {
      assignedTo?: string;
      priority?: SupportPriority;
      moderationAction?:
        | 'request_info'
        | 'issue_warning'
        | 'hide_review'
        | 'pause_listing'
        | 'request_reverification'
        | 'restrict_account'
        | 'suspend_account'
        | 'block_account';
      reason?: string;
      notifyAffectedUser?: boolean;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'reports', 'edit');
    const nowIso = new Date().toISOString();
    const rahiSnapshot = mockDb.read();
    const admSnapshot = adminDb.read();
    const report = [...admSnapshot.extraReports, ...rahiSnapshot.reports].find(
      (r) => r.id === reportId,
    );
    if (!report) throw new Error('Report not found.');

    const metaSnap = admSnapshot.reportMeta[reportId];

    // Permission checks for restrictive moderation actions
    if (
      payload.moderationAction &&
      ['restrict_account', 'suspend_account', 'block_account'].includes(payload.moderationAction) &&
      !hasAdminPermission(actor.role, 'users', 'suspend')
    ) {
      throw new Error('FORBIDDEN: Account restriction requires user/provider suspension permission.');
    }

    if (payload.moderationAction === 'pause_listing') {
      assertSessionAndPermission(session, 'listings', 'edit');
    }

    // Apply entity-level effects cleanly while keeping evidence preserved
    if (payload.moderationAction === 'pause_listing') {
      const targetListingId = metaSnap?.reportedListingId ?? (report.targetType === 'listing' ? report.targetId : undefined);
      if (targetListingId) {
        adminDb.update((draft) => {
          draft.listingStatusOverride[targetListingId] = 'paused';
        });
      }
    }

    if (
      payload.moderationAction &&
      ['restrict_account', 'suspend_account', 'block_account'].includes(payload.moderationAction)
    ) {
      const nextStatus: CustomerAccountStatus =
        payload.moderationAction === 'block_account' ? 'blocked' : 'suspended';
      const targetUserId = metaSnap?.reportedUserId ?? (report.targetType === 'user' ? report.targetId : undefined);
      if (targetUserId) {
        adminDb.update((draft) => {
          if (targetUserId.startsWith('prv-')) {
            draft.providerStatusOverride[targetUserId] = nextStatus;
            draft.providerSuspensionReason[targetUserId] = payload.reason?.trim() || 'Moderation investigation action';
          } else {
            draft.userAccountStatus[targetUserId] = nextStatus;
            draft.userSuspensionReason[targetUserId] = payload.reason?.trim() || 'Moderation investigation action';
          }
        });
      }
    }

    const actionLabels: Record<NonNullable<typeof payload.moderationAction>, string> = {
      request_info: 'Requested additional information',
      issue_warning: 'Issued policy warning',
      hide_review: 'Hidden flagged review content',
      pause_listing: 'Paused associated service listing',
      request_reverification: 'Requested identity re-verification',
      restrict_account: 'Temporarily restricted account',
      suspend_account: 'Suspended account',
      block_account: 'Blocked account permanently',
    };

    adminDb.update((draft) => {
      const meta = draft.reportMeta[reportId] ?? {
        reportCategory: 'Other policy violations',
        priority: 'medium',
        assignedTo: 'Unassigned',
        evidence: [],
        timeline: [],
        moderationActionsTaken: [],
      };
      if (payload.assignedTo) {
        meta.assignedTo = payload.assignedTo;
        meta.timeline.unshift({
          id: `rt-${Date.now()}`,
          action: 'ASSIGNED_INVESTIGATOR',
          actor: actor.admin.name,
          note: `Assigned investigator: ${payload.assignedTo}`,
          at: nowIso,
        });
      }
      if (payload.priority) {
        meta.priority = payload.priority;
      }
      if (payload.moderationAction) {
        const label = actionLabels[payload.moderationAction];
        meta.moderationActionsTaken.unshift({
          id: `ma-${Date.now()}`,
          action: label,
          actor: actor.admin.name,
          reason: payload.reason?.trim() || 'Action recorded by investigator',
          at: nowIso,
        });
        meta.timeline.unshift({
          id: `rt-${Date.now() + 1}`,
          action: payload.moderationAction.toUpperCase(),
          actor: actor.admin.name,
          note: `${label}${payload.reason?.trim() ? ` — ${payload.reason.trim()}` : ''}`,
          at: nowIso,
        });
        // Update status to 'reviewing' if still 'open'
        const extraMatch = draft.extraReports.find((r) => r.id === reportId);
        if (extraMatch && extraMatch.status === 'open') extraMatch.status = 'reviewing';
      }
      draft.reportMeta[reportId] = meta;

      recordAudit(draft, actor, {
        moduleId: 'reports',
        action: payload.moderationAction ? `MODERATION_${payload.moderationAction.toUpperCase()}` : 'UPDATED_REPORT',
        resourceLabel: reportId,
        updatedValue: payload.reason?.trim() || payload.assignedTo || 'updated',
        result: 'success',
      });
    });

    // Optional connected notification sent through supported In-App channel
    if (payload.moderationAction && payload.notifyAffectedUser) {
      mockDb.update((draft) => {
        draft.notifications.unshift({
          id: `notif-mod-${Date.now()}`,
          userId: report.reporterId || 'usr-customer-1',
          targetRole: 'customer',
          type: 'support_update',
          title: 'Moderation update on your Raahi report',
          body: `${actionLabels[payload.moderationAction!]} (${report.targetLabel}).`,
          actionRoute: '/app/notifications',
          isRead: false,
          createdAt: nowIso,
        });
      });
    }
  },

  resolveReport(
    session: AdminSession | null,
    reportId: string,
    status: Report['status'],
    note: string,
  ) {
    const actor = assertSessionAndPermission(session, 'reports', 'approve');
    const nowIso = new Date().toISOString();
    mockDb.update((draft) => {
      const r = draft.reports.find((item) => item.id === reportId);
      if (r) {
        r.status = status;
        r.adminNote = note.trim();
        r.resolvedAt = nowIso;
      }
    });
    adminDb.update((draft) => {
      const er = draft.extraReports.find((item) => item.id === reportId);
      if (er) {
        er.status = status;
        er.adminNote = note.trim();
        er.resolvedAt = nowIso;
      }
      const meta = draft.reportMeta[reportId] ?? {
        reportCategory: 'Other policy violations',
        priority: 'medium',
        assignedTo: actor.admin.name,
        evidence: [],
        timeline: [],
        moderationActionsTaken: [],
      };
      meta.timeline.unshift({
        id: `rt-${Date.now()}`,
        action: `REPORT_${status.toUpperCase()}`,
        actor: actor.admin.name,
        note: note.trim(),
        at: nowIso,
      });
      draft.reportMeta[reportId] = meta;
      recordAudit(draft, actor, {
        moduleId: 'reports',
        action: `REPORT_${status.toUpperCase()}`,
        resourceLabel: reportId,
        updatedValue: note.trim(),
        result: 'success',
      });
    });
  },

  listAuditLogs(session: AdminSession | null): AdminAuditLog[] {
    assertSessionAndPermission(session, 'audit_logs', 'view');
    return adminDb.read().auditLogs;
  },

  listAllBookingsAndSettlements(session: AdminSession | null) {
    assertSessionAndPermission(session, 'bookings', 'view');
    const rahi = mockDb.read();
    const bookings = (rahi.bookings ?? []).map((b) => {
      const cust = rahi.users.find((u) => u.id === b.customerId);
      const prov = rahi.providers.find((p) => p.id === b.providerId);
      return {
        ...b,
        customerName: cust?.name ?? 'Rahi Customer',
        customerAvatar: cust?.avatarUrl,
        providerName: prov?.displayName ?? 'Rahi Provider',
        providerAvatar: prov?.avatarUrl,
      };
    });
    const settlements = (rahi.settlements ?? []).map((s) => {
      const prov = rahi.providers.find((p) => p.id === s.providerId);
      return {
        ...s,
        providerName: prov?.displayName ?? 'Rahi Provider',
      };
    });
    return {
      bookings,
      settlements,
      summary: {
        totalBookings: bookings.length,
        grossBookingValueMinor: bookings
          .filter((b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled')
          .reduce((sum, b) => sum + b.totalPayableMinor, 0),
        commissionRevenueMinor: bookings
          .filter((b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled')
          .reduce((sum, b) => sum + b.platformFeeMinor, 0),
        pendingSettlementsMinor: settlements
          .filter((s) => s.status === 'pending')
          .reduce((sum, s) => sum + s.netEarningMinor, 0),
        completedBookings: bookings.filter((b) => b.bookingStatus === 'completed').length,
        cancelledBookings: bookings.filter((b) => b.bookingStatus === 'cancelled').length,
      },
    };
  },

  releaseSettlementAdmin(session: AdminSession | null, bookingId: string) {
    const actor = assertSessionAndPermission(session, 'bookings', 'edit');
    const rahi = mockDb.read();
    const target = (rahi.bookings ?? []).find((b) => b.id === bookingId);
    if (!target) throw new Error('Booking not found.');
    if (target.settlementStatus === 'settled') {
      throw new Error('ALREADY_SETTLED: Settlement has already been released.');
    }
    if (target.bookingStatus === 'cancelled' || target.paymentStatus === 'refunded') {
      throw new Error('Cancelled or refunded bookings cannot be settled.');
    }
    const now = new Date().toISOString();
    mockDb.update((draft) => {
      const booking = draft.bookings.find((b) => b.id === bookingId);
      if (!booking) return;
      booking.settlementStatus = 'settled';
      booking.settledAt = now;
      booking.updatedAt = now;
      const stl = draft.settlements.find((s) => s.bookingId === bookingId);
      if (stl) {
        stl.status = 'settled';
        stl.settledAt = now;
        stl.note = `Settled by ${actor.admin.name}`;
      }
      booking.timeline.push({
        status: 'settled',
        label: 'Settlement released by Admin',
        at: now,
        actor: actor.admin.name,
      });
    });
    adminDb.update((draft) => {
      recordAudit(draft, actor, {
        moduleId: 'bookings',
        action: 'RELEASED_SETTLEMENT',
        resourceLabel: `${target.bookingCode} (${target.id})`,
        updatedValue: `₹${Math.round(target.providerEarningMinor / 100)}`,
        result: 'success',
      });
    });
  },

  getSettings(session: AdminSession | null) {
    assertSessionAndPermission(session, 'settings', 'view');
    const appSettings = mockDb.read().appSettings;
    return {
      appSettings,
      commissionConfig: appSettings.commissionConfig,
      commissions: adminDb.read().platformCommissionPercent,
      cancellationPolicy: adminDb.read().cancellationPolicyText,
      maintenanceMode: adminDb.read().maintenanceMode,
    };
  },

  updateCommissionRuleAdmin(
    session: AdminSession | null,
    category: ServiceCategory,
    patch: { percentage: number; activationDate: string; status: 'active' | 'paused' },
  ) {
    const actor = assertSessionAndPermission(session, 'settings', 'edit');
    const pct = Number(patch.percentage);
    if (Number.isNaN(pct) || pct < 0 || pct > 50) {
      throw new Error('Commission percentage must be between 0% and 50%.');
    }
    const now = new Date().toISOString();
    mockDb.update((draft) => {
      const cfg = draft.appSettings.commissionConfig ?? {
        food: { category: 'food', percentage: 10, activationDate: now, status: 'active', updatedAt: now },
        ride: { category: 'ride', percentage: 12, activationDate: now, status: 'active', updatedAt: now },
        stay: { category: 'stay', percentage: 8, activationDate: now, status: 'active', updatedAt: now },
      };
      cfg[category] = {
        category,
        percentage: Math.round(pct * 100) / 100,
        activationDate: patch.activationDate || now,
        status: patch.status,
        updatedAt: now,
        updatedBy: actor.admin.name,
      };
      draft.appSettings.commissionConfig = cfg;
    });
    adminDb.update((draft) => {
      draft.platformCommissionPercent[category] = pct;
      recordAudit(draft, actor, {
        moduleId: 'settings',
        action: `UPDATED_${category.toUpperCase()}_COMMISSION`,
        resourceLabel: `${category} commission`,
        updatedValue: `${pct}% (${patch.status})`,
        result: 'success',
      });
    });
  },

  updateSettings(
    session: AdminSession | null,
    patch: {
      platformTaxPercentage?: number;
      foodCommissionPct?: number;
      rideCommissionPct?: number;
      stayCommissionPct?: number;
      cancellationPolicy?: string;
      maintenanceMode?: boolean;
    },
  ) {
    const actor = assertSessionAndPermission(session, 'settings', 'edit');
    if (
      patch.platformTaxPercentage !== undefined ||
      patch.foodCommissionPct !== undefined ||
      patch.rideCommissionPct !== undefined ||
      patch.stayCommissionPct !== undefined
    ) {
      const now = new Date().toISOString();
      mockDb.update((draft) => {
        if (patch.platformTaxPercentage !== undefined) {
          draft.appSettings.platformTaxPercentage = Math.max(0, Math.min(30, patch.platformTaxPercentage));
        }
        if (draft.appSettings.commissionConfig) {
          if (patch.foodCommissionPct !== undefined) {
            draft.appSettings.commissionConfig.food.percentage = patch.foodCommissionPct;
            draft.appSettings.commissionConfig.food.updatedAt = now;
          }
          if (patch.rideCommissionPct !== undefined) {
            draft.appSettings.commissionConfig.ride.percentage = patch.rideCommissionPct;
            draft.appSettings.commissionConfig.ride.updatedAt = now;
          }
          if (patch.stayCommissionPct !== undefined) {
            draft.appSettings.commissionConfig.stay.percentage = patch.stayCommissionPct;
            draft.appSettings.commissionConfig.stay.updatedAt = now;
          }
        }
      });
    }
    adminDb.update((draft) => {
      if (patch.foodCommissionPct !== undefined) draft.platformCommissionPercent.food = patch.foodCommissionPct;
      if (patch.rideCommissionPct !== undefined) draft.platformCommissionPercent.ride = patch.rideCommissionPct;
      if (patch.stayCommissionPct !== undefined) draft.platformCommissionPercent.stay = patch.stayCommissionPct;
      if (patch.cancellationPolicy !== undefined) draft.cancellationPolicyText = patch.cancellationPolicy;
      if (patch.maintenanceMode !== undefined) draft.maintenanceMode = patch.maintenanceMode;
      recordAudit(draft, actor, {
        moduleId: 'settings',
        action: 'UPDATED_PLATFORM_SETTINGS',
        resourceLabel: 'General & Commission Config',
        result: 'success',
      });
    });
  },
};
