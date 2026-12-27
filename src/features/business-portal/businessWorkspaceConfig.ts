import {
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  Car,
  ClipboardCheck,
  DoorOpen,
  FileBarChart2,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  Package,
  Route,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Truck,
  UserCheck,
  UtensilsCrossed,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type {
  FoodEstablishment,
  Listing,
  ProviderProfile,
  ServiceCategory,
  StayProperty,
} from '@/types/domain';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  path: string;
  mobilePath?: string;
  icon: LucideIcon;
  section?: 'Operations' | 'Finance & Feedback' | 'Account';
}

export interface BusinessWorkspaceConfig {
  category: ServiceCategory;
  workspaceLabel: string;
  shortLabel: string;
  dashboardTitle: string;
  primaryHex: string;
  lightHex: string;
  pressedHex: string;
  subtleHex: string;
  borderHex: string;
  gradientCss: string;
  tintBadgeClass: string;
  navItems: WorkspaceNavItem[];
}

export const BUSINESS_WORKSPACES: Record<ServiceCategory, BusinessWorkspaceConfig> = {
  food: {
    category: 'food',
    workspaceLabel: 'Food Management',
    shortLabel: 'Food',
    dashboardTitle: 'Kitchens & Food Operations',
    primaryHex: '#1E3A8A',
    lightHex: '#2563EB',
    pressedHex: '#172554',
    subtleHex: '#EFF6FF',
    borderHex: '#BFDBFE',
    gradientCss: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)',
    tintBadgeClass: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800/60',
    navItems: [
      { id: 'dashboard', label: 'Overview', path: '/business', mobilePath: '/provider', icon: LayoutDashboard, section: 'Operations' },
      { id: 'items', label: 'My Services', path: '/business/food/items', mobilePath: '/provider/services', icon: Store, section: 'Operations' },
      { id: 'menus', label: 'Menu & Categories', path: '/business/food/menus', mobilePath: '/provider/menu', icon: UtensilsCrossed, section: 'Operations' },
      { id: 'orders', label: 'Orders', path: '/business/food/orders', mobilePath: '/provider/bookings', icon: ShoppingBag, section: 'Operations' },
      { id: 'fulfillment', label: 'Pickup & Delivery', path: '/business/food/fulfillment', mobilePath: '/provider/bookings', icon: Truck, section: 'Operations' },
      { id: 'availability', label: 'Availability & Hours', path: '/business/food/availability', mobilePath: '/provider/menu', icon: Calendar, section: 'Operations' },
      { id: 'earnings', label: 'Earnings', path: '/business/food/earnings', mobilePath: '/provider/wallet', icon: BarChart3, section: 'Finance & Feedback' },
      { id: 'settlements', label: 'Transactions & Settlements', path: '/business/food/settlements', mobilePath: '/provider/wallet', icon: Wallet, section: 'Finance & Feedback' },
      { id: 'reports', label: 'Reports & History', path: '/business/food/reports', mobilePath: '/provider/bookings', icon: FileBarChart2, section: 'Finance & Feedback' },
      { id: 'reviews', label: 'Ratings & Reviews', path: '/business/food/reviews', mobilePath: '/provider/reviews', icon: Star, section: 'Finance & Feedback' },
      { id: 'notifications', label: 'Notifications', path: '/business/food/notifications', mobilePath: '/provider/notifications', icon: Bell, section: 'Account' },
      { id: 'profile', label: 'Business Profile', path: '/business/food/profile', mobilePath: '/provider/account', icon: Building2, section: 'Account' },
      { id: 'settings', label: 'Settings', path: '/business/food/settings', mobilePath: '/provider/account', icon: Settings, section: 'Account' },
      { id: 'support', label: 'Help & Support', path: '/business/food/support', mobilePath: '/provider/account/support', icon: HelpCircle, section: 'Account' },
    ],
  },
  stay: {
    category: 'stay',
    workspaceLabel: 'Stay Management',
    shortLabel: 'Stay',
    dashboardTitle: 'Properties & Hospitality Operations',
    primaryHex: '#BE185D',
    lightHex: '#E11D48',
    pressedHex: '#9D174D',
    subtleHex: '#FFF1F2',
    borderHex: '#FECDD3',
    gradientCss: 'linear-gradient(135deg, #E11D48 0%, #BE185D 100%)',
    tintBadgeClass: 'bg-[#FFF1F2] text-[#BE185D] border-[#FECDD3] dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/60',
    navItems: [
      { id: 'dashboard', label: 'Overview', path: '/business', mobilePath: '/provider', icon: LayoutDashboard, section: 'Operations' },
      { id: 'properties', label: 'My Services & Properties', path: '/business/stay/properties', mobilePath: '/provider/services', icon: Store, section: 'Operations' },
      { id: 'room-types', label: 'Room Types', path: '/business/stay/room-types', mobilePath: '/provider/services', icon: BedDouble, section: 'Operations' },
      { id: 'inventory', label: 'Rooms & Room Grid', path: '/business/stay/inventory', mobilePath: '/provider/services', icon: Package, section: 'Operations' },
      { id: 'reservations', label: 'Reservations', path: '/business/stay/reservations', mobilePath: '/provider/bookings', icon: CalendarCheck, section: 'Operations' },
      { id: 'calendar', label: 'Availability Calendar', path: '/business/stay/calendar', mobilePath: '/provider/services', icon: Calendar, section: 'Operations' },
      { id: 'checkins', label: 'Check-in & Checkout', path: '/business/stay/checkins', mobilePath: '/provider/bookings', icon: DoorOpen, section: 'Operations' },
      { id: 'maintenance', label: 'Room Maintenance', path: '/business/stay/maintenance', mobilePath: '/provider/services', icon: Wrench, section: 'Operations' },
      { id: 'earnings', label: 'Earnings', path: '/business/stay/earnings', mobilePath: '/provider/wallet', icon: BarChart3, section: 'Finance & Feedback' },
      { id: 'settlements', label: 'Transactions & Settlements', path: '/business/stay/settlements', mobilePath: '/provider/wallet', icon: Wallet, section: 'Finance & Feedback' },
      { id: 'reports', label: 'Reports & History', path: '/business/stay/reports', mobilePath: '/provider/bookings', icon: FileBarChart2, section: 'Finance & Feedback' },
      { id: 'reviews', label: 'Ratings & Reviews', path: '/business/stay/reviews', mobilePath: '/provider/reviews', icon: Star, section: 'Finance & Feedback' },
      { id: 'notifications', label: 'Notifications', path: '/business/stay/notifications', mobilePath: '/provider/notifications', icon: Bell, section: 'Account' },
      { id: 'profile', label: 'Business Profile', path: '/business/stay/profile', mobilePath: '/provider/account', icon: Building2, section: 'Account' },
      { id: 'settings', label: 'Settings', path: '/business/stay/settings', mobilePath: '/provider/account', icon: Settings, section: 'Account' },
      { id: 'support', label: 'Help & Support', path: '/business/stay/support', mobilePath: '/provider/account/support', icon: HelpCircle, section: 'Account' },
    ],
  },
  ride: {
    category: 'ride',
    workspaceLabel: 'Ride Management',
    shortLabel: 'Ride',
    dashboardTitle: 'Fleet & Shared Trips Operations',
    primaryHex: '#4C1D95',
    lightHex: '#7C3AED',
    pressedHex: '#3B0764',
    subtleHex: '#F5F3FF',
    borderHex: '#DDD6FE',
    gradientCss: 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)',
    tintBadgeClass: 'bg-[#F5F3FF] text-[#4C1D95] border-[#DDD6FE] dark:bg-violet-950/50 dark:text-violet-200 dark:border-violet-800/60',
    navItems: [
      { id: 'dashboard', label: 'Overview', path: '/business', mobilePath: '/provider', icon: LayoutDashboard, section: 'Operations' },
      { id: 'vehicles', label: 'Vehicles', path: '/business/ride/vehicles', mobilePath: '/provider/account/vehicles', icon: Car, section: 'Operations' },
      { id: 'drivers', label: 'Drivers', path: '/business/ride/drivers', mobilePath: '/provider/account/vehicles', icon: UserCheck, section: 'Operations' },
      { id: 'trips', label: 'My Services & Trips', path: '/business/ride/trips', mobilePath: '/provider/services', icon: Route, section: 'Operations' },
      { id: 'bookings', label: 'Bookings & Requests', path: '/business/ride/bookings', mobilePath: '/provider/bookings', icon: ClipboardCheck, section: 'Operations' },
      { id: 'availability', label: 'Availability Calendar', path: '/business/ride/availability', mobilePath: '/provider/services', icon: MapPin, section: 'Operations' },
      { id: 'earnings', label: 'Earnings', path: '/business/ride/earnings', mobilePath: '/provider/wallet', icon: BarChart3, section: 'Finance & Feedback' },
      { id: 'settlements', label: 'Transactions & Settlements', path: '/business/ride/settlements', mobilePath: '/provider/wallet', icon: Wallet, section: 'Finance & Feedback' },
      { id: 'reports', label: 'Reports & History', path: '/business/ride/reports', mobilePath: '/provider/bookings', icon: FileBarChart2, section: 'Finance & Feedback' },
      { id: 'reviews', label: 'Ratings & Reviews', path: '/business/ride/reviews', mobilePath: '/provider/reviews', icon: Star, section: 'Finance & Feedback' },
      { id: 'notifications', label: 'Notifications', path: '/business/ride/notifications', mobilePath: '/provider/notifications', icon: Bell, section: 'Account' },
      { id: 'profile', label: 'Business Profile', path: '/business/ride/profile', mobilePath: '/provider/account', icon: Building2, section: 'Account' },
      { id: 'settings', label: 'Settings', path: '/business/ride/settings', mobilePath: '/provider/account', icon: Settings, section: 'Account' },
      { id: 'support', label: 'Help & Support', path: '/business/ride/support', mobilePath: '/provider/account/support', icon: HelpCircle, section: 'Account' },
    ],
  },
};

