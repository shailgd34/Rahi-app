import type { ExportScreenSpec } from './ExportFrameSlot';
import {
  CUSTOMER_USER,
  FRESH_PROVIDER_USER,
  PROVIDER_USER,
  createBaseMockDb,
  createVerificationMockDb,
} from './exportDbFixtures';
import type { CapturedPhoto } from '@/components/shared/CameraCapture';
import { CameraCapture } from '@/components/shared/CameraCapture';
import { ProviderDashboardPage } from '@/features/providers/ProviderDashboardPage';
import { ProviderVerificationPage } from '@/features/verification/ProviderVerificationPage';
import { ProviderListingsPage } from '@/features/listings/ProviderListingsPage';
import { AddServiceCategoryPage } from '@/features/provider-services/AddServiceCategoryPage';
import { FoodWizardPage } from '@/features/provider-services/FoodWizardPage';
import { RideWizardPage } from '@/features/provider-services/RideWizardPage';
import { StayWizardPage } from '@/features/provider-services/StayWizardPage';
import { ManageServicePage } from '@/features/provider-services/ManageServicePage';
import { ServiceAvailabilityPage } from '@/features/provider-services/ServiceAvailabilityPage';
import { ServiceEditRouterPage } from '@/features/provider-services/ServiceEditRouterPage';
import { ServiceRenewPage } from '@/features/provider-services/ServiceRenewPage';
import { ServiceAnalyticsPage } from '@/features/provider-services/ServiceAnalyticsPage';
import { ServicePreviewPage } from '@/features/provider-services/ServicePreviewPage';
import { ProviderCheckoutPage } from '@/features/provider-services/ProviderCheckoutPage';
import { ProviderAccountPage } from '@/features/provider-account/ProviderAccountPage';
import { ProviderDocumentsPage } from '@/features/provider-account/ProviderDocumentsPage';
import { ProviderVehiclesPage } from '@/features/provider-account/ProviderVehiclesPage';
import { ProviderReviewsPage } from '@/features/provider-account/ProviderReviewsPage';
import { AdminPage } from '@/features/admin/AdminPage';
import { CustomerHomePage } from '@/features/discovery/CustomerHomePage';
import { CategoryDiscoveryPage } from '@/features/discovery/CategoryDiscoveryPage';
import { ListingDetailPage } from '@/features/listings/ListingDetailPage';
import { CheckoutPage } from '@/features/payments/CheckoutPage';
import { MessagesPage } from '@/features/messaging/MessagesPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { ProfilePage } from '@/features/profile/ProfileAndSettingsPages';
import { ManageDevicesPage, DeleteAccountPage } from '@/features/account/PrivacySecurityPages';
import { PaymentDetailsPage } from '@/features/account/PaymentDetailsPage';
import { SavedAddressesPage } from '@/features/account/SavedAddressesPage';
import { HelpSupportPage } from '@/features/account/HelpSupportPages';
import { DesignSystemPage } from '@/design-system/DesignSystemPage';
import { Button } from '@/components/ui/Button';
import {
  OtpInput,
  PhoneField,
  SearchInput,
  TextField,
} from '@/components/ui/Input';
import {
  CheckboxField,
  FilterChip,
  RadioCards,
  SelectField,
  SwitchField,
} from '@/components/ui/Controls';
import { DatePicker } from '@/components/ui/DatePicker';
import {
  ProgressStepper,
  StatusIndicator,
  VerificationBadge,
} from '@/components/ui/Feedback';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';

const authCustomerPreset = {
  currentUser: CUSTOMER_USER,
  isAuthenticated: true,
  onboardingCompleted: true,
  languageSelected: true,
  intendedRole: 'customer' as const,
};

const authProviderPreset = {
  currentUser: PROVIDER_USER,
  isAuthenticated: true,
  onboardingCompleted: true,
  languageSelected: true,
  intendedRole: 'provider' as const,
};

const authFreshProviderPreset = {
  currentUser: FRESH_PROVIDER_USER,
  isAuthenticated: true,
  onboardingCompleted: true,
  languageSelected: true,
  intendedRole: 'provider' as const,
};

const authAdminPreset = {
  currentUser: CUSTOMER_USER,
  isAuthenticated: true,
  isAdminAuthenticated: true,
  onboardingCompleted: true,
  languageSelected: true,
};

const SAMPLE_CAPTURED_PHOTOS: CapturedPhoto[] = [
  {
    id: 'cap-food-1',
    dataUrl: '/assets/food/food-thali.jpg',
    label: 'Thali Cover',
    capturedAt: '2026-12-17T09:15:00.000Z',
    source: 'simulated_camera_demo',
  },
  {
    id: 'cap-food-2',
    dataUrl: '/assets/food/food-south.jpg',
    label: 'Closeup',
    capturedAt: '2026-12-17T09:16:00.000Z',
    source: 'simulated_camera_demo',
  },
];

const SAMPLE_RIDE_PHOTOS: CapturedPhoto[] = [
  {
    id: 'cap-ride-1',
    dataUrl: '/assets/rides/ride-sedan.jpg',
    label: 'Sedan Exterior',
    capturedAt: '2026-12-17T09:18:00.000Z',
    source: 'simulated_camera_demo',
  },
];

const SAMPLE_STAY_PHOTOS: CapturedPhoto[] = [
  {
    id: 'cap-stay-1',
    dataUrl: '/assets/stays/stay-room.jpg',
    label: 'Main Room',
    capturedAt: '2026-12-17T09:20:00.000Z',
    source: 'simulated_camera_demo',
  },
];

