import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ChevronDown,
  MapPin as LucideMapPin,
  Menu,
  Mic,
  Search,
  X as LucideX,
} from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import {
  ArrowRight,
  Bell,
  CaretDown,
  Compass,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Microphone,
  SlidersHorizontal,
  Star,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { ServiceCategory } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { useVoiceStore } from '@/stores/useVoiceStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { FilterChip } from '@/components/ui/Controls';
import { EmptyState, ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { ListingCard } from '@/components/shared/ListingCard';
import { HorizontalCarousel } from '@/components/shared/HorizontalCarousel';
import { CampaignBannerCarousel } from './CampaignBannerCarousel';
import { DiscoveryMap } from './DiscoveryMap';
import { FilterBottomSheet } from './FilterBottomSheet';
import {
  applyModuleFiltersAndSort,
  countActiveModuleFilters,
  createDefaultModuleFilters,
  MODULE_DEFAULT_MAX_PRICE,
  type UnifiedModuleFilterState,
} from './filterTypes';
import { SERVICE_THEMES } from './serviceTheme';
import { cn } from '@/utils/cn';

const SERVICE_META: Record<
  ServiceCategory,
  {
    searchPlaceholder: { en: string; hi: string };
    rotatingHints: string[];
    quickSuggestions: string[];
    subcategories: Array<{ id: string; label: string; dotColor?: string }>;
    recommendedTitle: { en: string; hi: string };
    availableTitle: { en: string; hi: string };
    voiceHint: string;
  }
> = {
  food: {
    searchPlaceholder: {
      en: 'Search homemade meals, thalis, poha...',
      hi: 'घर का खाना, थाली, पोहा खोजें...',
    },
    rotatingHints: [
      'Search "Rajma Chawal" or "Puri Sabji"',
      'Try "Samosa" or "Special Thali"',
      'Search "Dosa" or "New Palasia"',
    ],
    quickSuggestions: ['Rajma Chawal', 'Puri Sabji', 'Samosa', 'Thali', 'Dosa'],
    subcategories: [
      { id: 'all', label: 'All Food' },
      { id: 'thali', label: 'Thali' },
      { id: 'veg', label: 'Veg', dotColor: '#059669' },
      { id: 'non_veg', label: 'Non-Veg', dotColor: '#DC2626' },
      { id: 'chinese', label: 'Chinese' },
      { id: 'south', label: 'South Indian' },
      { id: 'snacks', label: 'Snacks' },
    ],
    recommendedTitle: { en: 'Recommended', hi: 'पसंदीदा भोजन' },
    availableTitle: { en: 'Nearby Food', hi: 'पास में भोजन' },
    voiceHint: 'food',
  },
  ride: {
    searchPlaceholder: {
      en: 'Where are you going? Search routes...',
      hi: 'कहाँ जाना है? रूट या शहर खोजें...',
    },
    rotatingHints: [
      'Where are you going? Search routes...',
      'Try "Bhopal" or "Vijay Nagar"',
      'Search "Sedan" or "Carpool"',
    ],
    quickSuggestions: ['Bhopal', 'Vijay Nagar', 'Rajwada', 'Sedan'],
    subcategories: [
      { id: 'all', label: 'All Rides' },
      { id: 'highway', label: 'Highway' },
      { id: 'carpool', label: 'City Carpool' },
      { id: 'sedan', label: 'AC Sedan' },
    ],
    recommendedTitle: { en: 'Popular Rides', hi: 'प्रमुख राइड्स' },
    availableTitle: { en: 'Nearby Rides', hi: 'पास में राइड्स' },
    voiceHint: 'ride',
  },
  stay: {
    searchPlaceholder: {
      en: 'Search rooms, studios, flats near you...',
      hi: 'कमरे, स्टूडियो या फ्लैट खोजें...',
    },
    rotatingHints: [
      'Search rooms, studios, flats...',
      'Try "Furnished" or "Bhawarkua"',
      'Search "1BHK" or "New Palasia"',
    ],
    quickSuggestions: ['Furnished', 'Studio', 'Bhawarkua', 'New Palasia'],
    subcategories: [
      { id: 'all', label: 'All Stays' },
      { id: 'room', label: 'Private Room' },
      { id: 'studio', label: 'Studio / 1BHK' },
      { id: 'furnished', label: 'Furnished' },
      { id: 'students', label: 'Student Friendly' },
    ],
    recommendedTitle: { en: 'Recommended', hi: 'पसंदीदा आवास' },
    availableTitle: { en: 'Nearby Stays', hi: 'पास में कमरे' },
    voiceHint: 'stay',
  },
};

export function CustomerHomePage({
  routeCategory,
  exportFilterSheetOpen = false,
  exportSearchOpen = false,
}: {
  routeCategory?: ServiceCategory;
  exportFilterSheetOpen?: boolean;
  exportSearchOpen?: boolean;
}) {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';

  const currentUser = useAuthStore((s) => s.currentUser);
  const { currentLocation, searchRadiusKm, setSearchRadiusKm } = useLocationStore();
  const {
    activeCategory,
    setActiveCategory,
    viewMode,
    setViewMode,
    filters,
    updateFilters,
    savedListingIds,
    toggleSavedListing,
  } = useDiscoveryStore();
  const walletBalanceMinor = usePaymentStore((s) => s.walletBalanceMinor);
  const setLocationModalOpen = useUIStore((s) => s.setLocationModalOpen);
  const addToast = useUIStore((s) => s.addToast);
  const openVoice = useVoiceStore((s) => s.openAssistant);
  const outletCtx = useOutletContext<{ onOpenCustomerMenu?: () => void } | undefined>();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { isPhoneFrame, portalContainer } = useMobileFrame();

  const [quickFilter, setQuickFilter] = useState<'nearest' | 'available_now' | 'top_rated' | 'price'>('nearest');
  const [activeSubcat, setActiveSubcat] = useState<string>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(exportFilterSheetOpen);
  const [searchOpen, setSearchOpen] = useState(exportSearchOpen);
  const [hintIdx, setHintIdx] = useState(0);

  // Module-specific Filter Sheet state
  const [moduleFilters, setModuleFilters] = useState<UnifiedModuleFilterState>(() =>
    createDefaultModuleFilters('food'),
  );

  // Dedicated Ride (Travel) & Stay Search States
  const [rideFrom, setRideFrom] = useState('Indore');
  const [rideTo, setRideTo] = useState('');
  const [rideDate, setRideDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [stayCheckIn, setStayCheckIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [stayStayType, setStayStayType] = useState<'any' | 'private_room' | 'studio'>('any');

  useEffect(() => {
    if (searchOpen || filters.query || isFigmaExportActive()) return;
    const id = window.setInterval(() => setHintIdx((i) => i + 1), 2800);
    return () => window.clearInterval(id);
  }, [searchOpen, filters.query]);

  // Keep store activeCategory synchronized with direct category routes (/app/food, /app/ride, /app/stay)
  useEffect(() => {
    if (routeCategory && activeCategory !== routeCategory) {
      setActiveCategory(routeCategory);
    }
  }, [routeCategory, activeCategory, setActiveCategory]);

  const serviceCategory: ServiceCategory =
    routeCategory ??
    (activeCategory === 'ride' || activeCategory === 'stay' ? activeCategory : 'food');

  useEffect(() => {
    setActiveSubcat('all');
    setModuleFilters(createDefaultModuleFilters(serviceCategory));
  }, [serviceCategory]);

  const meta = SERVICE_META[serviceCategory];
  const serviceTheme = SERVICE_THEMES[serviceCategory];
  const walletBalance = Math.round(walletBalanceMinor / 100);

  // Base query within max 25 km so FilterBottomSheet calculates accurate dynamic result counts
  const baseDiscoveryQuery = useQuery({
    queryKey: ['discover-base', currentLocation.id, serviceCategory, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: {
          category: serviceCategory,
          query: '',
          maxDistanceKm: 25,
          sortBy: 'distance',
          verifiedOnly: false,
        },
        userId: currentUser?.id,
      }),
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listNotifications(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });
  const unreadNotifications = (notificationsQuery.data ?? []).filter((n) => !n.isRead).length;

  const baseCategoryItems = useMemo(() => {
    let list = [...(baseDiscoveryQuery.data ?? [])];

    if (serviceCategory === 'ride' && rideFrom.trim()) {
      const fromNeedle = rideFrom.trim().toLowerCase();
      list = list.filter((item) => {
        if (item.listing.category !== 'ride') return true;
        const originHaystack = `${item.listing.origin.area} ${item.listing.origin.city} ${item.listing.origin.label} ${item.listing.routeStops.join(' ')}`.toLowerCase();
        return originHaystack.includes(fromNeedle);
      });
    }

    if (serviceCategory === 'ride' && rideTo.trim()) {
      const toNeedle = rideTo.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.listing.category !== 'ride' ||
          item.listing.destination.label.toLowerCase().includes(toNeedle) ||
          item.listing.routeStops.some((s) => s.toLowerCase().includes(toNeedle)),
      );
    }

    if (serviceCategory === 'stay' && stayStayType !== 'any') {
      list = list.filter(
        (item) =>
          item.listing.category !== 'stay' || item.listing.propertyType === stayStayType,
      );
    }

    return list;
  }, [baseDiscoveryQuery.data, serviceCategory, rideFrom, rideTo, stayStayType]);

  const availableRideDates = useMemo(
    () =>
      Array.from(
        new Set(
          (baseDiscoveryQuery.data ?? [])
            .filter((item) => item.listing.category === 'ride')
            .map((item) =>
              item.listing.category === 'ride' ? item.listing.departureAt.slice(0, 10) : '',
            ),
        ),
      ).filter(Boolean),
    [baseDiscoveryQuery.data],
  );

  const items = useMemo(() => {
    let list = applyModuleFiltersAndSort(
      baseCategoryItems,
      serviceCategory,
      moduleFilters,
      filters.query,
    );

    if (activeSubcat !== 'all') {
      list = list.filter((item) => {
        const { listing } = item;
        const text = `${listing.title} ${listing.description}`.toLowerCase();
        if (listing.category === 'food') {
          if (activeSubcat === 'thali') return text.includes('thali') || text.includes('platter') || text.includes('puri');
          if (activeSubcat === 'veg') return listing.dietary.includes('veg');
          if (activeSubcat === 'non_veg') return !listing.dietary.includes('veg');
          if (activeSubcat === 'indian') return listing.cuisine.toLowerCase().includes('indian') || listing.cuisine.toLowerCase().includes('malwa');
          if (activeSubcat === 'south') return listing.cuisine.toLowerCase().includes('south');
          if (activeSubcat === 'chinese') return listing.cuisine.toLowerCase().includes('chinese') || text.includes('chinese') || text.includes('chowmein');
          if (activeSubcat === 'snacks') return listing.mealType === 'snacks' || listing.mealType === 'breakfast';
        }
        if (listing.category === 'ride') {
          if (activeSubcat === 'electric') {
            return listing.vehicle.fuelType === 'electric' || text.includes('electric') || text.includes('ev');
          }
          if (activeSubcat === 'auto') {
            return text.includes('auto') || text.includes('piaggio') || text.includes('rickshaw');
          }
          if (activeSubcat === 'sedan') return listing.vehicle.vehicleType === 'sedan';
          if (activeSubcat === 'hatchback') return listing.vehicle.vehicleType === 'hatchback';
          if (activeSubcat === 'suv') return listing.vehicle.vehicleType === 'suv';
          if (activeSubcat === 'highway') return listing.estimatedDurationMinutes >= 90;
          if (activeSubcat === 'carpool') return listing.estimatedDurationMinutes < 90 || text.includes('carpool');
        }
        if (listing.category === 'stay') {
          if (activeSubcat === '1bhk') return listing.propertyType === '1bhk' || listing.bedrooms === 1;
          if (activeSubcat === '2bhk') return listing.propertyType === '2bhk' && listing.bedrooms <= 2;
          if (activeSubcat === '4bhk') return listing.bedrooms >= 4 || text.includes('4bhk');
          if (activeSubcat === 'hall') return text.includes('hall');
          if (activeSubcat === 'room') return listing.propertyType === 'private_room';
          if (activeSubcat === 'pg') return listing.propertyType === 'pg' || text.includes('pg');
          if (activeSubcat === 'studio') return listing.propertyType === 'studio';
          if (activeSubcat === 'furnished') return listing.furnishing === 'furnished';
          if (activeSubcat === 'students') return listing.preferredTenants === 'students';
        }
        return true;
      });
    }

    if (quickFilter === 'available_now') {
      list = list.filter((item) => {
        if (item.listing.category === 'food') return item.listing.availableServings > 0;
        if (item.listing.category === 'ride') return item.listing.availableSeats > 0;
        return true;
      });
    } else if (quickFilter === 'top_rated') {
      list = [...list].sort((a, b) => b.provider.ratingAverage - a.provider.ratingAverage);
    }

    return list;
  }, [baseCategoryItems, serviceCategory, moduleFilters, filters.query, activeSubcat, quickFilter]);

  const activeFilterCount = useMemo(
    () =>
      countActiveModuleFilters(serviceCategory, moduleFilters) +
      (activeSubcat !== 'all' ? 1 : 0),
    [serviceCategory, moduleFilters, activeSubcat],
  );

  const recommendedItems = useMemo(() => {
    const base = baseDiscoveryQuery.data ?? items;
    const approved = base.filter((item) => item.provider.verificationStatus === 'approved');
    const source = approved.length > 0 ? approved : base;
    return source.slice(0, 6);
  }, [baseDiscoveryQuery.data, items]);

  const visualCategoriesByService: Record<
    ServiceCategory,
    Array<{ id: string; label: string; image: string; dotColor?: string }>
  > = {
    food: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/2148734740.jpg',
      },
      {
        id: 'thali',
        label: lang === 'hi' ? 'थाली' : 'Thali',
        image: '/assets/traditional-indian-food-platter-with-rice-chicken-curry-potatoes.png',
      },
      {
        id: 'veg',
        label: lang === 'hi' ? 'वेज' : 'Veg',
        image: '/assets/2148821544.jpg',
        dotColor: '#15803D',
      },
      {
        id: 'non_veg',
        label: lang === 'hi' ? 'नॉन-वेज' : 'Non-Veg',
        image: '/assets/food/food-thali.jpg',
        dotColor: '#DC2626',
      },
      {
        id: 'chinese',
        label: lang === 'hi' ? 'चाइनीज़' : 'Chinese',
        image: '/assets/2148821546.jpg',
      },
      {
        id: 'south',
        label: lang === 'hi' ? 'साउथ इंडियन' : 'South Indian',
        image: '/assets/food/food-south.jpg',
      },
      {
        id: 'snacks',
        label: lang === 'hi' ? 'नाश्ता' : 'Snacks',
        image: '/assets/38731.jpg',
      },
    ],
    ride: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/rides/ride-sedan.jpg',
      },
      {
        id: 'electric',
        label: lang === 'hi' ? 'इलेक्ट्रिक' : 'Electric',
        image: '/assets/rides/ride-ev.jpg',
      },
      {
        id: 'auto',
        label: lang === 'hi' ? 'ऑटो' : 'Auto',
        image: '/assets/rides/ride-auto.jpg',
      },
      {
        id: 'sedan',
        label: lang === 'hi' ? 'सेडान' : 'Sedan',
        image: '/assets/rides/ride-sedan.jpg',
      },
      {
        id: 'hatchback',
        label: lang === 'hi' ? 'हैचबैक' : 'Hatchback',
        image: '/assets/2148296603.jpg',
      },
      {
        id: 'suv',
        label: lang === 'hi' ? 'एसयूवी' : 'SUV',
        image: '/assets/onboarding/onboarding-ride.jpg',
      },
      {
        id: 'highway',
        label: lang === 'hi' ? 'हाईवे' : 'Highway',
        image: '/assets/rides/ride-sedan.jpg',
      },
    ],
    stay: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/stays/stay-studio.jpg',
      },
      {
        id: '1bhk',
        label: '1BHK',
        image: '/assets/10836.jpg',
      },
      {
        id: '2bhk',
        label: '2BHK',
        image: '/assets/stays/stay-studio.jpg',
      },
      {
        id: '4bhk',
        label: '4BHK',
        image: '/assets/32151.jpg',
      },
      {
        id: 'hall',
        label: lang === 'hi' ? 'हॉल' : 'Hall',
        image: '/assets/stays/stay-hall.jpg',
      },
      {
        id: 'room',
        label: lang === 'hi' ? 'सिंगल रूम' : 'Single Room',
        image: '/assets/2294.jpg',
      },
      {
        id: 'pg',
        label: lang === 'hi' ? 'पीजी रूम' : 'PG Room',
        image: '/assets/12633.jpg',
      },
      {
        id: 'furnished',
        label: lang === 'hi' ? 'फर्निश्ड' : 'Furnished',
        image: '/assets/stays/stay-room.jpg',
      },
    ],
  };

  const visualCategories = visualCategoriesByService[serviceCategory];

  const topProviders = useMemo(() => {
    const map = new Map<
      string,
      { provider: (typeof items)[number]['provider']; leadListingId: string; leadListingImage: string }
    >();
    for (const item of items) {
      if (!map.has(item.provider.id)) {
        map.set(item.provider.id, {
          provider: item.provider,
          leadListingId: item.listing.id,
          leadListingImage: item.listing.images[0] || '/assets/food/food-thali.jpg',
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.provider.ratingAverage - a.provider.ratingAverage)
      .slice(0, 4);
  }, [items]);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);

  const handleToggleSave = (id: string) => {
    if (!isAuthenticated || !currentUser) {
      openAuthSheet('/app/saved');
      return;
    }
    const added = toggleSavedListing(id);
    addToast({
      title: added ? 'Saved to your list' : 'Removed from saved',
      variant: 'default',
    });
  };

  const handleGuestClickCapture: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (isAuthenticated && currentUser) return;
    const anchor = (e.target as HTMLElement | null)?.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    const isPublicRoute =
      href === '/app' ||
      href === '/app/food' ||
      href === '/app/ride' ||
      href === '/app/stay' ||
      href.startsWith('/app/search') ||
      href.startsWith('/app/listings/');
    if (!isPublicRoute) {
      e.preventDefault();
      e.stopPropagation();
      openAuthSheet(href);
    }
  };

  const heroArtSrc =
    serviceCategory === 'food'
      ? '/assets/2148734740.jpg'
      : serviceCategory === 'ride'
        ? '/assets/2148296603.jpg'
        : '/assets/10836.jpg';

  return (
    <div className="w-full" onClickCapture={handleGuestClickCapture}>
      {/* Continuous Full-Bleed Hero Header + Search + Campaign Banner themed per service */}
      <section className={cn('relative w-full text-white transition-colors duration-300', serviceTheme.heroGradient)}>
        {/* Clipped Decorative Artwork Layer behind Header, Search & Banner */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className={cn('absolute -right-8 top-[86px] h-[206px] w-[206px] overflow-hidden rounded-full border-2', serviceTheme.vignetteBorder)}>
            <img
              src={heroArtSrc}
              alt=""
              draggable={false}
              className="h-full w-full object-cover opacity-80"
            />
            <div className={cn('absolute inset-0 bg-gradient-to-l from-transparent', serviceTheme.vignetteFade)} />
            <div className={cn('absolute inset-x-0 top-0 h-16 bg-gradient-to-b to-transparent', serviceTheme.topFade)} />
          </div>

          <svg
            viewBox="0 0 393 290"
            fill="none"
            className="absolute inset-0 h-full w-full opacity-35"
          >
            <path
              d="M-12 268 C 95 224, 220 278, 398 206"
              stroke={serviceTheme.waveHex}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Compact Location + Wallet + Avatar Header */}
        <header
          className={cn(
            'relative z-10 flex items-center justify-between gap-2.5 px-4 pb-3',
            isPhoneFrame ? 'pt-[56px]' : 'pt-4 md:pt-5',
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            {outletCtx?.onOpenCustomerMenu && (
              <button
                type="button"
                onClick={outletCtx.onOpenCustomerMenu}
                aria-label="Open menu"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25 cursor-pointer"
              >
                <Menu size={20} strokeWidth={2.1} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="flex min-w-0 flex-col items-start text-left cursor-pointer group"
            >
              <span className="inline-flex items-center gap-1 max-w-full">
                <MapPin className="h-4.5 w-4.5 shrink-0 text-[#F59E0B]" weight="fill" />
                <span className="truncate text-[16px] font-bold leading-tight text-white transition-opacity group-hover:opacity-85">
                  {currentLocation.area}
                </span>
                <CaretDown className="h-3.5 w-3.5 shrink-0 text-white/85" weight="bold" />
              </span>
              <span className="mt-0.5 truncate pl-5.5 text-[14px] font-normal text-white/80 max-w-[190px] sm:max-w-[320px]">
                {currentLocation.city}, {currentLocation.state === 'Madhya Pradesh' ? 'MP' : currentLocation.state}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && currentUser ? (
              <>
                <Link
                  to="/app/wallet"
                  aria-label={`Rahi wallet balance ₹${walletBalance}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[14px] font-bold text-white backdrop-blur-xs hover:bg-white/25"
                >
                  <Wallet className="h-4 w-4 text-[#06B6D4]" weight="fill" />
                  <span>₹{walletBalance}</span>
                </Link>

                <Link
                  to="/app/notifications"
                  aria-label={`Notifications (${unreadNotifications} unread)`}
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
                >
                  <Bell className="h-4.5 w-4.5" weight="bold" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white ring-2 ring-[#0F172A]/40">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link
                  to="/app/profile"
                  aria-label="Account profile"
                  className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-[2.5px] shadow-xs transition-transform active:scale-95"
                >
                  <motion.span
                    aria-hidden="true"
                    animate={reducedMotion ? undefined : { rotate: 360 }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background:
                        serviceCategory === 'food'
                          ? 'conic-gradient(from 0deg, #06B6D4, #F59E0B, #FFFFFF, #06B6D4)'
                          : serviceCategory === 'ride'
                            ? 'conic-gradient(from 0deg, #F59E0B, #E879F9, #FFFFFF, #F59E0B)'
                            : 'conic-gradient(from 0deg, #FDE047, #F472B6, #FFFFFF, #FDE047)',
                    }}
                  />
                  <span className="relative h-full w-full overflow-hidden rounded-full border-[1.5px] border-white bg-white">
                    <img
                      src={currentUser.avatarUrl || '/assets/avatars/user-aarav.jpg'}
                      alt={currentUser.name || 'Account profile'}
                      className="h-full w-full object-cover object-top"
                    />
                  </span>
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthSheet('/app')}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-white/30 bg-white/18 px-3.5 py-1 text-[13.5px] font-semibold text-white backdrop-blur-xs hover:bg-white/28 cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthSheet('/app/profile')}
                  aria-label="Guest avatar — sign in"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/60 bg-white shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  <img
                    src="/assets/onboarding/3d-role-user.jpg"
                    alt="Guest avatar"
                    className="h-full w-full object-cover"
                  />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Service-Specific Visual Search Container */}
        <div className="relative z-30 px-4 pb-2.5">
          {serviceCategory === 'ride' ? (
            <div className="rounded-[16px] bg-white p-3 text-[#111827] shadow-[0_8px_24px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)]">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Pickup origin city or area"
                  placeholder="From (e.g. Indore)"
                  value={rideFrom}
                  onChange={(e) => setRideFrom(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] placeholder:font-medium placeholder:text-[#475569] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7209B7]"
                />
                <button
                  type="button"
                  aria-label="Swap pickup and destination"
                  onClick={() => {
                    const prevFrom = rideFrom;
                    setRideFrom(rideTo || 'Bhopal');
                    setRideTo(prevFrom);
                  }}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#475569] transition-colors hover:bg-[#EBEEF3] hover:text-[#111827] cursor-pointer"
                >
                  <ArrowLeftRight size={20} strokeWidth={1.75} />
                </button>
                <input
                  type="text"
                  aria-label="Destination city or area"
                  placeholder="To (e.g. Bhopal)"
                  value={rideTo}
                  onChange={(e) => setRideTo(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] placeholder:font-medium placeholder:text-[#475569] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7209B7]"
                />
              </div>

              <div className="mt-2.5 flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <DatePicker
                    value={rideDate}
                    onChange={setRideDate}
                    category="ride"
                    title="Select travel date"
                    ariaLabel="Travel date"
                    availableDates={availableRideDates}
                  />
                </div>

                <button
                  type="button"
                  onClick={openVoice}
                  aria-label="Voice search for ride"
                  style={{
                    backgroundColor: `${serviceTheme.primaryHex}14`,
                    color: serviceTheme.primaryHex,
                  }}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-85 cursor-pointer"
                >
                  <Mic size={20} strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/app/search?category=ride')}
                  style={{ backgroundColor: serviceTheme.primaryHex }}
                  className="inline-flex h-11 items-center rounded-[10px] px-4 text-[14px] font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  Find Rides
                </button>
              </div>
            </div>
          ) : serviceCategory === 'stay' ? (
            <div className="rounded-[16px] bg-white p-3 text-[#111827] shadow-[0_8px_24px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)]">
              <div className="flex h-11 items-center gap-2.5 rounded-[10px] bg-[#F5F6F8] px-3">
                <LucideMapPin size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
                <input
                  type="search"
                  aria-label="Where do you want to stay?"
                  placeholder="Where? e.g. Bhawarkua, New Palasia..."
                  value={filters.query}
                  onChange={(e) => updateFilters({ query: e.target.value })}
                  className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[#111827] placeholder:font-medium placeholder:text-[#475569] focus:outline-none"
                />
                {filters.query.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => updateFilters({ query: '' })}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-white cursor-pointer"
                  >
                    <LucideX size={20} strokeWidth={1.75} />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <DatePicker
                    value={stayCheckIn}
                    onChange={setStayCheckIn}
                    category="stay"
                    title="Select move-in date"
                    ariaLabel="Move-in date"
                  />
                </div>

                <button
                  type="button"
                  aria-label="Select property type"
                  onClick={() =>
                    setStayStayType((prev) =>
                      prev === 'any' ? 'private_room' : prev === 'private_room' ? 'studio' : 'any',
                    )
                  }
                  className="inline-flex h-11 items-center gap-1.5 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] hover:bg-[#EBEEF3] transition-colors cursor-pointer"
                >
                  <span>
                    {stayStayType === 'any'
                      ? 'Any Room'
                      : stayStayType === 'private_room'
                        ? 'Private'
                        : '1BHK Studio'}
                  </span>
                  <ChevronDown size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
                </button>

                <button
                  type="button"
                  onClick={openVoice}
                  aria-label="Voice search for stay"
                  style={{
                    backgroundColor: `${serviceTheme.primaryHex}14`,
                    color: serviceTheme.primaryHex,
                  }}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-85 cursor-pointer"
                >
                  <Mic size={20} strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex w-full items-center gap-2 rounded-[16px] bg-white p-1.5 text-[#111827] shadow-[0_8px_24px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)]">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={meta.searchPlaceholder[lang]}
                className="flex h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-[10px] px-2.5 text-left transition-colors hover:bg-[#F5F6F8] cursor-pointer"
              >
                <Search size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-[#475569]">
                  {filters.query
                    ? filters.query
                    : lang === 'hi'
                      ? meta.searchPlaceholder.hi
                      : meta.rotatingHints[hintIdx % meta.rotatingHints.length]}
                </span>
                {filters.query.length > 0 && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label="Clear search"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateFilters({ query: '' });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        updateFilters({ query: '' });
                      }
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#E5E7EB]"
                  >
                    <LucideX size={20} strokeWidth={1.75} />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={openVoice}
                aria-label={`Voice search for ${meta.voiceHint}`}
                style={{
                  backgroundColor: `${serviceTheme.primaryHex}14`,
                  color: serviceTheme.primaryHex,
                }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-opacity hover:opacity-85 cursor-pointer"
              >
                <Mic size={20} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>

        {/* Full-Width Top Slide-Down Search Panel with Close Button */}
        <DialogPrimitive.Root open={searchOpen} modal={!isFigmaExportActive()} onOpenChange={setSearchOpen}>
          <AnimatePresence>
            {searchOpen && (
              <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
                <DialogPrimitive.Overlay asChild>
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px]"
                  />
                </DialogPrimitive.Overlay>

                <DialogPrimitive.Content
                  asChild
                  onOpenAutoFocus={(e) => {
                    if (isFigmaExportActive()) e.preventDefault();
                  }}
                >
                  <motion.div
                    aria-label="Search nearby services"
                    initial={reducedMotion ? false : { y: '-100%' }}
                    animate={{ y: 0 }}
                    exit={reducedMotion ? undefined : { y: '-100%' }}
                    transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      'fixed inset-x-0 top-0 z-50 w-full rounded-b-[20px] border-b border-[var(--rahi-border)] bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] shadow-[var(--rahi-shadow-md)] focus:outline-none',
                      isPhoneFrame ? 'pt-[56px]' : 'safe-top',
                    )}
                  >
                    <DialogPrimitive.Title className="sr-only">
                      Search {serviceCategory} listings
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="sr-only">
                      Type a keyword or tap a suggestion to search nearby listings
                    </DialogPrimitive.Description>

                    {/* Top Search Bar + Close Button */}
                    <div className="flex items-center gap-2 border-b border-[var(--rahi-border)] px-4 py-3">
                      <div className="flex h-[48px] flex-1 items-center gap-2.5 rounded-[12px] border-[1.5px] border-[var(--rahi-action-primary)] bg-[var(--rahi-surface)] px-3.5 focus-within:ring-2 focus-within:ring-[var(--rahi-action-primary)]/20">
                        <MagnifyingGlass className="h-5 w-5 shrink-0 text-[var(--rahi-action-primary)]" weight="bold" />
                        <input
                          type="search"
                          autoFocus
                          aria-label={meta.searchPlaceholder[lang]}
                          placeholder={meta.searchPlaceholder[lang]}
                          value={filters.query}
                          onChange={(e) => updateFilters({ query: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setSearchOpen(false);
                              navigate(`/app/search?category=${serviceCategory}`);
                            }
                          }}
                          className="w-full bg-transparent text-[15px] font-medium text-[var(--rahi-fg)] placeholder:font-normal placeholder:text-[var(--rahi-fg-muted)] focus:outline-none"
                        />
                        {filters.query.length > 0 && (
                          <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => updateFilters({ query: '' })}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-canvas)] cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          openVoice();
                        }}
                        aria-label="Open voice assistant"
                        className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--rahi-cyan-tint)] text-[var(--rahi-cyan-fg)] cursor-pointer"
                      >
                        <Microphone className="h-5 w-5" weight="fill" />
                      </button>

                      <DialogPrimitive.Close asChild>
                        <button
                          type="button"
                          aria-label="Close search"
                          className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
                        >
                          <X className="h-5 w-5" weight="bold" />
                        </button>
                      </DialogPrimitive.Close>
                    </div>

                    {/* Full-Width Scrollable Suggestions & Live Matches */}
                    <div className="max-h-[65vh] overflow-y-auto px-4 py-4 space-y-4">
                      <div>
                        <p className="text-[13px] font-bold uppercase tracking-wider text-[var(--rahi-fg-muted)]">
                          Popular in {serviceCategory}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {meta.quickSuggestions.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                updateFilters({ query: tag });
                                setSearchOpen(false);
                              }}
                              className="rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--rahi-fg)] hover:border-[var(--rahi-action-primary)] hover:text-[var(--rahi-action-primary)] cursor-pointer"
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>

                      {items.length > 0 && (
                        <div className="border-t border-[var(--rahi-border)] pt-3 space-y-1.5">
                          <p className="text-[13px] font-bold uppercase tracking-wider text-[var(--rahi-fg-muted)]">
                            Matching nearby ({items.length})
                          </p>
                          {items.slice(0, 4).map((match) => (
                            <button
                              key={match.listing.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/app/listings/${match.listing.id}`);
                              }}
                              className="flex w-full items-center gap-3 rounded-[12px] p-2 text-left hover:bg-[var(--rahi-surface)] cursor-pointer"
                            >
                              <img
                                src={match.listing.images[0]}
                                alt=""
                                className="h-11 w-11 shrink-0 rounded-[10px] object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[14px] font-semibold text-[var(--rahi-fg)]">
                                  {match.listing.title}
                                </p>
                                <p className="truncate text-[14px] text-[var(--rahi-fg-muted)]">
                                  {match.listing.publicLocation.area} · ₹{Math.round(match.listing.priceMinor / 100)}
                                </p>
                              </div>
                              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--rahi-fg-muted)]" />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-[var(--rahi-border)] pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/app/search?category=${serviceCategory}`);
                          }}
                          className={cn('text-[14px] font-semibold transition-opacity hover:opacity-75 cursor-pointer', serviceTheme.primaryTextClass)}
                        >
                          See all matching listings ({items.length}) →
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </DialogPrimitive.Content>
              </DialogPrimitive.Portal>
            )}
          </AnimatePresence>
        </DialogPrimitive.Root>

        {/* Edge-to-Edge Category Promotional Campaign Carousel */}
        <CampaignBannerCarousel category={serviceCategory} />
      </section>

      {/* Main Content Immediately Below Banner */}
      <div className="space-y-6 px-4 pt-4">
        {/* Single Clean Horizontal Filter Row (Additional filters live inside Filters BottomSheet) */}
        <div
          aria-label="Quick filters"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          <FilterChip
            label={
              activeFilterCount > 0
                ? lang === 'hi'
                  ? `फ़िल्टर (${activeFilterCount})`
                  : `Filters (${activeFilterCount})`
                : lang === 'hi'
                  ? 'फ़िल्टर'
                  : 'Filters'
            }
            icon={<SlidersHorizontal className="h-4 w-4" />}
            selected={activeFilterCount > 0}
            activeClassName={serviceTheme.tintPillClass}
            onClick={() => setFilterSheetOpen(true)}
          />
          <FilterChip
            label={lang === 'hi' ? 'आस-पास' : 'Nearby'}
            selected={quickFilter === 'nearest'}
            activeClassName={serviceTheme.tintPillClass}
            onClick={() => {
              setQuickFilter('nearest');
              setModuleFilters((prev) => ({ ...prev, sortBy: 'distance' }));
            }}
          />
          <FilterChip
            label={lang === 'hi' ? 'अभी उपलब्ध' : 'Available Now'}
            selected={quickFilter === 'available_now'}
            activeClassName={serviceTheme.tintPillClass}
            onClick={() =>
              setQuickFilter((prev) => (prev === 'available_now' ? 'nearest' : 'available_now'))
            }
          />
          <FilterChip
            label={lang === 'hi' ? 'शीर्ष रेटेड' : 'Top Rated'}
            selected={quickFilter === 'top_rated'}
            activeClassName={serviceTheme.tintPillClass}
            onClick={() => {
              setQuickFilter((prev) => {
                const next = prev === 'top_rated' ? 'nearest' : 'top_rated';
                setModuleFilters((f) => ({
                  ...f,
                  sortBy: next === 'top_rated' ? 'top_rated' : 'recommended',
                }));
                return next;
              });
            }}
          />
          <FilterChip
            label={viewMode === 'map' ? 'List' : 'Map'}
            icon={<MapTrifold className="h-4 w-4" />}
            selected={viewMode === 'map'}
            activeClassName={serviceTheme.tintPillClass}
            onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
          />
        </div>

        {/* Removable Applied Filters Row */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {moduleFilters.foodPreference !== 'all' && serviceCategory === 'food' && (
              <button
                type="button"
                onClick={() =>
                  setModuleFilters((prev) => ({ ...prev, foodPreference: 'all' }))
                }
                className={cn(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                  serviceTheme.tintPillClass,
                )}
              >
                <span>{moduleFilters.foodPreference === 'veg' ? 'Veg' : 'Non-Veg'}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {moduleFilters.maxPriceRupees < MODULE_DEFAULT_MAX_PRICE[serviceCategory] && (
              <button
                type="button"
                onClick={() =>
                  setModuleFilters((prev) => ({
                    ...prev,
                    maxPriceRupees: MODULE_DEFAULT_MAX_PRICE[serviceCategory],
                  }))
                }
                className={cn(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                  serviceTheme.tintPillClass,
                )}
              >
                <span>Up to ₹{moduleFilters.maxPriceRupees}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {moduleFilters.maxDistanceKm !== 10 && (
              <button
                type="button"
                onClick={() => {
                  setModuleFilters((prev) => ({ ...prev, maxDistanceKm: 10 }));
                  setSearchRadiusKm(10);
                }}
                className={cn(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                  serviceTheme.tintPillClass,
                )}
              >
                <span>Within {moduleFilters.maxDistanceKm} km</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {moduleFilters.verifiedOnly && (
              <button
                type="button"
                onClick={() => setModuleFilters((prev) => ({ ...prev, verifiedOnly: false }))}
                className={cn(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                  serviceTheme.tintPillClass,
                )}
              >
                <span>Verified only</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setModuleFilters(createDefaultModuleFilters(serviceCategory));
                setActiveSubcat('all');
                setSearchRadiusKm(10);
              }}
              className="text-[14px] font-semibold text-[#475569] hover:text-[#111827] px-1 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}

        {/* Reusable Category-Specific Filter Bottom Sheet */}
        <FilterBottomSheet
          open={filterSheetOpen}
          onOpenChange={setFilterSheetOpen}
          category={serviceCategory}
          appliedFilters={moduleFilters}
          allCategoryItems={baseCategoryItems}
          searchQuery={filters.query}
          onApply={(next) => {
            setModuleFilters(next);
            setSearchRadiusKm(next.maxDistanceKm);
            updateFilters({ verifiedOnly: next.verifiedOnly });
            if (next.sortBy === 'top_rated') setQuickFilter('top_rated');
            else if (next.sortBy === 'price_asc') setQuickFilter('price');
            else if (next.sortBy === 'distance') setQuickFilter('nearest');
          }}
        />

        {/* Listings Content */}
        {baseDiscoveryQuery.isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonLoader key={i} className="h-52 w-full" />
            ))}
          </div>
        ) : baseDiscoveryQuery.isError ? (
          <ErrorState
            description={
              baseDiscoveryQuery.error instanceof Error
                ? baseDiscoveryQuery.error.message
                : 'Could not load nearby listings.'
            }
            onRetry={() => void baseDiscoveryQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-8 w-8" />}
            title="No matches found"
            description={`No ${serviceCategory} listings matched your current filters. Try resetting or widening your criteria.`}
            actionLabel="Reset filters & view all"
            onAction={() => {
              setSearchRadiusKm(25);
              updateFilters({ query: '', verifiedOnly: false });
              setQuickFilter('nearest');
              setActiveSubcat('all');
              setModuleFilters({
                ...createDefaultModuleFilters(serviceCategory),
                maxDistanceKm: 25,
              });
            }}
          />
        ) : viewMode === 'map' ? (
          <DiscoveryMap items={items} radiusKm={searchRadiusKm} />
        ) : (
          <div className="space-y-6">
            {/* Section 1: Equal-Width Fixed Horizontal Recommended Carousel */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {meta.recommendedTitle[lang]}
                </h2>
                <Link
                  to="/app/search"
                  className="text-[14px] font-medium text-[var(--rahi-fg-muted)] transition-colors hover:text-[var(--rahi-fg)]"
                >
                  {lang === 'hi' ? 'सभी देखें' : 'See All'}
                </Link>
              </div>

              <HorizontalCarousel ariaLabel={meta.recommendedTitle[lang]}>
                {recommendedItems.map((item) => (
                  <div
                    key={`rec-${item.listing.id}`}
                    className={cn(
                      'flex shrink-0 snap-start',
                      serviceCategory === 'ride' ? 'w-[288px]' : 'w-[252px]',
                    )}
                  >
                    <ListingCard
                      item={item}
                      isSaved={savedListingIds.includes(item.listing.id)}
                      onToggleSave={handleToggleSave}
                      layout={serviceCategory === 'ride' ? 'rideFull' : 'grid2'}
                    />
                  </div>
                ))}
              </HorizontalCarousel>
            </section>

            {/* Visual Category Carousel Across Food, Travel, and Stay */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[#111827]">
                  {lang === 'hi' ? 'श्रेणियाँ देखें' : 'Explore Categories'}
                </h2>
                {activeSubcat !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveSubcat('all')}
                    style={{ color: serviceTheme.primaryHex }}
                    className="text-[14px] font-medium hover:opacity-80 cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी दिखाएं' : 'Show All'}
                  </button>
                )}
              </div>

              <HorizontalCarousel ariaLabel={`${serviceCategory} categories`}>
                {visualCategories.map((cat) => {
                  const selected = activeSubcat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setActiveSubcat((prev) => (prev === cat.id && cat.id !== 'all' ? 'all' : cat.id))
                      }
                      className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-2 text-center cursor-pointer focus-visible:outline-none"
                    >
                      <div
                        style={
                          selected
                            ? {
                                boxShadow: `0 0 0 2px #FFFFFF, 0 0 0 4px ${serviceTheme.primaryHex}`,
                              }
                            : undefined
                        }
                        className="relative h-[68px] w-[68px] overflow-hidden rounded-full bg-white p-[2px] shadow-[0_2px_10px_rgba(15,23,42,0.08)] transition-[box-shadow,transform] duration-200 ease-out group-hover:shadow-[0_6px_16px_rgba(15,23,42,0.12)] active:scale-95"
                      >
                        <img
                          src={cat.image}
                          alt={cat.label}
                          draggable={false}
                          className="h-full w-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        {cat.dotColor && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-[4px] bg-white shadow-xs"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: cat.dotColor }}
                            />
                          </span>
                        )}
                      </div>
                      <span
                        style={selected ? { color: serviceTheme.primaryHex } : undefined}
                        className={cn(
                          'text-[14px] leading-[20px] line-clamp-1 transition-colors',
                          selected ? 'font-bold' : 'font-medium text-[#111827]',
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </HorizontalCarousel>
            </section>

            {/* Section 2: Available Nearby */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {meta.availableTitle[lang]}
                </h2>
                <Link
                  to={`/app/search?category=${serviceCategory}`}
                  className="text-[14px] font-medium text-[var(--rahi-fg-muted)] transition-colors hover:text-[var(--rahi-fg)]"
                >
                  {lang === 'hi' ? 'सभी देखें' : 'See All'}
                </Link>
              </div>

              <HorizontalCarousel ariaLabel={meta.availableTitle[lang]}>
                {items.map((item) => (
                  <div
                    key={item.listing.id}
                    className={cn(
                      'flex shrink-0 snap-start',
                      serviceCategory === 'ride' ? 'w-[288px]' : 'w-[252px]',
                    )}
                  >
                    <ListingCard
                      item={item}
                      isSaved={savedListingIds.includes(item.listing.id)}
                      onToggleSave={handleToggleSave}
                      layout={serviceCategory === 'ride' ? 'rideFull' : 'grid2'}
                    />
                  </div>
                ))}
              </HorizontalCarousel>
            </section>

            {/* Section 3: Side-Image Quick Picks */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {lang === 'hi' ? 'मुख्य पसंद' : 'Quick Picks'}
                </h2>
                <Link
                  to={`/app/search?category=${serviceCategory}`}
                  className="text-[14px] font-medium text-[var(--rahi-fg-muted)] transition-colors hover:text-[var(--rahi-fg)]"
                >
                  {lang === 'hi' ? 'सभी देखें' : 'See All'}
                </Link>
              </div>

              <div className={cn('grid grid-cols-1 gap-3', !isPhoneFrame && 'md:grid-cols-2')}>
                {items.slice(0, 3).map((item) => (
                  <ListingCard
                    key={`side-${item.listing.id}`}
                    item={item}
                    isSaved={savedListingIds.includes(item.listing.id)}
                    onToggleSave={handleToggleSave}
                    layout="sideImage"
                  />
                ))}
              </div>
            </section>

            {/* Section 4: Top Providers (Clean 2-Up Row Grid with User Portrait, Name & Rating) */}
            {topProviders.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {lang === 'hi' ? 'प्रमुख सेवा प्रदाता' : 'Top Providers'}
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {topProviders.slice(0, 2).map(({ provider, leadListingId, leadListingImage }) => (
                    <Link
                      key={provider.id}
                      to={`/app/listings/${leadListingId}`}
                      className="group relative flex h-[196px] flex-col justify-end overflow-hidden rounded-[14px] bg-[#0F172A] shadow-[0_2px_10px_rgba(15,23,42,0.08)] transition-[box-shadow,transform] duration-200 ease-out hover:shadow-[0_10px_24px_rgba(15,23,42,0.14)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
                    >
                      <img
                        src={provider.avatarUrl || leadListingImage}
                        alt={provider.displayName}
                        className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.05]"
                        loading={isFigmaExportActive() ? 'eager' : 'lazy'}
                      />

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/50 to-transparent"
                      />

                      <div className="relative z-10 p-3">
                        <p className="text-[15px] font-semibold leading-[20px] text-white truncate">
                          {provider.displayName}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[14px] font-medium text-white/95">
                          <Star className="h-3.5 w-3.5 text-[#F59E0B]" weight="fill" />
                          <span>{provider.ratingAverage.toFixed(1)}</span>
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