export function resolveEnabledCategories(params: {
  provider?: ProviderProfile | null;
  listings?: Listing[];
  foodEstablishments?: FoodEstablishment[];
  stayProperties?: StayProperty[];
}): ServiceCategory[] {
  const found = new Set<ServiceCategory>();
  for (const cat of params.provider?.categories ?? []) {
    found.add(cat);
  }
  for (const listing of params.listings ?? []) {
    found.add(listing.category);
  }
  if ((params.foodEstablishments?.length ?? 0) > 0) {
    found.add('food');
  }
  if ((params.stayProperties?.length ?? 0) > 0) {
    found.add('stay');
  }
  if ((params.provider?.savedVehicles?.length ?? 0) > 0) {
    found.add('ride');
  }

  const ordered: ServiceCategory[] = ['food', 'stay', 'ride'];
  const result = ordered.filter((c) => found.has(c));
  return result.length > 0 ? result : ['food'];
}

export function getWorkspaceCssVars(config: BusinessWorkspaceConfig): React.CSSProperties {
  return {
    '--raahi-biz-primary': config.primaryHex,
    '--raahi-biz-light': config.lightHex,
    '--raahi-biz-pressed': config.pressedHex,
    '--raahi-biz-subtle': config.subtleHex,
    '--raahi-biz-border': config.borderHex,
    '--raahi-biz-gradient': config.gradientCss,
    '--raahi-primary': config.primaryHex,
    '--raahi-primary-light': config.lightHex,
    '--raahi-primary-pressed': config.pressedHex,
    '--raahi-primary-subtle': config.subtleHex,
    '--raahi-primary-border': config.borderHex,
    '--raahi-primary-gradient': config.gradientCss,
    '--rahi-grad-primary': config.gradientCss,
  } as React.CSSProperties;
}
