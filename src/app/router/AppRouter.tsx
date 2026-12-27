import { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { RequireAuth, RequireRole } from './RouteGuards';
import { SplashPage } from '@/features/splash/SplashPage';
import { LanguageSelectionPage } from '@/features/onboarding/LanguageSelectionPage';
import { LocationDetectionPage } from '@/features/onboarding/LocationDetectionPage';
import { RoleSelectionPage } from '@/features/onboarding/RoleSelectionPage';
import { CategorySelectionPage } from '@/features/onboarding/CategorySelectionPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { AuthPage } from '@/features/auth/AuthPage';
import { AccountSetupPage } from '@/features/auth/AccountSetupPage';
import { ProfileCompletionPage } from '@/features/auth/ProfileCompletionPage';
import { ProviderRegistrationPage } from '@/features/auth/ProviderRegistrationPage';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { ProviderLayout } from '@/layouts/ProviderLayout';
import { MobileAppShell } from '@/layouts/MobileAppShell';
import { PreviewPage } from '@/features/preview/PreviewPage';
import { ScreenBoardPage } from '@/features/screen-board/ScreenBoardPage';
import { CustomerHomePage } from '@/features/discovery/CustomerHomePage';
import { CategoryDiscoveryPage } from '@/features/discovery/CategoryDiscoveryPage';
import { SavedListingsPage } from '@/features/discovery/SavedListingsPage';
import { FoodStorefrontPage } from '@/features/listings/FoodStorefrontPage';
import { StayPropertyDetailPage } from '@/features/listings/StayPropertyDetailPage';
import { ListingDetailPage } from '@/features/listings/ListingDetailPage';
import { CheckoutPage } from '@/features/payments/CheckoutPage';
import { CustomerBookingsPage } from '@/features/bookings/CustomerBookingsPage';
import { BookingDetailPage } from '@/features/bookings/BookingDetailPage';
import { ProviderBookingsPage } from '@/features/bookings/ProviderBookingsPage';
import { AddWalletMoneyPage } from '@/features/payments/AddWalletMoneyPage';
import { PaymentsPage } from '@/features/payments/PaymentsPage';
import { MessagesPage } from '@/features/messaging/MessagesPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { NotificationSettingsPage } from '@/features/notifications/NotificationSettingsPage';
import { ProfilePage, SettingsPage } from '@/features/profile/ProfileAndSettingsPages';
import { EditProfilePage } from '@/features/account/EditProfilePage';
import { WalletPage } from '@/features/account/WalletPage';
import { PaymentDetailsPage } from '@/features/account/PaymentDetailsPage';
import { ContactHistoryPage } from '@/features/account/ContactHistoryPage';
import { MyReviewsPage } from '@/features/account/MyReviewsPage';
import { ReferAndEarnPage } from '@/features/referrals/ReferAndEarnPage';
import { ReferHistoryPage } from '@/features/referrals/ReferHistoryPage';
import { AddressFormPage, SavedAddressesPage } from '@/features/account/SavedAddressesPage';
import { AppearanceSettingsPage, LanguageSettingsPage } from '@/features/account/AccountPreferencesPages';
import {
  BlockedUsersPage,
  ContactPrivacyPage,
  DeleteAccountPage,
  LocationPrivacyPage,
  LoginDetailsPage,
  ManageDevicesPage,
  PrivacySecurityPage,
} from '@/features/account/PrivacySecurityPages';
import {
  AboutRahiPage,
  TermsPrivacyPage,
} from '@/features/account/AccountInfoSupportPages';
import {
  HelpSupportPage,
  HelpTopicPage,
  SupportRequestsPage,
} from '@/features/account/HelpSupportPages';
import { ProviderDashboardPage } from '@/features/providers/ProviderDashboardPage';
import { ProviderVerificationPage } from '@/features/verification/ProviderVerificationPage';
import { ProviderListingsPage } from '@/features/listings/ProviderListingsPage';
import { AddServiceCategoryPage } from '@/features/provider-services/AddServiceCategoryPage';
import { FoodWizardPage } from '@/features/provider-services/FoodWizardPage';
import { KitchenMenuManagerPage } from '@/features/provider-services/KitchenMenuManagerPage';
import { RideWizardPage } from '@/features/provider-services/RideWizardPage';
import { StayWizardPage } from '@/features/provider-services/StayWizardPage';
import { ServicePreviewPage } from '@/features/provider-services/ServicePreviewPage';
import { ServicePublishedSuccessPage } from '@/features/provider-services/ServicePublishedSuccessPage';
import { ManageServicePage } from '@/features/provider-services/ManageServicePage';
import { ServiceEditRouterPage } from '@/features/provider-services/ServiceEditRouterPage';
import { ServiceAvailabilityPage } from '@/features/provider-services/ServiceAvailabilityPage';
import { ServiceRenewPage } from '@/features/provider-services/ServiceRenewPage';
import { ServiceAnalyticsPage } from '@/features/provider-services/ServiceAnalyticsPage';
import { ProviderAccountPage } from '@/features/provider-account/ProviderAccountPage';
import { ProviderDocumentsPage } from '@/features/provider-account/ProviderDocumentsPage';
import { ProviderVehiclesPage } from '@/features/provider-account/ProviderVehiclesPage';
import { ProviderReviewsPage } from '@/features/provider-account/ProviderReviewsPage';
import { ProviderWorkspaceProvider, useProviderWorkspace } from '@/features/business-portal/ProviderWorkspaceContext';
import type { ServiceCategory } from '@/types/domain';
import { BusinessPortalLayout } from '@/features/business-portal/BusinessPortalLayout';
import {
  BusinessDashboardPage,
  BusinessModulePage,
} from '@/features/business-portal/BusinessPortalPages';
import { AdminPage } from '@/features/admin/AdminPage';
import { DesignSystemPage } from '@/design-system/DesignSystemPage';
import { ScreenExplorerPage } from '@/features/admin/ScreenExplorerPage';
import { FigmaExportPage } from '@/features/figma-export/FigmaExportPage';
import { Button } from '@/components/ui/Button';
import {
  AdminAccessDeniedPage,
  AdminAccountLockedPage,
  AdminForgotPasswordPage,
  AdminLoginPage,
  AdminResetPasswordPage,
  AdminSessionExpiredPage,
  AdminTwoFactorPage,
} from '@/features/admin-portal/AdminAuthPages';
import { AdminRequireAuth, AdminRequirePermission } from '@/features/admin-portal/AdminGuards';
import { AdminPortalLayout } from '@/features/admin-portal/AdminPortalLayout';
import { AdminDashboardPage } from '@/features/admin-portal/AdminDashboardPage';
import { AdminLaptopMockupPage } from '@/features/admin-portal/AdminLaptopMockupPage';
import {
  AdminAnalyticsPage,
  AdminAuditLogsPage,
  AdminCustomerDetailPage,
  AdminDisputeDetailPage,
  AdminListingDetailPage,
  AdminListingsPage,
  AdminNotificationsPage,
  AdminProviderDetailPage,
  AdminProvidersPage,
  AdminReferralDetailPage,
  AdminReferralsPage,
  AdminReportDetailPage,
  AdminReportsPage,
  AdminReviewDetailPage,
  AdminReviewsPage,
  AdminRolesPage,
  AdminSettingsPage,
  AdminSupportDetailPage,
  AdminSupportPage,
  AdminTransactionDetailPage,
  AdminTransactionsPage,
  AdminUnlockDetailPage,
  AdminUnlocksPage,
  AdminUsersPage,
  AdminVerificationDetailPage,
  AdminVerificationsPage,
  AdminWalletDetailPage,
  AdminWalletsPage,
} from '@/features/admin-portal/AdminManagementPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <main id="main-content" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center space-y-4">
      <h1 className="type-display text-[var(--rahi-action-primary)]">404</h1>
      <h2 className="type-h2 text-[var(--rahi-fg)]">Page not found</h2>
      <p className="type-body text-[var(--rahi-fg-muted)]">
        The Rahi route you opened does not exist or may have moved.
      </p>
      <Link to="/app">
        <Button>Return to Rahi</Button>
      </Link>
    </main>
  );
}

