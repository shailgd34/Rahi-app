import type { SupportedLanguage } from '@/types/domain';

export type BoardRoleFilter = 'All' | 'Public' | 'Customer' | 'Provider' | 'Admin' | 'System';

export type BoardScreenPreset =
  | 'splash'
  | 'language'
  | 'onboarding_food'
  | 'onboarding_ride'
  | 'onboarding_stay'
  | 'auth_welcome'
  | 'auth_phone'
  | 'auth_otp'
  | 'auth_otp_error'
  | 'account_setup'
  | 'customer_home'
  | 'food_discovery'
  | 'ride_discovery'
  | 'stay_discovery'
  | 'map_view'
  | 'empty_search'
  | 'saved_listings'
  | 'listing_locked'
  | 'payment_unlock_sheet'
  | 'payment_failed'
  | 'listing_unlocked'
  | 'payments_history'
  | 'messages_chat'
  | 'provider_dashboard'
  | 'provider_verification_pending'
  | 'provider_verification_approved'
  | 'create_food'
  | 'create_ride'
  | 'create_stay'
  | 'publish_payment'
  | 'listing_management'
  | 'notifications'
  | 'voice_assistant'
  | 'accessibility_settings'
  | 'profile'
  | 'settings'
  | 'dark_mode_home'
  | 'hindi_home'
  | 'offline_state';

export interface BoardScreenItem {
  id: string;
  name: string;
  module: string;
  role: Exclude<BoardRoleFilter, 'All'>;
  route: string;
  status: 'Implemented';
  preset: BoardScreenPreset;
  themeOverride?: 'light' | 'dark';
  langOverride?: SupportedLanguage;
  stateLabel?: string;
}

export interface BoardJourneySection {
  id: string;
  title: string;
  subtitle: string;
  module: string;
  screens: BoardScreenItem[];
}