const FRESH_PROVIDER_DB = createBaseMockDb((draft) => {
  draft.providers.push({
    id: 'prv-fresh',
    userId: 'usr-provider-fresh',
    displayName: 'Kavita Verma',
    providerType: 'individual',
    bio: 'New Rahi partner from Vijay Nagar, Indore.',
    city: 'Indore',
    countryCode: 'IN',
    categories: ['food'],
    verificationStatus: 'pending',
    categoryVerification: { food: 'pending', ride: 'unverified', stay: 'unverified' },
    contactPhone: '9826099001',
    preferredContactMethods: ['chat', 'phone'],
    ratingAverage: 0,
    reviewCount: 0,
    completedConnections: 0,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
  });
});

export const PROVIDER_AND_STATES_SCREENS: ExportScreenSpec[] = [
  // -------------------------------------------------------------------------
  // 10 — Provider Experience
  // -------------------------------------------------------------------------
  {
    id: 'PRV-01',
    group: '10 — Provider Experience',
    name: 'Provider Dashboard (First-Time Empty)',
    route: '/provider',
    stateLabel: 'Empty + Verification Pending',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authFreshProviderPreset },
    mockDb: FRESH_PROVIDER_DB,
    render: () => <ProviderDashboardPage />,
  },
  {
    id: 'PRV-02',
    group: '10 — Provider Experience',
    name: 'Provider Dashboard (Populated)',
    route: '/provider',
    stateLabel: 'Active Services + Stats',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderDashboardPage />,
  },
  {
    id: 'PRV-03',
    group: '10 — Provider Experience',
    name: 'Verification — Step 1: Personal Info & Selfie',
    route: '/provider/verification',
    stateLabel: 'Step 1 Personal',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-04',
    group: '10 — Provider Experience',
    name: 'Verification — Step 2: Authorised Identity & Docs',
    route: '/provider/verification/identity',
    stateLabel: 'Step 2 Identity',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-05',
    group: '10 — Provider Experience',
    name: 'Verification Status — Not Verified',
    route: '/provider/verification/status',
    stateLabel: 'unverified',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    mockDb: createVerificationMockDb('unverified'),
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-06',
    group: '10 — Provider Experience',
    name: 'Verification Status — Pending / Under Review',
    route: '/provider/verification/status',
    stateLabel: 'pending',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    mockDb: createVerificationMockDb('pending'),
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-07',
    group: '10 — Provider Experience',
    name: 'Verification Status — Additional Info Required',
    route: '/provider/verification/status',
    stateLabel: 'info_required',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    mockDb: createVerificationMockDb('info_required'),
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-08',
    group: '10 — Provider Experience',
    name: 'Verification Status — Approved / Verified',
    route: '/provider/verification/status',
    stateLabel: 'approved',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    mockDb: createVerificationMockDb('approved'),
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-09',
    group: '10 — Provider Experience',
    name: 'Verification Status — Rejected',
    route: '/provider/verification/status',
    stateLabel: 'rejected',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    mockDb: createVerificationMockDb('rejected'),
    render: () => <ProviderVerificationPage />,
  },
  {
    id: 'PRV-10',
    group: '10 — Provider Experience',
    name: 'My Services — Populated List',
    route: '/provider/services',
    stateLabel: 'Populated List',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderListingsPage exportViewMode="populated" />,
  },
  {
    id: 'PRV-11',
    group: '10 — Provider Experience',
    name: 'My Services — Empty State',
    route: '/provider/services',
    stateLabel: 'Empty State',
    layout: 'provider',
    storePreset: { auth: authFreshProviderPreset },
    mockDb: FRESH_PROVIDER_DB,
    render: () => <ProviderListingsPage exportViewMode="empty" />,
  },
  {
    id: 'PRV-12',
    group: '10 — Provider Experience',
    name: 'Manage Service Dashboard (Food)',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Active Service',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage />,
  },
  {
    id: 'PRV-13',
    group: '10 — Provider Experience',
    name: 'Service Availability Page',
    route: '/provider/services/lst-food-1/availability',
    routePattern: '/provider/services/:id/availability',
    stateLabel: 'Free Stock Update',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ServiceAvailabilityPage />,
  },
  {
    id: 'PRV-14',
    group: '10 — Provider Experience',
    name: 'Edit Active Service Form',
    route: '/provider/services/lst-food-1/edit',
    routePattern: '/provider/services/:id/edit',
    stateLabel: 'Paid Edit Mode',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ServiceEditRouterPage />,
  },
  {
    id: 'PRV-15',
    group: '10 — Provider Experience',
    name: 'Renew Listing Plan',
    route: '/provider/services/lst-stay-expired/renew',
    routePattern: '/provider/services/:id/renew',
    stateLabel: 'Renewal Summary',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ServiceRenewPage />,
  },
  {
    id: 'PRV-16',
    group: '10 — Provider Experience',
    name: 'Service Performance Analytics',
    route: '/provider/services/lst-food-1/analytics',
    routePattern: '/provider/services/:id/analytics',
    stateLabel: 'Views & Unlocks',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ServiceAnalyticsPage />,
  },
  {
    id: 'PRV-17',
    group: '10 — Provider Experience',
    name: 'Full Customer Listing Preview',
    route: '/provider/services/lst-food-1/preview',
    routePattern: '/provider/services/:id/preview',
    stateLabel: 'Pre-Publish Preview',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ServicePreviewPage />,
  },
  {
    id: 'PRV-18',
    group: '10 — Provider Experience',
    name: 'Provider Listing Checkout (₹50)',
    route: '/provider/checkout/lst-food-1',
    routePattern: '/provider/checkout/:id',
    stateLabel: 'Payment Methods',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderCheckoutPage exportViewState="select" />,
  },
  {
    id: 'PRV-19',
    group: '10 — Provider Experience',
    name: 'Publication Success (Service Live!)',
    route: '/provider/checkout/lst-food-1',
    routePattern: '/provider/checkout/:id',
    stateLabel: 'Live Published',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <ProviderCheckoutPage exportViewState="success" exportPublishedStatus="active" />
    ),
  },
  {
    id: 'PRV-20',
    group: '10 — Provider Experience',
    name: 'Publication Submitted (Under Review)',
    route: '/provider/checkout/lst-food-1',
    routePattern: '/provider/checkout/:id',
    stateLabel: 'Pending Approval',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <ProviderCheckoutPage exportViewState="success" exportPublishedStatus="pending_review" />
    ),
  },
  {
    id: 'PRV-21',
    group: '10 — Provider Experience',
    name: 'Provider Account Hub',
    route: '/provider/account',
    stateLabel: 'Provider Account',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderAccountPage />,
  },
  {
    id: 'PRV-22',
    group: '10 — Provider Experience',
    name: 'Provider Documents & Compliance',
    route: '/provider/account/documents',
    stateLabel: 'Uploaded Docs',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderDocumentsPage />,
  },
  {
    id: 'PRV-23',
    group: '10 — Provider Experience',
    name: 'Provider Saved Vehicles',
    route: '/provider/account/vehicles',
    stateLabel: 'Ride Vehicles',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderVehiclesPage />,
  },
  {
    id: 'PRV-24',
    group: '10 — Provider Experience',
    name: 'Provider Reviews — All Reviews',
    route: '/provider/reviews',
    stateLabel: '4.8 Avg Rating',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderReviewsPage exportTab="all" />,
  },
  {
    id: 'PRV-25',
    group: '10 — Provider Experience',
    name: 'Provider Reviews — Empty State',
    route: '/provider/reviews',
    stateLabel: 'Empty Tab',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderReviewsPage exportTab="empty" />,
  },

  // -------------------------------------------------------------------------
  // 11 — Service Creation (Food, Ride, Stay 4-Step Flows)
  // -------------------------------------------------------------------------
  {
    id: 'CRT-01',
    group: '11 — Service Creation',
    name: 'Step 1 of 4 — Choose Service Category',
    route: '/provider/services/new',
    stateLabel: 'Step 1 Category',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <AddServiceCategoryPage />,
  },
  {
    id: 'CRT-02',
    group: '11 — Service Creation',
    name: 'Food Step 2 of 4 — Essential Details',
    route: '/provider/services/new/food',
    stateLabel: 'Step 2 Default',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <FoodWizardPage exportStepIdx={0} />,
  },
  {
    id: 'CRT-03',
    group: '11 — Service Creation',
    name: 'Food Step 2 of 4 — Expanded Availability & Allergens',
    route: '/provider/services/new/food',
    stateLabel: 'Expanded Accordion',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <FoodWizardPage exportStepIdx={0} exportMoreOpen />,
  },
  {
    id: 'CRT-04',
    group: '11 — Service Creation',
    name: 'Food Step 3 of 4 — Take Photos (0/4 Empty)',
    route: '/provider/services/new/food',
    stateLabel: 'Empty Photo Grid',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <FoodWizardPage exportStepIdx={1} exportPhotos={[]} />,
  },
  {
    id: 'CRT-05',
    group: '11 — Service Creation',
    name: 'Food Step 3 of 4 — Photos Captured (2/4)',
    route: '/provider/services/new/food',
    stateLabel: 'Captured Previews',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <FoodWizardPage exportStepIdx={1} exportPhotos={SAMPLE_CAPTURED_PHOTOS} />,
  },
  {
    id: 'CRT-06',
    group: '11 — Service Creation',
    name: 'Food Step 4 of 4 — Review & Publish',
    route: '/provider/services/new/food',
    stateLabel: 'Review & ₹50 Fee',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: {
      auth: authProviderPreset,
      provider: {
        listingDrafts: {
          food: {
            category: 'food',
            step: 2,
            data: { title: 'Homemade Veg Thali', priceRupees: '80', availableServings: '12' },
            updatedAt: '2026-12-17T09:00:00.000Z',
          },
        },
      },
    },
    render: () => <FoodWizardPage exportStepIdx={2} exportPhotos={SAMPLE_CAPTURED_PHOTOS} />,
  },
  {
    id: 'CRT-07',
    group: '11 — Service Creation',
    name: 'Ride Step 2 of 4 — Route, Vehicle & Preferences',
    route: '/provider/services/new/ride',
    stateLabel: 'Step 2 Ride Form',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <RideWizardPage exportStepIdx={0} exportMoreOpen />,
  },
  {
    id: 'CRT-08',
    group: '11 — Service Creation',
    name: 'Ride Step 3 of 4 — Vehicle Photos',
    route: '/provider/services/new/ride',
    stateLabel: 'Ride Photo Grid',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <RideWizardPage exportStepIdx={1} exportPhotos={SAMPLE_RIDE_PHOTOS} />,
  },
  {
    id: 'CRT-09',
    group: '11 — Service Creation',
    name: 'Ride Step 4 of 4 — Review & Publish',
    route: '/provider/services/new/ride',
    stateLabel: 'Review & ₹49 Fee',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <RideWizardPage exportStepIdx={2} exportPhotos={SAMPLE_RIDE_PHOTOS} />,
  },
  {
    id: 'CRT-10',
    group: '11 — Service Creation',
    name: 'Stay Step 2 of 4 — Property & Amenities',
    route: '/provider/services/new/stay',
    stateLabel: 'Step 2 Stay Form',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <StayWizardPage exportStepIdx={0} exportMoreOpen />,
  },
  {
    id: 'CRT-11',
    group: '11 — Service Creation',
    name: 'Stay Step 3 of 4 — Property Photos',
    route: '/provider/services/new/stay',
    stateLabel: 'Stay Photo Grid',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <StayWizardPage exportStepIdx={1} exportPhotos={SAMPLE_STAY_PHOTOS} />,
  },
  {
    id: 'CRT-12',
    group: '11 — Service Creation',
    name: 'Stay Step 4 of 4 — Review & Publish',
    route: '/provider/services/new/stay',
    stateLabel: 'Review & ₹99 Fee',
    layout: 'provider',
    expanded: true,
    bottomSpacer: true,
    storePreset: { auth: authProviderPreset },
    render: () => <StayWizardPage exportStepIdx={2} exportPhotos={SAMPLE_STAY_PHOTOS} />,
  },

  // -------------------------------------------------------------------------
  // 12 — AI Assistant (Rahi Assistant & Customer Voice)
  // -------------------------------------------------------------------------
  {
    id: 'AIA-01',
    group: '12 — AI Assistant',
    name: 'Rahi Assistant — Question & Quick Chips (EN)',
    route: '/provider/services/new/food',
    stateLabel: 'Initial Prompt',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{ lang: 'en' }}
      />
    ),
  },
  {
    id: 'AIA-02',
    group: '12 — AI Assistant',
    name: 'Rahi Assistant — Voice Listening State',
    route: '/provider/services/new/food',
    stateLabel: 'Listening Ring Active',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{ lang: 'en', listening: true }}
      />
    ),
  },
  {
    id: 'AIA-03',
    group: '12 — AI Assistant',
    name: 'Rahi Assistant — Hindi Mode (हिन्दी)',
    route: '/provider/services/new/food',
    stateLabel: 'Hindi Question',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{ lang: 'hi' }}
      />
    ),
  },
  {
    id: 'AIA-04',
    group: '12 — AI Assistant',
    name: 'Rahi Assistant — Review & Apply Draft',
    route: '/provider/services/new/food',
    stateLabel: 'Form Completion Ready',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{
          lang: 'en',
          lastHeard: 'Homemade Veg Thali, 80 rupees per plate, 15 plates in Vijay Nagar',
          draft: {
            category: 'food',
            title: 'Veg Thali',
            priceRupees: '80',
            quantity: '15',
            locationArea: 'Vijay Nagar',
            missingFields: [],
          },
        }}
      />
    ),
  },
  {
    id: 'AIA-05',
    group: '12 — AI Assistant',
    name: 'Rahi Assistant — Sensitive Guardrail Alert',
    route: '/provider/services/new/food',
    stateLabel: 'Error & Retry Guardrail',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{
          lang: 'en',
          sensitiveAlert: true,
          voiceError: 'Please avoid sharing Aadhaar numbers or OTPs. Speak only your service details.',
        }}
      />
    ),
  },
  {
    id: 'AIA-06',
    group: '12 — AI Assistant',
    name: 'Customer Voice Assistant — Idle',
    route: '/app',
    stateLabel: 'Voice Idle',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      voice: { isOpen: true, status: 'idle', transcript: '' },
    },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'AIA-07',
    group: '12 — AI Assistant',
    name: 'Customer Voice Assistant — Listening',
    route: '/app',
    stateLabel: 'Voice Listening',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      voice: {
        isOpen: true,
        status: 'listening',
        transcript: 'Show homemade food near Vijay Nagar under 80 rupees',
      },
    },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'AIA-08',
    group: '12 — AI Assistant',
    name: 'Customer Voice Assistant — Processing',
    route: '/app',
    stateLabel: 'Processing Intent',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      voice: {
        isOpen: true,
        status: 'processing',
        transcript: 'Find Indore to Bhopal morning ride',
      },
    },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'AIA-09',
    group: '12 — AI Assistant',
    name: 'Customer Voice Assistant — Responded',
    route: '/app',
    stateLabel: 'Matched Listings',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      voice: {
        isOpen: true,
        status: 'responded',
        transcript: 'Homemade lunch thali near me',
      },
    },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'AIA-10',
    group: '12 — AI Assistant',
    name: 'Customer Voice Assistant — Error & Retry',
    route: '/app',
    stateLabel: 'Voice Error',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      voice: {
        isOpen: true,
        status: 'error',
        errorReason: 'Microphone permission denied. Type your question below.',
      },
    },
    render: () => <CustomerHomePage />,
  },

  // -------------------------------------------------------------------------
  // 13 — Administrator (Desktop Viewport 1280px)
  // -------------------------------------------------------------------------
  {
    id: 'ADM-01',
    group: '13 — Administrator',
    name: 'Admin Passcode Gate',
    route: '/admin',
    stateLabel: 'Passcode Login',
    viewport: 'desktop',
    storePreset: { auth: { ...authAdminPreset, isAdminAuthenticated: false } },
    render: () => <AdminPage />,
  },
  {
    id: 'ADM-02',
    group: '13 — Administrator',
    name: 'Admin Dashboard Overview',
    route: '/admin',
    stateLabel: 'Overview Metrics',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="overview" />,
  },
  {
    id: 'ADM-03',
    group: '13 — Administrator',
    name: 'Admin Verification Queue',
    route: '/admin',
    stateLabel: 'Verification Review',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="verifications" />,
  },
  {
    id: 'ADM-04',
    group: '13 — Administrator',
    name: 'Admin Listing Moderation',
    route: '/admin',
    stateLabel: 'Moderate Listings',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="listings" />,
  },
  {
    id: 'ADM-05',
    group: '13 — Administrator',
    name: 'Admin Users & Providers Directory',
    route: '/admin',
    stateLabel: 'User Management',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="users" />,
  },
  {
    id: 'ADM-06',
    group: '13 — Administrator',
    name: 'Admin Payments & Refunds',
    route: '/admin',
    stateLabel: 'Refund Processing',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="payments" />,
  },
  {
    id: 'ADM-07',
    group: '13 — Administrator',
    name: 'Admin Reports & Support Queue',
    route: '/admin',
    stateLabel: 'Safety Reports',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="reports" />,
  },
  {
    id: 'ADM-08',
    group: '13 — Administrator',
    name: 'Admin Platform Pricing & Config',
    route: '/admin',
    stateLabel: 'Platform Settings',
    viewport: 'desktop',
    storePreset: { auth: authAdminPreset },
    render: () => <AdminPage exportTab="config" />,
  },

  // -------------------------------------------------------------------------
  // 14 — Popups & Bottom Sheets (All Open Over Parent Screen!)
  // -------------------------------------------------------------------------
  {
    id: 'POP-01',
    group: '14 — Popups & Bottom Sheets',
    name: 'Location Selection Bottom Sheet',
    route: '/app',
    stateLabel: 'Location Modal',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: { auth: authCustomerPreset, ui: { locationModalOpen: true } },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'POP-02',
    group: '14 — Popups & Bottom Sheets',
    name: 'Location Permission Denied Prompt',
    route: '/app',
    stateLabel: 'Permission Denied',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      ui: { locationModalOpen: true },
      location: { permissionStatus: 'denied' },
    },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'POP-03',
    group: '14 — Popups & Bottom Sheets',
    name: 'Discovery Filter Bottom Sheet',
    route: '/app',
    stateLabel: 'Filter Bottom Sheet',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: { auth: authCustomerPreset, discovery: { activeCategory: 'food' } },
    render: () => <CustomerHomePage exportFilterSheetOpen />,
  },
  {
    id: 'POP-04',
    group: '14 — Popups & Bottom Sheets',
    name: 'Sort & Distance Bottom Sheet',
    route: '/app/search?category=food',
    routePattern: '/app/search',
    stateLabel: 'Sorting Sheet Open',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    afterMount: (container: HTMLElement) => {
      const btn = Array.from(container.querySelectorAll('button')).find((b: HTMLButtonElement) =>
        /filter|sort/i.test(b.textContent || ''),
      );
      btn?.click();
    },
    render: () => <CategoryDiscoveryPage />,
  },
  {
    id: 'POP-05',
    group: '14 — Popups & Bottom Sheets',
    name: 'Customer Side Menu Drawer (Role Switch)',
    route: '/app',
    stateLabel: 'Drawer Open',
    layout: 'customer-menu',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: { auth: authCustomerPreset },
    render: () => <CustomerHomePage />,
  },
  {
    id: 'POP-06',
    group: '14 — Popups & Bottom Sheets',
    name: 'Provider Side Menu Drawer (Role Switch)',
    route: '/provider',
    stateLabel: 'Provider Drawer',
    layout: 'provider-menu',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderDashboardPage />,
  },
  {
    id: 'POP-07',
    group: '14 — Popups & Bottom Sheets',
    name: 'Apply Coupon Bottom Sheet',
    route: '/app/checkout/lst-stay-1',
    routePattern: '/app/checkout/:id',
    stateLabel: 'Coupon Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <CheckoutPage exportCouponOpen />,
  },
  {
    id: 'POP-08',
    group: '14 — Popups & Bottom Sheets',
    name: 'Checkout Help Bottom Sheet',
    route: '/app/checkout/lst-stay-1',
    routePattern: '/app/checkout/:id',
    stateLabel: 'Payment Help Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <CheckoutPage exportHelpOpen />,
  },
  {
    id: 'POP-09',
    group: '14 — Popups & Bottom Sheets',
    name: 'Provider Listing Terms Sheet',
    route: '/provider/checkout/lst-food-1',
    routePattern: '/provider/checkout/:id',
    stateLabel: 'Listing Terms',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderCheckoutPage exportTermsOpen />,
  },
  {
    id: 'POP-10',
    group: '14 — Popups & Bottom Sheets',
    name: 'Profile Completion Bottom Sheet',
    route: '/provider',
    stateLabel: 'Completion Checklist',
    layout: 'provider',
    storePreset: { auth: authFreshProviderPreset },
    mockDb: FRESH_PROVIDER_DB,
    render: () => <ProviderDashboardPage exportCompletionSheetOpen />,
  },
  {
    id: 'POP-11',
    group: '14 — Popups & Bottom Sheets',
    name: 'Quick Availability Bottom Sheet',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Availability Sheet',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage exportModal="availability" />,
  },
  {
    id: 'POP-12',
    group: '14 — Popups & Bottom Sheets',
    name: 'Paid Edit Charge Confirmation Modal',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Edit Fee Confirm',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage exportModal="edit" />,
  },
  {
    id: 'POP-13',
    group: '14 — Popups & Bottom Sheets',
    name: 'Renew Listing Confirmation Modal',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Renew Confirm',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage exportModal="renew" />,
  },
  {
    id: 'POP-14',
    group: '14 — Popups & Bottom Sheets',
    name: 'Pause Service Confirmation Modal',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Pause Confirm',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage exportModal="pause" />,
  },
  {
    id: 'POP-15',
    group: '14 — Popups & Bottom Sheets',
    name: 'Delete Service Confirmation Modal',
    route: '/provider/services/lst-food-1',
    routePattern: '/provider/services/:id',
    stateLabel: 'Delete Confirm',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage exportModal="delete" />,
  },
  {
    id: 'POP-16',
    group: '14 — Popups & Bottom Sheets',
    name: 'My Services Three-Dot Action Menu Sheet',
    route: '/provider/services',
    stateLabel: 'Context Action Sheet',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderListingsPage exportViewMode="populated" exportMenuOpen />,
  },
  {
    id: 'POP-17',
    group: '14 — Popups & Bottom Sheets',
    name: 'Give Review Modal',
    route: '/app/listings/lst-food-1',
    routePattern: '/app/listings/:id',
    stateLabel: 'Review Form Modal',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ListingDetailPage exportOverlay="giveReview" />,
  },
  {
    id: 'POP-18',
    group: '14 — Popups & Bottom Sheets',
    name: 'Review Submitted Confirmation Modal',
    route: '/app/listings/lst-food-1',
    routePattern: '/app/listings/:id',
    stateLabel: 'Review Success',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ListingDetailPage exportOverlay="reviewSuccess" />,
  },
  {
    id: 'POP-19',
    group: '14 — Popups & Bottom Sheets',
    name: 'Report Listing Modal',
    route: '/app/listings/lst-food-1',
    routePattern: '/app/listings/:id',
    stateLabel: 'Report Modal',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ListingDetailPage exportOverlay="report" />,
  },
  {
    id: 'POP-20',
    group: '14 — Popups & Bottom Sheets',
    name: 'Provider Profile Bottom Sheet',
    route: '/app/listings/lst-stay-1',
    routePattern: '/app/listings/:id',
    stateLabel: 'Owner Profile Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ListingDetailPage exportOverlay="providerProfile" />,
  },
  {
    id: 'POP-21',
    group: '14 — Popups & Bottom Sheets',
    name: 'Conversation Options & Block User Sheet',
    route: '/app/messages?conversation=conv-1',
    routePattern: '/app/messages',
    stateLabel: 'Chat Options Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset, communication: { activeConversationId: 'conv-1' } },
    render: () => <MessagesPage exportThreadOverlay="moreMenu" />,
  },
  {
    id: 'POP-22',
    group: '14 — Popups & Bottom Sheets',
    name: 'Message Context Action Sheet',
    route: '/app/messages?conversation=conv-1',
    routePattern: '/app/messages',
    stateLabel: 'Reply / Edit / Delete',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset, communication: { activeConversationId: 'conv-1' } },
    render: () => <MessagesPage exportThreadOverlay="messageAction" />,
  },
  {
    id: 'POP-23',
    group: '14 — Popups & Bottom Sheets',
    name: 'Attachment Selection Bottom Sheet',
    route: '/app/messages?conversation=conv-1',
    routePattern: '/app/messages',
    stateLabel: 'Attachment Picker',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset, communication: { activeConversationId: 'conv-1' } },
    render: () => <MessagesPage exportThreadOverlay="attachmentSheet" />,
  },
  {
    id: 'POP-24',
    group: '14 — Popups & Bottom Sheets',
    name: 'Chat Settings Bottom Sheet',
    route: '/app/messages?conversation=conv-1',
    routePattern: '/app/messages',
    stateLabel: 'Chat Settings',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset, communication: { activeConversationId: 'conv-1' } },
    render: () => <MessagesPage exportSettingsOpen />,
  },
  {
    id: 'POP-25',
    group: '14 — Popups & Bottom Sheets',
    name: 'Report User Confirmation Modal',
    route: '/app/messages?conversation=conv-1',
    routePattern: '/app/messages',
    stateLabel: 'Report User Modal',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset, communication: { activeConversationId: 'conv-1' } },
    render: () => <MessagesPage exportReportOpen />,
  },
  {
    id: 'POP-26',
    group: '14 — Popups & Bottom Sheets',
    name: 'Customer Logout Confirmation',
    route: '/app/profile',
    stateLabel: 'Logout Confirm',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ProfilePage exportLogoutOpen />,
  },
  {
    id: 'POP-27',
    group: '14 — Popups & Bottom Sheets',
    name: 'Provider Logout Confirmation',
    route: '/provider/account',
    stateLabel: 'Logout Confirm',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderAccountPage exportLogoutOpen />,
  },
  {
    id: 'POP-28',
    group: '14 — Popups & Bottom Sheets',
    name: 'Device Sign Out Confirmation',
    route: '/app/account/privacy/devices',
    stateLabel: 'Device Sign Out',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <ManageDevicesPage exportConfirmOpen />,
  },
  {
    id: 'POP-29',
    group: '14 — Popups & Bottom Sheets',
    name: 'Delete Account Confirmation',
    route: '/app/account/privacy/delete',
    stateLabel: 'Delete Confirm',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <DeleteAccountPage exportDialogOpen />,
  },
  {
    id: 'POP-30',
    group: '14 — Popups & Bottom Sheets',
    name: 'Request Refund Modal',
    route: '/app/payments/tx-unlock-1',
    routePattern: '/app/payments/:txId',
    stateLabel: 'Refund Form Modal',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <PaymentDetailsPage exportRefundOpen />,
  },
  {
    id: 'POP-31',
    group: '14 — Popups & Bottom Sheets',
    name: 'Delete Saved Address Modal',
    route: '/app/account/addresses',
    stateLabel: 'Address Delete Modal',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <SavedAddressesPage exportDeleteOpen />,
  },
  {
    id: 'POP-32',
    group: '14 — Popups & Bottom Sheets',
    name: 'Live Support Chat Bottom Sheet',
    route: '/app/account/support',
    stateLabel: 'Support Chat Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <HelpSupportPage exportSupportChatOpen />,
  },
  {
    id: 'POP-33',
    group: '14 — Popups & Bottom Sheets',
    name: 'Notification Actions Bottom Sheet',
    route: '/app/notifications',
    stateLabel: 'Notification Sheet',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    render: () => <NotificationsPage exportActionSheetOpen />,
  },
  {
    id: 'POP-34',
    group: '14 — Popups & Bottom Sheets',
    name: 'Provider Review Reply Modal',
    route: '/provider/reviews',
    stateLabel: 'Reply Modal',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => <ProviderReviewsPage exportOverlay="reply" />,
  },
  {
    id: 'POP-35',
    group: '14 — Popups & Bottom Sheets',
    name: 'Camera Permission Needed Overlay',
    route: '/provider/services/new/food',
    stateLabel: 'Camera Permission',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <div className="p-4 pt-6 bg-white min-h-full">
        <h2 className="text-[20px] font-bold text-[#111827] mb-3">Service Photos</h2>
        <CameraCapture
          photos={[]}
          onChange={() => {}}
          exportCameraOpen
          exportPermissionState="denied"
          exportErrorMessage="Please enable camera access in your browser settings to capture photos."
        />
      </div>
    ),
  },
  {
    id: 'POP-36',
    group: '14 — Popups & Bottom Sheets',
    name: 'Date & Calendar Selection Sheet',
    route: '/provider/services/new/stay',
    stateLabel: 'DatePicker Open',
    afterMount: (container: HTMLElement) => {
      const btn = container.querySelector('button[aria-label="Available from"], button');
      (btn as HTMLButtonElement | null)?.click();
    },
    render: () => (
      <div className="p-4 pt-8 bg-white min-h-full space-y-4">
        <h2 className="text-[20px] font-bold text-[#111827]">Select Move-In Date</h2>
        <DatePicker
          label="Available from"
          ariaLabel="Available from"
          value="2026-12-20"
          onChange={() => {}}
          category="stay"
          accentHex={SERVICE_THEMES.stay.primaryHex}
        />
      </div>
    ),
  },
  {
    id: 'POP-37',
    group: '14 — Popups & Bottom Sheets',
    name: 'Rahi AI Overflow Menu Open',
    route: '/provider/services/new/food',
    stateLabel: 'Overflow Menu',
    layout: 'provider',
    storePreset: { auth: authProviderPreset },
    render: () => (
      <FoodWizardPage
        exportStepIdx={0}
        exportAiOpen
        exportAiInitialState={{ lang: 'en', menuOpen: true }}
      />
    ),
  },
  {
    id: 'POP-38',
    group: '14 — Popups & Bottom Sheets',
    name: 'Toast & Snackbar Notifications Showcase',
    route: '/app',
    stateLabel: 'Toasts & Snackbars',
    layout: 'customer',
    overlayChrome: true,
    statusBarTone: 'light',
    storePreset: {
      auth: authCustomerPreset,
      ui: {
        toasts: [
          {
            id: 't-success',
            title: 'Listing saved',
            description: 'Homemade Veg Thali added to Saved Services.',
            variant: 'success',
          },
          {
            id: 't-warning',
            title: 'Wallet balance low',
            description: 'Add ₹100 or pay via UPI to continue.',
            variant: 'warning',
          },
          {
            id: 't-error',
            title: 'Connection timeout',
            description: 'Please check your internet and retry.',
            variant: 'error',
          },
        ],
      },
    },
    render: () => <CustomerHomePage />,
  },

  // -------------------------------------------------------------------------
  // 15 — Application States
  // -------------------------------------------------------------------------
  {
    id: 'STT-01',
    group: '15 — Application States',
    name: 'Skeleton Loading State (Discovery)',
    route: '/app/search?category=food',
    routePattern: '/app/search',
    stateLabel: 'Skeleton Loading',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    uiFlags: { holdLoading: true },
    render: () => <CategoryDiscoveryPage />,
  },
  {
    id: 'STT-02',
    group: '15 — Application States',
    name: 'Skeleton Loading State (Listing Detail)',
    route: '/app/listings/lst-food-1',
    routePattern: '/app/listings/:id',
    stateLabel: 'Loading Detail',
    layout: 'customer',
    storePreset: { auth: authCustomerPreset },
    uiFlags: { holdLoading: true },
    render: () => <ListingDetailPage />,
  },
  {
    id: 'STT-03',
    group: '15 — Application States',
    name: 'Offline State Banner & Retry',
    route: '/app/search?category=food',
    routePattern: '/app/search',
    stateLabel: 'Offline Mode',
    layout: 'customer',
    storePreset: {
      auth: authCustomerPreset,
      ui: { isOfflineSimulated: true },
    },
    uiFlags: { offlineSimulated: true },
    render: () => <CategoryDiscoveryPage />,
  },
  {
    id: 'STT-04',
    group: '15 — Application States',
    name: 'Network / Server Failure Error State',
    route: '/app/search?category=ride',
    routePattern: '/app/search',
    stateLabel: 'Network Failure',
    layout: 'customer',
    storePreset: {
      auth: authCustomerPreset,
      ui: { isServerErrorSimulated: true },
    },
    uiFlags: { serverErrorSimulated: true },
    render: () => <CategoryDiscoveryPage />,
  },
  {
    id: 'STT-05',
    group: '15 — Application States',
    name: 'Service Lifecycle — Draft Status',
    route: '/provider/services/lst-food-draft',
    routePattern: '/provider/services/:id',
    stateLabel: 'Draft Listing',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage />,
  },
  {
    id: 'STT-06',
    group: '15 — Application States',
    name: 'Service Lifecycle — Paused Status',
    route: '/provider/services/lst-food-paused',
    routePattern: '/provider/services/:id',
    stateLabel: 'Paused Listing',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage />,
  },
  {
    id: 'STT-07',
    group: '15 — Application States',
    name: 'Service Lifecycle — Expired Status',
    route: '/provider/services/lst-stay-expired',
    routePattern: '/provider/services/:id',
    stateLabel: 'Expired Listing',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage />,
  },
  {
    id: 'STT-08',
    group: '15 — Application States',
    name: 'Service Lifecycle — Rejected Status',
    route: '/provider/services/lst-ride-rejected',
    routePattern: '/provider/services/:id',
    stateLabel: 'Rejected Listing',
    layout: 'provider',
    expanded: true,
    storePreset: { auth: authProviderPreset },
    render: () => <ManageServicePage />,
  },

  // -------------------------------------------------------------------------
  // 16 — Component Interaction States & Design System
  // -------------------------------------------------------------------------
  {
    id: 'CMP-01',
    group: '16 — Component Interaction States',
    name: 'Rahi Design System Master Sheet',
    route: '/design-system',
    stateLabel: 'Design Tokens & Components',
    viewport: 'desktop',
    storePreset: { auth: authCustomerPreset },
    render: () => <DesignSystemPage />,
  },
  {
    id: 'CMP-02',
    group: '16 — Component Interaction States',
    name: 'Form Input & Validation States',
    route: '/figma-export',
    stateLabel: 'Default / Filled / Error / Disabled',
    expanded: true,
    render: () => (
      <div className="bg-white p-4 pt-5 space-y-4">
        <h2 className="text-[20px] font-bold text-[#111827]">Input & Form States</h2>
        <TextField label="Default Input" placeholder="e.g. Homemade Veg Thali" />
        <TextField
          label="Focused / Active Input"
          defaultValue="Special Paneer Tiffin"
          className="border-[#1E3A8A] ring-2 ring-[#1E3A8A]/20"
        />
        <TextField
          label="Validation Error Input"
          defaultValue="-20"
          error="Enter a valid price above ₹10."
        />
        <TextField label="Disabled Input" defaultValue="VERIFIED-ID-4812" disabled />
        <SearchInput placeholder="Search homemade food, rides, stays..." defaultValue="Vijay Nagar" />
        <PhoneField
          label="Mobile Number"
          countryCode="IN"
          onCountryCodeChange={() => {}}
          defaultValue="9826011223"
        />
        <OtpInput value="4829" onChange={() => {}} />
        <OtpInput value="999999" onChange={() => {}} error="Incorrect 6-digit verification code" />
      </div>
    ),
  },
  {
    id: 'CMP-03',
    group: '16 — Component Interaction States',
    name: 'Selection Controls, Badges & Stepper States',
    route: '/figma-export',
    stateLabel: 'Interactive Controls',
    expanded: true,
    render: () => (
      <div className="bg-white p-4 pt-5 space-y-5">
        <h2 className="text-[20px] font-bold text-[#111827]">Selection & Status Matrix</h2>
        <ProgressStepper
          currentStep={1}
          steps={['Details', 'Features', 'Photos', 'Publish']}
        />
        <div className="flex flex-wrap gap-2">
          <FilterChip label="Vegetarian" selected onClick={() => {}} />
          <FilterChip label="Homemade" selected={false} onClick={() => {}} />
          <FilterChip label="Delivery" selected onClick={() => {}} />
        </div>
        <RadioCards
          ariaLabel="Service selection options"
          value="food"
          onValueChange={() => {}}
          options={[
            { value: 'food', label: 'Homemade Food', description: 'Tiffins, meals & snacks' },
            { value: 'ride', label: 'Shared Ride', description: 'Daily commutes & outstation' },
          ]}
        />
        <div className="space-y-2">
          <CheckboxField
            label="Freshly prepared today (Selected)"
            checked={true}
            onCheckedChange={() => {}}
          />
          <CheckboxField
            label="Includes door delivery (Unchecked)"
            checked={false}
            onCheckedChange={() => {}}
          />
        </div>
        <div className="space-y-2">
          <SwitchField label="Provider Mode (Enabled)" checked={true} onCheckedChange={() => {}} />
          <SwitchField label="Location Alerts (Off)" checked={false} onCheckedChange={() => {}} />
        </div>
        <SelectField
          label="Property Type"
          value="1bhk"
          onValueChange={() => {}}
          options={[
            { value: 'private_room', label: 'Private Room' },
            { value: '1bhk', label: '1BHK Furnished Flat' },
            { value: 'pg', label: 'Paying Guest (PG)' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <VerificationBadge status="unverified" />
          <VerificationBadge status="pending" />
          <VerificationBadge status="approved" />
          <VerificationBadge status="rejected" />
          <VerificationBadge status="info_required" />
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusIndicator status="active" />
          <StatusIndicator status="draft" />
          <StatusIndicator status="pending_review" />
          <StatusIndicator status="paused" />
          <StatusIndicator status="rejected" />
          <StatusIndicator status="expired" />
          <StatusIndicator status="sold_out" />
          <StatusIndicator status="completed" />
          <StatusIndicator status="unavailable" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Button size="md">Primary CTA</Button>
          <Button size="md" disabled>Disabled CTA</Button>
        </div>
      </div>
    ),
  },
];