function BusinessModuleRoute() {
  const { category, module } = useParams<{ category: string; module: string }>();
  const ctx = useProviderWorkspace();

  useEffect(() => {
    if (!ctx) return;
    if (
      (category === 'food' || category === 'stay' || category === 'ride') &&
      ctx.enabledCategories.includes(category as ServiceCategory) &&
      ctx.activeCategory !== category
    ) {
      ctx.switchWorkspace(category as ServiceCategory);
    }
  }, [category, ctx]);

  return <BusinessModulePage moduleId={module || 'dashboard'} />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<MobileAppShell />}>
          <Route path="/" element={<Navigate to="/splash" replace />} />
          <Route path="/splash" element={<SplashPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/language" element={<LanguageSelectionPage />} />
          <Route path="/role" element={<RoleSelectionPage />} />
          <Route path="/location" element={<LocationDetectionPage />} />
          <Route path="/categories" element={<CategorySelectionPage />} />
          <Route path="/role-choice" element={<Navigate to="/role" replace />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/setup" element={<AccountSetupPage />} />

          {/* Public Guest Customer Discovery */}
          <Route path="/app" element={<CustomerLayout />}>
            <Route index element={<CustomerHomePage />} />
            <Route path="food" element={<CustomerHomePage routeCategory="food" />} />
            <Route path="ride" element={<CustomerHomePage routeCategory="ride" />} />
            <Route path="stay" element={<CustomerHomePage routeCategory="stay" />} />
            <Route path="search" element={<CategoryDiscoveryPage />} />
            <Route path="food/kitchen/:establishmentId" element={<FoodStorefrontPage />} />
            <Route path="stay/property/:propertyId" element={<StayPropertyDetailPage />} />
            <Route path="listings/:id" element={<ListingDetailPage />} />
          </Route>

          {/* Public Guest Provider Dashboard Preview */}
          <Route path="/provider" element={<ProviderLayout />}>
            <Route index element={<ProviderDashboardPage />} />
          </Route>

          {/* Authenticated Workspace */}
          <Route element={<RequireAuth />}>
            <Route path="/complete-profile" element={<ProfileCompletionPage />} />
            <Route path="/provider/register" element={<ProviderRegistrationPage />} />

            {/* Authenticated Customer Routes */}
            <Route path="/app" element={<CustomerLayout />}>
              <Route path="saved" element={<SavedListingsPage />} />
              <Route path="checkout/:id" element={<CheckoutPage />} />
              <Route path="bookings" element={<CustomerBookingsPage />} />
              <Route path="bookings/:bookingId" element={<BookingDetailPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="wallet/add" element={<AddWalletMoneyPage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="messages/:conversationId" element={<MessagesPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="notifications/settings" element={<NotificationSettingsPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="payments/:txId" element={<PaymentDetailsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="account/edit" element={<EditProfilePage />} />
              <Route path="account/contacts" element={<ContactHistoryPage />} />
              <Route path="account/reviews" element={<MyReviewsPage />} />
              <Route path="account/refer" element={<ReferAndEarnPage />} />
              <Route path="account/refer/history" element={<ReferHistoryPage />} />
              <Route path="account/addresses" element={<SavedAddressesPage />} />
              <Route path="account/addresses/new" element={<AddressFormPage />} />
              <Route path="account/addresses/:addressId" element={<AddressFormPage />} />
              <Route path="account/language" element={<LanguageSettingsPage />} />
              <Route path="account/appearance" element={<AppearanceSettingsPage />} />
              <Route path="account/privacy" element={<PrivacySecurityPage />} />
              <Route path="account/privacy/contact" element={<ContactPrivacyPage />} />
              <Route path="account/privacy/location" element={<LocationPrivacyPage />} />
              <Route path="account/privacy/blocked" element={<BlockedUsersPage />} />
              <Route path="account/privacy/login" element={<LoginDetailsPage />} />
              <Route path="account/privacy/devices" element={<ManageDevicesPage />} />
              <Route path="account/privacy/delete" element={<DeleteAccountPage />} />
              <Route path="account/support" element={<HelpSupportPage />} />
              <Route path="account/support/topic/:topicId" element={<HelpTopicPage />} />
              <Route path="account/support/requests" element={<SupportRequestsPage />} />
              <Route path="account/terms" element={<TermsPrivacyPage />} />
              <Route path="account/about" element={<AboutRahiPage />} />
            </Route>

            {/* Authenticated Provider Workspace */}
            <Route element={<RequireRole role="provider" />}>
              <Route path="/provider" element={<ProviderLayout />}>
                <Route path="verification" element={<ProviderVerificationPage />} />
                <Route path="verification/identity" element={<ProviderVerificationPage />} />
                <Route path="verification/status" element={<ProviderVerificationPage />} />
                <Route path="services" element={<ProviderListingsPage />} />
                <Route path="menu" element={<KitchenMenuManagerPage />} />
                <Route path="services/new" element={<AddServiceCategoryPage />} />
                <Route path="services/new/food" element={<FoodWizardPage />} />
                <Route path="services/new/ride" element={<RideWizardPage />} />
                <Route path="services/new/stay" element={<StayWizardPage />} />
                <Route path="services/:id" element={<ManageServicePage />} />
                <Route path="services/:id/edit" element={<ServiceEditRouterPage />} />
                <Route path="services/:id/availability" element={<ServiceAvailabilityPage />} />
                <Route path="services/:id/renew" element={<ServiceRenewPage />} />
                <Route path="services/:id/analytics" element={<ServiceAnalyticsPage />} />
                <Route path="services/:id/preview" element={<ServicePreviewPage />} />
                <Route path="services/:id/published" element={<ServicePublishedSuccessPage />} />
                <Route path="bookings" element={<ProviderBookingsPage />} />
                <Route path="bookings/:bookingId" element={<ProviderBookingsPage />} />
                <Route path="checkout/:id" element={<Navigate to="/provider/services" replace />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="messages/:conversationId" element={<MessagesPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="notifications/settings" element={<NotificationSettingsPage />} />
                <Route path="wallet" element={<WalletPage />} />
                <Route path="wallet/add" element={<AddWalletMoneyPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="payments/:txId" element={<PaymentDetailsPage />} />
                <Route path="account" element={<ProviderAccountPage />} />
                <Route path="account/edit" element={<EditProfilePage />} />
                <Route path="account/documents" element={<ProviderDocumentsPage />} />
                <Route path="account/vehicles" element={<ProviderVehiclesPage />} />
                <Route path="account/reviews" element={<ProviderReviewsPage />} />
                <Route path="reviews" element={<ProviderReviewsPage />} />
                <Route path="account/refer" element={<ReferAndEarnPage />} />
                <Route path="account/refer/history" element={<ReferHistoryPage />} />
                <Route path="account/language" element={<LanguageSettingsPage />} />
                <Route path="account/appearance" element={<Navigate to="/provider/account" replace />} />
                <Route path="account/privacy" element={<PrivacySecurityPage />} />
                <Route path="account/privacy/contact" element={<ContactPrivacyPage />} />
                <Route path="account/privacy/location" element={<LocationPrivacyPage />} />
                <Route path="account/privacy/blocked" element={<BlockedUsersPage />} />
                <Route path="account/privacy/login" element={<LoginDetailsPage />} />
                <Route path="account/privacy/devices" element={<ManageDevicesPage />} />
                <Route path="account/privacy/delete" element={<DeleteAccountPage />} />
                <Route path="account/support" element={<HelpSupportPage />} />
                <Route path="account/support/topic/:topicId" element={<HelpTopicPage />} />
                <Route path="account/support/requests" element={<SupportRequestsPage />} />
                <Route path="account/terms" element={<TermsPrivacyPage />} />
                <Route path="account/about" element={<AboutRahiPage />} />
                <Route path="account/payouts" element={<Navigate to="/provider/wallet" replace />} />
                {/* Backward compatibility aliases */}
                <Route path="listings" element={<Navigate to="/provider/services" replace />} />
                <Route path="listings/create" element={<Navigate to="/provider/services/new" replace />} />
                <Route path="profile" element={<Navigate to="/provider/account" replace />} />
              </Route>
            </Route>
          </Route>
        </Route>

        {/* Full-Width Desktop Business Web Portal (Scoped Dynamic Category Theme) */}
        <Route element={<RequireAuth />}>
          <Route element={<RequireRole role="provider" />}>
            <Route
              path="/business"
              element={
                <ProviderWorkspaceProvider>
                  <BusinessPortalLayout>
                    <BusinessDashboardPage />
                  </BusinessPortalLayout>
                </ProviderWorkspaceProvider>
              }
            />
            <Route
              path="/business/food/add"
              element={
                <ProviderWorkspaceProvider>
                  <BusinessPortalLayout>
                    <FoodWizardPage variant="desktop" />
                  </BusinessPortalLayout>
                </ProviderWorkspaceProvider>
              }
            />
            <Route
              path="/business/stay/add"
              element={
                <ProviderWorkspaceProvider>
                  <BusinessPortalLayout>
                    <StayWizardPage variant="desktop" />
                  </BusinessPortalLayout>
                </ProviderWorkspaceProvider>
              }
            />
            <Route
              path="/business/ride/add"
              element={
                <ProviderWorkspaceProvider>
                  <BusinessPortalLayout>
                    <RideWizardPage variant="desktop" />
                  </BusinessPortalLayout>
                </ProviderWorkspaceProvider>
              }
            />
            <Route
              path="/business/:category/:module"
              element={
                <ProviderWorkspaceProvider>
                  <BusinessPortalLayout>
                    <BusinessModuleRoute />
                  </BusinessPortalLayout>
                </ProviderWorkspaceProvider>
              }
            />
          </Route>
        </Route>

        {/* Internal, Preview & Admin Routes (Full-Width Web Views) */}
        <Route path="/preview" element={<PreviewPage />} />
        <Route path="/screen-board" element={<ScreenBoardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin-laptop" element={<AdminLaptopMockupPage />} />

        {/* Enterprise Web Admin Portal */}
        <Route path="/admin-portal/login" element={<AdminLoginPage />} />
        <Route path="/admin-portal/forgot-password" element={<AdminForgotPasswordPage />} />
        <Route path="/admin-portal/reset-password" element={<AdminResetPasswordPage />} />
        <Route path="/admin-portal/2fa" element={<AdminTwoFactorPage />} />
        <Route path="/admin-portal/two-factor" element={<AdminTwoFactorPage />} />
        <Route path="/admin-portal/session-expired" element={<AdminSessionExpiredPage />} />
        <Route path="/admin-portal/access-denied" element={<AdminAccessDeniedPage />} />
        <Route path="/admin-portal/account-locked" element={<AdminAccountLockedPage />} />

        <Route path="/admin-portal" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <AdminRequirePermission moduleId="dashboard">
                  <AdminDashboardPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="analytics"
              element={
                <AdminRequirePermission moduleId="analytics">
                  <AdminAnalyticsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="users"
              element={
                <AdminRequirePermission moduleId="users">
                  <AdminUsersPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="users/:id"
              element={
                <AdminRequirePermission moduleId="users">
                  <AdminCustomerDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="providers"
              element={
                <AdminRequirePermission moduleId="providers">
                  <AdminProvidersPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="providers/:id"
              element={
                <AdminRequirePermission moduleId="providers">
                  <AdminProviderDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="verifications"
              element={
                <AdminRequirePermission moduleId="verifications">
                  <AdminVerificationsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="verifications/:id"
              element={
                <AdminRequirePermission moduleId="verifications">
                  <AdminVerificationDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="listings"
              element={
                <AdminRequirePermission moduleId="listings">
                  <AdminListingsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="listings/:id"
              element={
                <AdminRequirePermission moduleId="listings">
                  <AdminListingDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="unlocks"
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlocksPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="unlocks/:id"
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlockDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="bookings"
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlocksPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="bookings/:id"
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlockDetailPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="reviews"
              element={
                <AdminRequirePermission moduleId="reviews">
                  <AdminReviewsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="transactions"
              element={
                <AdminRequirePermission moduleId="transactions">
                  <AdminTransactionsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="wallets"
              element={
                <AdminRequirePermission moduleId="wallets">
                  <AdminWalletsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="referrals"
              element={
                <AdminRequirePermission moduleId="referrals">
                  <AdminReferralsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="support"
              element={
                <AdminRequirePermission moduleId="support">
                  <AdminSupportPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="notifications"
              element={
                <AdminRequirePermission moduleId="notifications">
                  <AdminNotificationsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="notifications/create"
              element={
                <AdminRequirePermission moduleId="notifications" action="create">
                  <AdminNotificationsPage initialCompose />
                </AdminRequirePermission>
              }
            />
            <Route
              path="reports"
              element={
                <AdminRequirePermission moduleId="reports">
                  <AdminReportsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="roles"
              element={
                <AdminRequirePermission moduleId="roles">
                  <AdminRolesPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="audit-logs"
              element={
                <AdminRequirePermission moduleId="audit_logs">
                  <AdminAuditLogsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path="settings"
              element={
                <AdminRequirePermission moduleId="settings">
                  <AdminSettingsPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>

        <Route path="/admin/customers" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="users">
                  <AdminUsersPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path=":id"
              element={
                <AdminRequirePermission moduleId="users">
                  <AdminCustomerDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/providers" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="providers">
                  <AdminProvidersPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path=":id"
              element={
                <AdminRequirePermission moduleId="providers">
                  <AdminProviderDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/verifications" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="verifications">
                  <AdminVerificationsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path=":id"
              element={
                <AdminRequirePermission moduleId="verifications">
                  <AdminVerificationDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/listings" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="listings">
                  <AdminListingsPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path=":id"
              element={
                <AdminRequirePermission moduleId="listings">
                  <AdminListingDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/unlocks" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlocksPage />
                </AdminRequirePermission>
              }
            />
            <Route
              path=":id"
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminUnlockDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/disputes/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="bookings">
                  <AdminDisputeDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/reviews/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="reviews">
                  <AdminReviewDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/transactions/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="transactions">
                  <AdminTransactionDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/wallets/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="wallets">
                  <AdminWalletDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/referrals/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="referrals">
                  <AdminReferralDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/support/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="support">
                  <AdminSupportDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>
        <Route path="/admin/reports/:id" element={<AdminRequireAuth />}>
          <Route element={<AdminPortalLayout />}>
            <Route
              index
              element={
                <AdminRequirePermission moduleId="reports">
                  <AdminReportDetailPage />
                </AdminRequirePermission>
              }
            />
          </Route>
        </Route>

        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="/screen-explorer" element={<ScreenExplorerPage />} />
        <Route path="/figma-export" element={<FigmaExportPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