export const BOARD_JOURNEYS: BoardJourneySection[] = [
  {
    id: 'journey-launch',
    title: '01 · Splash, Language & Onboarding',
    subtitle: 'First-launch experience introducing Food, Ride, and Stay with authentic imagery',
    module: 'Launch & Onboarding',
    screens: [
      { id: 'SCR-01', name: 'Animated Brand Splash', module: 'Launch', role: 'Public', route: '/splash?replay=1', status: 'Implemented', preset: 'splash', themeOverride: 'dark' },
      { id: 'SCR-03A', name: 'Onboarding — Food', module: 'Onboarding', role: 'Public', route: '/onboarding', status: 'Implemented', preset: 'onboarding_food' },
      { id: 'SCR-03B', name: 'Onboarding — Ride', module: 'Onboarding', role: 'Public', route: '/onboarding', status: 'Implemented', preset: 'onboarding_ride' },
      { id: 'SCR-03C', name: 'Onboarding — Stay', module: 'Onboarding', role: 'Public', route: '/onboarding', status: 'Implemented', preset: 'onboarding_stay' },
      { id: 'SCR-02', name: 'Language Selection', module: 'Onboarding', role: 'Public', route: '/language', status: 'Implemented', preset: 'language' },
    ],
  },
  {
    id: 'journey-auth',
    title: '02 · Authentication & Account Setup',
    subtitle: 'Phone/Email sign-in, OTP verification states, and role + location setup',
    module: 'Auth & Setup',
    screens: [
      { id: 'SCR-04A', name: 'Welcome & Demo Login', module: 'Auth', role: 'Public', route: '/auth', status: 'Implemented', preset: 'auth_welcome' },
      { id: 'SCR-04B', name: 'Phone Number Sign-In', module: 'Auth', role: 'Public', route: '/auth', status: 'Implemented', preset: 'auth_phone' },
      { id: 'SCR-04C', name: 'OTP Verification', module: 'Auth', role: 'Public', route: '/auth', status: 'Implemented', preset: 'auth_otp' },
      { id: 'SCR-04D', name: 'Invalid OTP State', module: 'Auth', role: 'Public', route: '/auth', status: 'Implemented', preset: 'auth_otp_error', stateLabel: 'Error State' },
      { id: 'SCR-05', name: 'Profile, Role & Location Setup', module: 'Setup', role: 'Public', route: '/setup', status: 'Implemented', preset: 'account_setup' },
    ],
  },
  {
    id: 'journey-discovery',
    title: '03 · Customer Discovery, Search & Maps',
    subtitle: 'Location-based nearby feed, category homes, map discovery, and saved searches',
    module: 'Discovery',
    screens: [
      { id: 'SCR-06', name: 'Customer Home', module: 'Discovery', role: 'Customer', route: '/app', status: 'Implemented', preset: 'customer_home' },
      { id: 'SCR-07', name: 'Food Discovery', module: 'Food', role: 'Customer', route: '/app/food', status: 'Implemented', preset: 'food_discovery' },
      { id: 'SCR-08', name: 'Ride Discovery', module: 'Ride', role: 'Customer', route: '/app/ride', status: 'Implemented', preset: 'ride_discovery' },
      { id: 'SCR-09', name: 'Stay Discovery', module: 'Stay', role: 'Customer', route: '/app/stay', status: 'Implemented', preset: 'stay_discovery' },
      { id: 'SCR-10A', name: 'Map Discovery View', module: 'Discovery', role: 'Customer', route: '/app', status: 'Implemented', preset: 'map_view' },
      { id: 'SCR-10B', name: 'Empty Search Results', module: 'Search', role: 'Customer', route: '/app/search', status: 'Implemented', preset: 'empty_search', stateLabel: 'Empty State' },
      { id: 'SCR-11', name: 'Saved Listings & Alerts', module: 'Discovery', role: 'Customer', route: '/app/saved', status: 'Implemented', preset: 'saved_listings' },
    ],
  },
  {
    id: 'journey-unlock-chat',
    title: '04 · Listing Details, ₹9 Contact Unlock & Messaging',
    subtitle: 'Privacy-first locked preview, ₹9 simulated payment, unlocked contact, and chat',
    module: 'Payments & Messaging',
    screens: [
      { id: 'SCR-12A', name: 'Stay Detail (Locked)', module: 'Stay', role: 'Customer', route: '/app/listings/lst-stay-1', status: 'Implemented', preset: 'listing_locked' },
      { id: 'SCR-12B', name: '₹9 Unlock Payment Sheet', module: 'Payments', role: 'Customer', route: '/app/listings/lst-stay-1', status: 'Implemented', preset: 'payment_unlock_sheet' },
      { id: 'SCR-12C', name: 'Payment Failed State', module: 'Payments', role: 'Customer', route: '/app/listings/lst-stay-1', status: 'Implemented', preset: 'payment_failed', stateLabel: 'Error State' },
      { id: 'SCR-12D', name: 'Stay Detail (Unlocked)', module: 'Stay', role: 'Customer', route: '/app/listings/lst-stay-1', status: 'Implemented', preset: 'listing_unlocked', stateLabel: 'Unlocked' },
      { id: 'SCR-14', name: 'Payments & Receipts', module: 'Payments', role: 'Customer', route: '/app/payments', status: 'Implemented', preset: 'payments_history' },
      { id: 'SCR-13', name: 'Messages & Chat', module: 'Messaging', role: 'Customer', route: '/app/messages', status: 'Implemented', preset: 'messages_chat' },
    ],
  },
  {
    id: 'journey-provider',
    title: '05 · Simplified Service Provider & 4-Step Publishing',
    subtitle: 'Minimal dashboard, conversational Hindi/English AI, 4-step Food/Ride/Stay forms, ₹50 Food plan',
    module: 'Provider',
    screens: [
      { id: 'SCR-19', name: 'Provider Dashboard', module: 'Provider', role: 'Provider', route: '/provider', status: 'Implemented', preset: 'provider_dashboard' },
      { id: 'SCR-20A', name: 'Verification Pending', module: 'Verification', role: 'Provider', route: '/provider/verification', status: 'Implemented', preset: 'provider_verification_pending', stateLabel: 'Pending' },
      { id: 'SCR-20B', name: 'Verification Approved', module: 'Verification', role: 'Provider', route: '/provider/verification', status: 'Implemented', preset: 'provider_verification_approved', stateLabel: 'Approved' },
      { id: 'SCR-22A', name: 'Add Food Service', module: 'Food', role: 'Provider', route: '/provider/services/new/food', status: 'Implemented', preset: 'create_food' },
      { id: 'SCR-22B', name: 'Add Ride Service', module: 'Ride', role: 'Provider', route: '/provider/services/new/ride', status: 'Implemented', preset: 'create_ride' },
      { id: 'SCR-22C', name: 'Add Stay Service', module: 'Stay', role: 'Provider', route: '/provider/services/new/stay', status: 'Implemented', preset: 'create_stay' },
      { id: 'SCR-22D', name: '₹50 Listing Plan Checkout', module: 'Payments', role: 'Provider', route: '/provider/services/new', status: 'Implemented', preset: 'publish_payment' },
      { id: 'SCR-21', name: 'My Services', module: 'Services', role: 'Provider', route: '/provider/services', status: 'Implemented', preset: 'listing_management' },
    ],
  },
  {
    id: 'journey-system',
    title: '06 · Notifications, Voice, Accessibility, Profile & States',
    subtitle: 'In-app alerts, multilingual voice assistant, WCAG settings, dark mode, Hindi, and offline state',
    module: 'System & Settings',
    screens: [
      { id: 'SCR-15', name: 'Notifications Centre', module: 'Notifications', role: 'Customer', route: '/app/notifications', status: 'Implemented', preset: 'notifications' },
      { id: 'OVL-01', name: 'Voice Assistant Sheet', module: 'Voice', role: 'System', route: '/app', status: 'Implemented', preset: 'voice_assistant' },
      { id: 'SCR-18', name: 'Accessibility Settings', module: 'Accessibility', role: 'Customer', route: '/app/accessibility', status: 'Implemented', preset: 'accessibility_settings' },
      { id: 'SCR-16', name: 'Account Profile', module: 'Profile', role: 'Customer', route: '/app/profile', status: 'Implemented', preset: 'profile' },
      { id: 'SCR-17', name: 'Settings & Support', module: 'Settings', role: 'Customer', route: '/app/settings', status: 'Implemented', preset: 'settings' },
      { id: 'STT-01', name: 'Dark Mode Home', module: 'System States', role: 'Customer', route: '/preview?route=/app&theme=dark', status: 'Implemented', preset: 'dark_mode_home', themeOverride: 'dark', stateLabel: 'Dark Mode' },
      { id: 'STT-02', name: 'Hindi Language Home', module: 'System States', role: 'Customer', route: '/preview?route=/app&lang=hi', status: 'Implemented', preset: 'hindi_home', langOverride: 'hi', stateLabel: 'हिन्दी' },
      { id: 'STT-03', name: 'Offline State Banner', module: 'System States', role: 'System', route: '/app', status: 'Implemented', preset: 'offline_state', stateLabel: 'Offline' },
    ],
  },
];
