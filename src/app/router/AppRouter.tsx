import { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { RequireAuth, RequireRole } from './RouteGuards';
import { SplashPage } from '@/features/splash/SplashPage';
import { LanguageSelectionPage } from '@/features/onboarding/LanguageSelectionPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { RoleChoicePage } from '@/features/onboarding/RoleChoicePage';
import { AuthPage } from '@/features/auth/AuthPage';
import { AccountSetupPage } from '@/features/auth/AccountSetupPage';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { ProviderLayout } from '@/layouts/ProviderLayout';
import { MobileAppShell } from '@/layouts/MobileAppShell';
import { PreviewPage } from '@/features/preview/PreviewPage';
import { ScreenBoardPage } from '@/features/screen-board/ScreenBoardPage';
import { CustomerHomePage } from '@/features/discovery/CustomerHomePage';
import { CategoryDiscoveryPage } from '@/features/discovery/CategoryDiscoveryPage';
import { SavedListingsPage } from '@/features/discovery/SavedListingsPage';
import { ListingDetailPage } from '@/features/listings/ListingDetailPage';
import { CheckoutPage } from '@/features/payments/CheckoutPage';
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
import { AddressFormPage, SavedAddressesPage } from '@/features/account/SavedAddressesPage';
import { LanguageSettingsPage } from '@/features/account/AccountPreferencesPages';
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
import { RideWizardPage } from '@/features/provider-services/RideWizardPage';
import { StayWizardPage } from '@/features/provider-services/StayWizardPage';
import { ServicePreviewPage } from '@/features/provider-services/ServicePreviewPage';
import { ProviderCheckoutPage } from '@/features/provider-services/ProviderCheckoutPage';
import { ManageServicePage } from '@/features/provider-services/ManageServicePage';
import { ServiceEditRouterPage } from '@/features/provider-services/ServiceEditRouterPage';
import { ServiceAvailabilityPage } from '@/features/provider-services/ServiceAvailabilityPage';
import { ServiceRenewPage } from '@/features/provider-services/ServiceRenewPage';
import { ServiceAnalyticsPage } from '@/features/provider-services/ServiceAnalyticsPage';
import { ProviderAccountPage } from '@/features/provider-account/ProviderAccountPage';
import { ProviderDocumentsPage } from '@/features/provider-account/ProviderDocumentsPage';
import { ProviderVehiclesPage } from '@/features/provider-account/ProviderVehiclesPage';
import { ProviderReviewsPage } from '@/features/provider-account/ProviderReviewsPage';
import { AdminPage } from '@/features/admin/AdminPage';
import { DesignSystemPage } from '@/design-system/DesignSystemPage';
import { ScreenExplorerPage } from '@/features/admin/ScreenExplorerPage';
import { Button } from '@/components/ui/Button';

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

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<MobileAppShell />}>
          <Route path="/" element={<Navigate to="/splash" replace />} />
          <Route path="/splash" element={<SplashPage />} />
          <Route path="/language" element={<LanguageSelectionPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/role-choice" element={<RoleChoicePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/setup" element={<AccountSetupPage />} />

          {/* Customer Workspace */}
          <Route element={<RequireAuth />}>
            <Route path="/app" element={<CustomerLayout />}>
              <Route index element={<CustomerHomePage />} />
              <Route path="food" element={<CustomerHomePage routeCategory="food" />} />
              <Route path="ride" element={<CustomerHomePage routeCategory="ride" />} />
              <Route path="stay" element={<CustomerHomePage routeCategory="stay" />} />
              <Route path="search" element={<CategoryDiscoveryPage />} />
              <Route path="saved" element={<SavedListingsPage />} />
              <Route path="listings/:id" element={<ListingDetailPage />} />
              <Route path="checkout/:id" element={<CheckoutPage />} />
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
              <Route path="account/addresses" element={<SavedAddressesPage />} />
              <Route path="account/addresses/new" element={<AddressFormPage />} />
              <Route path="account/addresses/:addressId" element={<AddressFormPage />} />
              <Route path="account/language" element={<LanguageSettingsPage />} />
              <Route path="account/appearance" element={<Navigate to="/app/settings" replace />} />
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

            {/* Provider Workspace */}
            <Route element={<RequireRole role="provider" />}>
              <Route path="/provider" element={<ProviderLayout />}>
                <Route index element={<ProviderDashboardPage />} />
                <Route path="verification" element={<ProviderVerificationPage />} />
                <Route path="verification/identity" element={<ProviderVerificationPage />} />
                <Route path="verification/status" element={<ProviderVerificationPage />} />
                <Route path="services" element={<ProviderListingsPage />} />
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
                <Route path="checkout/:id" element={<ProviderCheckoutPage />} />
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
                {/* Backward compatibility aliases */}
                <Route path="listings" element={<Navigate to="/provider/services" replace />} />
                <Route path="listings/create" element={<Navigate to="/provider/services/new" replace />} />
                <Route path="profile" element={<Navigate to="/provider/account" replace />} />
              </Route>
            </Route>
          </Route>
        </Route>

        {/* Internal, Preview & Admin Routes (Full-Width Web Views) */}
        <Route path="/preview" element={<PreviewPage />} />
        <Route path="/screen-board" element={<ScreenBoardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="/screen-explorer" element={<ScreenExplorerPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
