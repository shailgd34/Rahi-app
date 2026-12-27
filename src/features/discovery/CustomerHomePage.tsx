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
import type { ServiceCategory, StayListing } from '@/types/domain';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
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
import { DiscoveryCard, DiscoveryCarousel } from '@/components/shared/DiscoveryCard';
import { ListingCard } from '@/components/shared/ListingCard';
import { TaxiServiceCard } from '@/components/shared/TaxiServiceCard';
import { HorizontalCarousel } from '@/components/shared/HorizontalCarousel';
import { CampaignBannerCarousel } from './CampaignBannerCarousel';
import { DiscoveryMap } from './DiscoveryMap';
import { FilterBottomSheet } from './FilterBottomSheet';
import { TaxiRequestSheet } from './TaxiRequestSheet';
import { useTaxiPrototypeStore, type TaxiServiceItem } from '@/stores/useTaxiPrototypeStore';
import {
  buildLocationAutocompleteSuggestions,
  fuzzyMatchesQuery,
  getSearchPlaceholder,
  getStayGuestCapacity,
  matchesStayCheckInAndOut,
} from './searchEngine';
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
      en: getSearchPlaceholder('food'),
      hi: 'घर का खाना, थाली, पोहा खोजें...',
    },
    rotatingHints: [
      'Search food or dishes',
      'Try "Rajma Chawal" or "Puri Sabji"',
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
      en: getSearchPlaceholder('ride'),
      hi: 'कहाँ जाना है? रूट या शहर खोजें...',
    },
    rotatingHints: [
      'Where are you going?',
      'Try "Bhopal" or "Vijay Nagar"',
      'Search "Sedan" or "Carpool"',
    ],
    quickSuggestions: ['Bhopal', 'Ujjain', 'Vijay Nagar', 'Sedan'],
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
      en: getSearchPlaceholder('stay'),
      hi: 'कमरे, स्टूडियो या फ्लैट खोजें...',
    },
    rotatingHints: [
      'Search destination or property',
      'Try "Ujjain", "Bhawarkua" or "Homestay"',
      'Search "1BHK" or "Wi-Fi"',
    ],
    quickSuggestions: ['Ujjain', 'Furnished', 'Homestay', 'Bhawarkua', 'New Palasia'],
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
  const [staySearchFocused, setStaySearchFocused] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const [selectedTaxiForRequest, setSelectedTaxiForRequest] = useState<TaxiServiceItem | null>(null);
  const taxiServices = useTaxiPrototypeStore((s) => s.taxiServices);

  // Module-specific Filter Sheet state
  const [moduleFilters, setModuleFilters] = useState<UnifiedModuleFilterState>(() =>
    createDefaultModuleFilters('food'),
  );

  // Store-synced Ride & Stay search values (preserved when opening listing details & returning)
  const rideFrom = filters.rideOrigin ?? currentLocation.city;
  const rideTo = filters.rideDestination ?? '';
  const rideDate = filters.rideDate ?? '';
  const rideSeats = filters.minSeats ?? 1;
  const stayCheckIn = filters.stayCheckIn ?? '';
  const stayGuests = filters.stayGuests ?? 1;
  const stayStayType: 'any' | StayListing['propertyType'] = filters.propertyType ?? 'any';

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
    const defaults = createDefaultModuleFilters(serviceCategory);
    if (serviceCategory === 'ride') {
      defaults.ridePickupArea = filters.rideOrigin ?? '';
      defaults.rideDestinationArea = filters.rideDestination ?? '';
      defaults.rideDate = filters.rideDate ?? '';
      defaults.rideMinSeats = filters.minSeats ?? 1;
    } else if (serviceCategory === 'stay') {
      defaults.stayArea = filters.stayArea ?? '';
      defaults.stayMoveInDate = filters.stayCheckIn ?? '';
      defaults.stayCheckOutDate = filters.stayCheckOut ?? '';
      defaults.stayGuests = filters.stayGuests ?? 1;
    }
    setModuleFilters(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceCategory]);

  const meta = SERVICE_META[serviceCategory];
  const serviceTheme = SERVICE_THEMES[serviceCategory];
  const walletBalance = Math.round(walletBalanceMinor / 100);

  // Broad base query so cross-city searches (e.g. Ujjain Stay or Bhopal/Ujjain Ride) and local 10km browse both work cleanly
  const baseDiscoveryQuery = useQuery({
    queryKey: ['discover-base', currentLocation.id, serviceCategory, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: {
          category: serviceCategory,
          query: '',
          maxDistanceKm: 250,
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
      list = list.filter((item) => {
        if (item.listing.category !== 'ride') return true;
        const originHaystack = `${item.listing.origin.area} ${item.listing.origin.city} ${item.listing.origin.label} ${item.listing.pickupPoints.join(' ')} ${item.listing.routeStops.join(' ')}`;
        return fuzzyMatchesQuery(originHaystack, rideFrom);
      });
    }

    if (serviceCategory === 'ride' && rideTo.trim()) {
      list = list.filter((item) => {
        if (item.listing.category !== 'ride') return true;
        const destHay = `${item.listing.destination.area} ${item.listing.destination.city} ${item.listing.destination.label} ${item.listing.dropoffPoints.join(' ')} ${item.listing.routeStops.join(' ')} ${item.listing.title} ${item.listing.vehicle.makeModel}`;
        return fuzzyMatchesQuery(destHay, rideTo);
      });
    }

    if (serviceCategory === 'ride' && rideDate.trim()) {
      list = list.filter(
        (item) =>
          item.listing.category !== 'ride' ||
          item.listing.departureAt.slice(0, 10) === rideDate.trim(),
      );
    }

    if (serviceCategory === 'ride' && rideSeats > 1) {
      list = list.filter(
        (item) => item.listing.category !== 'ride' || item.listing.availableSeats >= rideSeats,
      );
    }

    if (serviceCategory === 'stay' && stayStayType !== 'any') {
      list = list.filter(
        (item) => item.listing.category !== 'stay' || item.listing.propertyType === stayStayType,
      );
    }

    if (serviceCategory === 'stay' && stayCheckIn.trim()) {
      list = list.filter(
        (item) =>
          item.listing.category !== 'stay' ||
          matchesStayCheckInAndOut(item.listing.availableFrom, stayCheckIn, filters.stayCheckOut),
      );
    }

    if (serviceCategory === 'stay' && stayGuests > 1) {
      list = list.filter(
        (item) =>
          item.listing.category !== 'stay' ||
          getStayGuestCapacity(item.listing.bedrooms, item.listing.propertyType) >= stayGuests,
      );
    }

    return list;
  }, [
    baseDiscoveryQuery.data,
    serviceCategory,
    rideFrom,
    rideTo,
    rideDate,
    rideSeats,
    stayStayType,
    stayCheckIn,
    filters.stayCheckOut,
    stayGuests,
  ]);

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

  const effectiveQuery = activeCategory === serviceCategory ? filters.query : '';

  const staySuggestions = useMemo(
    () =>
      serviceCategory === 'stay'
        ? buildLocationAutocompleteSuggestions(
            effectiveQuery,
            PRESET_INDIAN_LOCATIONS,
            (baseDiscoveryQuery.data ?? []).map((d) => d.listing),
            'stay',
          )
        : [],
    [serviceCategory, effectiveQuery, baseDiscoveryQuery.data],
  );

  const items = useMemo(() => {
    let list = applyModuleFiltersAndSort(
      baseCategoryItems,
      serviceCategory,
      moduleFilters,
      effectiveQuery,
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
  }, [baseCategoryItems, serviceCategory, moduleFilters, effectiveQuery, activeSubcat, quickFilter]);

  const activeFilterCount = useMemo(
    () =>
      countActiveModuleFilters(serviceCategory, moduleFilters) +
      (activeSubcat !== 'all' ? 1 : 0),
    [serviceCategory, moduleFilters, activeSubcat],
  );

  const hasFoodOrStaySearch = Boolean(
    effectiveQuery.trim() ||
      (serviceCategory === 'ride' &&
        (rideTo.trim() || rideDate.trim() || rideSeats > 1)) ||
      (serviceCategory === 'stay' &&
        (stayStayType !== 'any' || stayCheckIn.trim() || stayGuests > 1)),
  );

  const recommendedItems = useMemo(() => {
    const localBase = (baseDiscoveryQuery.data ?? []).filter((d) => d.distanceKm <= 25);
    const base = hasFoodOrStaySearch ? items : localBase.length > 0 ? localBase : items;
    const approved = base.filter((item) => item.provider.verificationStatus === 'approved');
    const source = approved.length > 0 ? approved : base;
    return source.slice(0, 6);
  }, [baseDiscoveryQuery.data, items, hasFoodOrStaySearch]);

  const visualCategoriesByService: Record<
    ServiceCategory,
    Array<{ id: string; label: string; image: string; dotColor?: string }>
  > = {
    food: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/food/puri-sabji.webp',
      },
      {
        id: 'thali',
        label: lang === 'hi' ? 'थाली' : 'Thali',
        image: '/assets/food/special-thali.webp',
      },
      {
        id: 'veg',
        label: lang === 'hi' ? 'वेज' : 'Veg',
        image: '/assets/food/rajma-chawal.webp',
        dotColor: '#15803D',
      },
      {
        id: 'non_veg',
        label: lang === 'hi' ? 'नॉन-वेज' : 'Non-Veg',
        image: '/assets/food/paneer-naan.webp',
        dotColor: '#DC2626',
      },
      {
        id: 'chinese',
        label: lang === 'hi' ? 'चाइनीज़' : 'Chinese',
        image: '/assets/food/veg-chowmein.webp',
      },
      {
        id: 'south',
        label: lang === 'hi' ? 'साउथ इंडियन' : 'South Indian',
        image: '/assets/food/masala-dosa.webp',
      },
      {
        id: 'snacks',
        label: lang === 'hi' ? 'नाश्ता' : 'Snacks',
        image: '/assets/food/samosa-chai.webp',
      },
    ],
    ride: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/rides/indore-bhopal-sedan.webp',
      },
      {
        id: 'electric',
        label: lang === 'hi' ? 'इलेक्ट्रिक' : 'Electric',
        image: '/assets/rides/electric-cab.webp',
      },
      {
        id: 'auto',
        label: lang === 'hi' ? 'ऑटो' : 'Auto',
        image: '/assets/rides/auto-rickshaw.webp',
      },
      {
        id: 'sedan',
        label: lang === 'hi' ? 'सेडान' : 'Sedan',
        image: '/assets/rides/ac-sedan.webp',
      },
      {
        id: 'hatchback',
        label: lang === 'hi' ? 'हैचबैक' : 'Hatchback',
        image: '/assets/rides/city-hatchback.webp',
      },
      {
        id: 'suv',
        label: lang === 'hi' ? 'एसयूवी' : 'SUV',
        image: '/assets/rides/taxi-innova-suv.webp',
      },
      {
        id: 'highway',
        label: lang === 'hi' ? 'हाईवे' : 'Highway',
        image: '/assets/rides/honda-city.webp',
      },
    ],
    stay: [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी' : 'All',
        image: '/assets/stays/family-homestay.webp',
      },
      {
        id: '1bhk',
        label: '1BHK',
        image: '/assets/stays/flat-1bhk.webp',
      },
      {
        id: '2bhk',
        label: '2BHK',
        image: '/assets/stays/flat-2bhk.webp',
      },
      {
        id: '4bhk',
        label: '4BHK',
        image: '/assets/stays/flat-4bhk.webp',
      },
      {
        id: 'hall',
        label: lang === 'hi' ? 'हॉल' : 'Hall',
        image: '/assets/stays/stay-hall.webp',
      },
      {
        id: 'room',
        label: lang === 'hi' ? 'सिंगल रूम' : 'Single Room',
        image: '/assets/stays/single-room.webp',
      },
      {
        id: 'pg',
        label: lang === 'hi' ? 'पीजी रूम' : 'PG Room',
        image: '/assets/stays/pg-room.webp',
      },
      {
        id: 'furnished',
        label: lang === 'hi' ? 'फर्निश्ड' : 'Furnished',
        image: '/assets/stays/furnished-room.webp',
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
          leadListingImage: item.listing.images[0] || '/assets/food/special-thali.webp',
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.provider.ratingAverage - a.provider.ratingAverage)
      .slice(0, 4);
  }, [items]);

  // Data-driven discovery carousel items (only shown when real matching listings exist)
  const foodSourceCards = useMemo(() => {
    if (serviceCategory !== 'food') return [];
    const foodItems = (baseDiscoveryQuery.data ?? []).filter(
      (i) => i.listing.category === 'food',
    );
    const defs = [
      {
        id: 'restaurant' as const,
        label: lang === 'hi' ? 'रेस्टोरेंट' : 'Restaurants',
        foodSource: 'restaurant_hotel' as const,
        image: '/assets/food/cat-restaurant.webp',
        matches: (l: (typeof foodItems)[number]['listing']) =>
          l.category === 'food' &&
          l.foodSource === 'restaurant_hotel' &&
          !(l.kitchenOrBusinessName ?? '').toLowerCase().includes('hotel'),
      },
      {
        id: 'homemade' as const,
        label: lang === 'hi' ? 'घर का खाना' : 'Homemade Food',
        foodSource: 'homemade' as const,
        image: '/assets/food/cat-homemade.webp',
        matches: (l: (typeof foodItems)[number]['listing']) =>
          l.category === 'food' && (l.foodSource === 'homemade' || l.isHomemade === true),
      },
      {
        id: 'tiffin' as const,
        label: lang === 'hi' ? 'टिफिन सेवा' : 'Tiffin Services',
        foodSource: 'tiffin_service' as const,
        image: '/assets/food/cat-tiffin.webp',
        matches: (l: (typeof foodItems)[number]['listing']) =>
          l.category === 'food' &&
          (l.foodSource === 'tiffin_service' ||
            l.mealType === 'tiffin' ||
            (l.kitchenOrBusinessName ?? '').toLowerCase().includes('tiffin')),
      },
      {
        id: 'hotel_kitchen' as const,
        label: lang === 'hi' ? 'होटल किचन' : 'Hotel Kitchens',
        foodSource: 'hotel_kitchen' as const,
        image: '/assets/food/cat-hotel-kitchen.webp',
        matches: (l: (typeof foodItems)[number]['listing']) =>
          l.category === 'food' &&
          (l.foodSource === 'hotel_kitchen' ||
            (l.kitchenOrBusinessName ?? '').toLowerCase().includes('hotel') ||
            (l.foodSource === 'restaurant_hotel' &&
              l.description.toLowerCase().includes('hotel'))),
      },
      {
        id: 'cloud_kitchen' as const,
        label: lang === 'hi' ? 'क्लाउड किचन' : 'Cloud Kitchens',
        foodSource: 'cloud_kitchen' as const,
        image: '/assets/food/cat-cloud-kitchen.webp',
        matches: (l: (typeof foodItems)[number]['listing']) =>
          l.category === 'food' &&
          (l.foodSource === 'cloud_kitchen' ||
            (l.kitchenOrBusinessName ?? '').toLowerCase().includes('cloud') ||
            l.foodSource === 'other'),
      },
    ];
    return defs.filter((def) => foodItems.some((item) => def.matches(item.listing)));
  }, [serviceCategory, baseDiscoveryQuery.data, lang]);

  const foodEstablishmentsQuery = useQuery({
    queryKey: ['food-establishments', currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.listFoodEstablishments({
        userLocation: currentLocation,
        userId: currentUser?.id,
      }),
    enabled: serviceCategory === 'food',
  });

  const stayPropertiesQuery = useQuery({
    queryKey: ['stay-properties', currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.listStayProperties({
        userLocation: currentLocation,
        userId: currentUser?.id,
      }),
    enabled: serviceCategory === 'stay',
  });

  const bestRatedNearbyFood = useMemo(() => {
    if (serviceCategory !== 'food') return [];
    const localFood = (baseDiscoveryQuery.data ?? []).filter(
      (i) => i.listing.category === 'food' && i.distanceKm <= 25,
    );
    const source = localFood.length > 0 ? localFood : items;
    return [...source]
      .sort(
        (a, b) =>
          b.provider.ratingAverage - a.provider.ratingAverage || a.distanceKm - b.distanceKm,
      )
      .slice(0, 6);
  }, [serviceCategory, baseDiscoveryQuery.data, items]);

  const popularRideDestinations = useMemo(() => {
    if (serviceCategory !== 'ride') return [];
    const cityImageMap: Record<string, string> = {
      Bhopal: '/assets/destinations/bhopal.webp',
      Ujjain: '/assets/destinations/ujjain.webp',
      Dewas: '/assets/destinations/dewas.webp',
      Indore: '/assets/destinations/indore.webp',
      Ratlam: '/assets/destinations/dewas.webp',
    };
    const originQuery = rideFrom.trim().toLowerCase();
    const rideItems = (baseDiscoveryQuery.data ?? []).filter((item) => {
      if (item.listing.category !== 'ride') return false;
      if (!originQuery) return true;
      const originHay =
        `${item.listing.origin.area} ${item.listing.origin.city} ${item.listing.origin.label}`.toLowerCase();
      return originHay.includes(originQuery);
    });

    const destinationOrder: Array<{ city: string; image: string }> = [];
    const seen = new Set<string>();
    const addCity = (rawCity: string, fallbackImg?: string) => {
      const city = rawCity.trim();
      if (!city) return;
      if (originQuery && city.toLowerCase() === originQuery) return;
      if (seen.has(city.toLowerCase())) return;
      seen.add(city.toLowerCase());
      destinationOrder.push({
        city,
        image: cityImageMap[city] || fallbackImg || '/assets/destinations/bhopal.webp',
      });
    };

    for (const item of rideItems) {
      if (item.listing.category !== 'ride') continue;
      addCity(item.listing.destination.city, item.listing.images[0]);
      for (const stop of item.listing.routeStops) {
        const cleanedStop = stop.replace(/\s+bypass$/i, '').trim();
        if (cleanedStop === 'Dewas' || cleanedStop === 'Ratlam' || cleanedStop === 'Ujjain' || cleanedStop === 'Bhopal') {
          addCity(cleanedStop);
        }
      }
    }

    return destinationOrder;
  }, [serviceCategory, baseDiscoveryQuery.data, rideFrom]);

  const stayKindCards = useMemo(() => {
    if (serviceCategory !== 'stay') return [];
    const stayItems = (baseDiscoveryQuery.data ?? []).filter(
      (i) => i.listing.category === 'stay',
    );
    const defs: Array<{
      id: string;
      label: string;
      types: StayListing['propertyType'][];
      image: string;
    }> = [
      { id: 'homestays', label: 'Homestays', types: ['homestay'], image: '/assets/stays/family-homestay.webp' },
      { id: 'hotels', label: 'Hotels', types: ['hotel'], image: '/assets/stays/hotel-lobby.webp' },
      {
        id: 'private_rooms',
        label: 'Private Rooms',
        types: ['private_room'],
        image: '/assets/stays/single-room.webp',
      },
      {
        id: 'apartments',
        label: 'Apartments',
        types: ['studio', '1bhk', '2bhk', 'entire_home'],
        image: '/assets/stays/flat-1bhk.webp',
      },
      {
        id: 'guest_houses',
        label: 'Guest Houses',
        types: ['guest_house'],
        image: '/assets/stays/guest-house-room.webp',
      },
      {
        id: 'hostels',
        label: 'Hostels',
        types: ['hostel', 'shared_room', 'pg'],
        image: '/assets/stays/shared-hostel.webp',
      },
    ];
    return defs.filter((def) =>
      stayItems.some(
        (item) => item.listing.category === 'stay' && def.types.includes(item.listing.propertyType),
      ),
    );
  }, [serviceCategory, baseDiscoveryQuery.data]);

  const stayCityCards = useMemo(() => {
    if (serviceCategory !== 'stay') return [];
    const cityImageMap: Record<string, string> = {
      Indore: '/assets/destinations/indore.webp',
      Ujjain: '/assets/destinations/ujjain.webp',
      Bhopal: '/assets/destinations/bhopal.webp',
      Dewas: '/assets/destinations/dewas.webp',
    };
    const seen = new Set<string>();
    const list: Array<{ name: string; image: string }> = [];
    for (const item of baseDiscoveryQuery.data ?? []) {
      if (item.listing.category !== 'stay') continue;
      const city = item.listing.publicLocation.city.trim();
      if (!city || seen.has(city.toLowerCase())) continue;
      seen.add(city.toLowerCase());
      list.push({
        name: city,
        image: cityImageMap[city] || item.listing.images[0] || '/assets/destinations/indore.webp',
      });
    }
    return list;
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

  return (
    <div className="w-full" onClickCapture={handleGuestClickCapture}>
      {/* Continuous Full-Bleed Hero Header + Search + Campaign Banner themed per service */}
      <section className={cn('relative w-full text-white transition-colors duration-300', serviceTheme.heroGradient)}>
        {/* Subtle Vector Wave Layer behind Header, Search & Banner */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <svg
            viewBox="0 0 393 290"
            fill="none"
            className="absolute inset-0 h-full w-full opacity-30"
          >
            <path
              d="M-12 268 C 95 224, 220 278, 398 206"
              stroke={serviceTheme.waveHex}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Compact Location + Wallet + Avatar Header (52–56px excluding device status bar) */}
        <header
          className={cn(
            'relative z-10 flex items-center justify-between gap-2 px-4 pb-2',
            isPhoneFrame ? 'pt-[50px]' : 'pt-2.5 md:pt-3',
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            {outletCtx?.onOpenCustomerMenu && (
              <button
                type="button"
                onClick={outletCtx.onOpenCustomerMenu}
                aria-label="Open menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25 cursor-pointer"
              >
                <Menu size={19} strokeWidth={2.1} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="flex min-w-0 flex-col items-start text-left cursor-pointer group"
            >
              <span className="inline-flex items-center gap-1 max-w-full">
                <MapPin className="h-4 w-4 shrink-0 text-[#F59E0B]" weight="fill" />
                <span className="truncate text-[15.5px] font-semibold leading-tight text-white transition-opacity group-hover:opacity-85">
                  {currentLocation.area}
                </span>
                <CaretDown className="h-3.5 w-3.5 shrink-0 text-white/90" weight="bold" />
              </span>
              <span className="truncate pl-5 text-[13px] leading-[16px] font-normal text-white/90 max-w-[190px] sm:max-w-[320px]">
                {currentLocation.city}, {currentLocation.state === 'Madhya Pradesh' ? 'MP' : currentLocation.state}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAuthenticated && currentUser ? (
              <>
                <Link
                  to="/app/wallet"
                  aria-label={`Rahi wallet balance ₹${walletBalance}`}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 text-[13.5px] font-semibold text-white backdrop-blur-xs hover:bg-white/25"
                >
                  <Wallet className="h-4 w-4 text-[#06B6D4]" weight="fill" />
                  <span>₹{walletBalance}</span>
                </Link>

                <Link
                  to="/app/notifications"
                  aria-label={`Notifications (${unreadNotifications} unread)`}
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
                >
                  <Bell className="h-4 w-4" weight="bold" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white ring-2 ring-[#0F172A]/40">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link
                  to="/app/profile"
                  aria-label="Account profile"
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-[2px] shadow-xs transition-transform active:scale-95"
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

        {/* Compact Search Panel (~48px Food, ~102px Ride/Stay) */}
        <div className="relative z-30 px-4 pb-1.5">
          {serviceCategory === 'ride' ? (
            <div className="rounded-[14px] bg-white p-2 text-[#0F172A] shadow-[0_6px_18px_rgba(15,23,42,0.10)]">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  aria-label="Pickup origin city or area"
                  placeholder="From (e.g. Indore)"
                  value={rideFrom}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateFilters({ rideOrigin: val });
                    setModuleFilters((prev) => ({ ...prev, ridePickupArea: val }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateFilters({ rideOrigin: rideFrom, rideDestination: rideTo, rideDate });
                      navigate('/app/search?category=ride');
                    }
                  }}
                  className="h-10 min-w-0 flex-1 rounded-[10px] bg-[#F5F6F8] px-3 text-[14.5px] font-normal text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                />
                <button
                  type="button"
                  aria-label="Swap pickup and destination"
                  onClick={() => {
                    const nextFrom = rideTo || 'Bhopal';
                    const nextTo = rideFrom;
                    updateFilters({ rideOrigin: nextFrom, rideDestination: nextTo });
                    setModuleFilters((prev) => ({
                      ...prev,
                      ridePickupArea: nextFrom,
                      rideDestinationArea: nextTo,
                    }));
                  }}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#475569] transition-colors hover:bg-[#EBEEF3] hover:text-[#0F172A] cursor-pointer"
                >
                  <ArrowLeftRight size={18} strokeWidth={1.85} />
                </button>
                <input
                  type="text"
                  aria-label="Destination city or area"
                  placeholder="Where are you going?"
                  value={rideTo}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateFilters({ rideDestination: val });
                    setModuleFilters((prev) => ({ ...prev, rideDestinationArea: val }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateFilters({ rideOrigin: rideFrom, rideDestination: rideTo, rideDate });
                      navigate('/app/search?category=ride');
                    }
                  }}
                  className="h-10 min-w-0 flex-1 rounded-[10px] bg-[#F5F6F8] px-3 text-[14.5px] font-normal text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                />
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <DatePicker
                    value={rideDate}
                    onChange={(nextDate) => {
                      updateFilters({ rideDate: nextDate });
                      setModuleFilters((prev) => ({ ...prev, rideDate: nextDate }));
                    }}
                    category="ride"
                    title="Select travel date"
                    ariaLabel="Travel date"
                    placeholder="Travel date"
                    availableDates={availableRideDates}
                    allowClear
                    triggerClassName="h-10"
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
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-85 cursor-pointer"
                >
                  <Mic size={18} strokeWidth={1.85} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updateFilters({ rideOrigin: rideFrom, rideDestination: rideTo, rideDate });
                    navigate('/app/search?category=ride');
                  }}
                  style={{
                    backgroundColor: serviceTheme.primaryHex,
                    backgroundImage: serviceTheme.gradientCss,
                  }}
                  className="inline-flex h-10 items-center rounded-[10px] px-3.5 text-[14.5px] font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  Find Rides
                </button>
              </div>
            </div>
          ) : serviceCategory === 'stay' ? (
            <div className="rounded-[14px] bg-white p-2 text-[#0F172A] shadow-[0_6px_18px_rgba(15,23,42,0.10)]">
              <div className="relative">
                <div className="flex h-10 items-center gap-2 rounded-[10px] bg-[#F5F6F8] px-3">
                  <LucideMapPin size={18} strokeWidth={1.85} className="shrink-0 text-[#475569]" />
                  <input
                    type="text"
                    enterKeyHint="search"
                    aria-label="Where do you want to stay?"
                    placeholder="Search destination or property"
                    value={filters.query}
                    onFocus={() => setStaySearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setStaySearchFocused(false), 160)}
                    onChange={(e) => updateFilters({ query: e.target.value, stayArea: '' })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setStaySearchFocused(false);
                      }
                    }}
                    className="h-full min-w-0 flex-1 bg-transparent text-[14.5px] font-normal text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
                  />
                  {filters.query.length > 0 && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => updateFilters({ query: '', stayArea: '' })}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-white cursor-pointer"
                    >
                      <LucideX size={18} strokeWidth={1.85} />
                    </button>
                  )}
                </div>

                {staySearchFocused && staySuggestions.length > 0 && (
                  <ul
                    role="listbox"
                    aria-label="Stay location suggestions"
                    className="absolute left-0 right-0 top-11 z-40 max-h-44 overflow-y-auto rounded-[12px] border border-[#E5E7EB] bg-white py-1 shadow-lg"
                  >
                    {staySuggestions.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            updateFilters({ query: s, stayArea: '' });
                            setStaySearchFocused(false);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] font-medium text-[#0F172A] hover:bg-[#FFF1F2] hover:text-[#BE185D] cursor-pointer"
                        >
                          <LucideMapPin size={14} className="shrink-0 text-[#E11D48]" />
                          <span className="truncate">{s}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <DatePicker
                    value={stayCheckIn}
                    onChange={(nextDate) => {
                      updateFilters({ stayCheckIn: nextDate });
                      setModuleFilters((prev) => ({ ...prev, stayMoveInDate: nextDate }));
                    }}
                    category="stay"
                    title="Select move-in date"
                    ariaLabel="Move-in date"
                    placeholder="Move-in date"
                    allowClear
                    triggerClassName="h-10"
                  />
                </div>

                <button
                  type="button"
                  aria-label="Select property type"
                  onClick={() => {
                    const cycle: Array<'any' | StayListing['propertyType']> = [
                      'any',
                      'private_room',
                      'homestay',
                      'studio',
                      'guest_house',
                    ];
                    const nextIdx = (cycle.indexOf(stayStayType) + 1) % cycle.length;
                    const nextType = cycle[nextIdx] ?? 'any';
                    updateFilters({ propertyType: nextType === 'any' ? undefined : nextType });
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#0F172A] hover:bg-[#EBEEF3] transition-colors cursor-pointer"
                >
                  <span>
                    {stayStayType === 'any'
                      ? 'Any Room'
                      : stayStayType === 'private_room'
                        ? 'Private'
                        : stayStayType === 'homestay'
                          ? 'Homestay'
                          : stayStayType === 'guest_house'
                            ? 'Guest House'
                            : '1BHK Studio'}
                  </span>
                  <ChevronDown size={18} strokeWidth={1.85} className="shrink-0 text-[#475569]" />
                </button>

                <button
                  type="button"
                  onClick={openVoice}
                  aria-label="Voice search for stay"
                  style={{
                    backgroundColor: `${serviceTheme.primaryHex}14`,
                    color: serviceTheme.primaryHex,
                  }}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-85 cursor-pointer"
                >
                  <Mic size={18} strokeWidth={1.85} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-[48px] w-full items-center gap-1.5 rounded-[14px] bg-white px-1.5 py-1 text-[#0F172A] shadow-[0_6px_18px_rgba(15,23,42,0.10)]">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={meta.searchPlaceholder[lang]}
                className="flex h-10 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-[10px] px-2.5 text-left transition-colors hover:bg-[#F5F6F8] cursor-pointer"
              >
                <Search size={18} strokeWidth={1.85} className="shrink-0 text-[#475569]" />
                <span className="min-w-0 flex-1 truncate text-[15px] font-normal text-[#475569]">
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
                    <LucideX size={18} strokeWidth={1.85} />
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
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-85 cursor-pointer"
              >
                <Mic size={18} strokeWidth={1.85} />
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

      {/* Main Content Immediately Below Compact Banner */}
      <div className="space-y-5 px-4 pt-3">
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
              setModuleFilters((prev) => ({ ...prev, sortBy: 'recommended' }));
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
            {activeSubcat !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveSubcat('all')}
                className={cn(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer capitalize',
                  serviceTheme.tintPillClass,
                )}
              >
                <span>{activeSubcat.replace('_', ' ')}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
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
              updateFilters({
                query: '',
                verifiedOnly: false,
                stayArea: '',
                stayCheckIn: '',
                stayCheckOut: '',
                stayGuests: 1,
                propertyType: undefined,
              });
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
        ) : hasFoodOrStaySearch ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                Search results ({items.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  updateFilters({
                    query: '',
                    verifiedOnly: false,
                    stayArea: '',
                    stayCheckIn: '',
                    stayCheckOut: '',
                    stayGuests: 1,
                    propertyType: undefined,
                  });
                  setActiveSubcat('all');
                  setModuleFilters(createDefaultModuleFilters(serviceCategory));
                }}
                style={{ color: serviceTheme.primaryHex }}
                className="text-[14px] font-semibold hover:opacity-80 cursor-pointer"
              >
                Clear search
              </button>
            </div>
            <div className={cn('grid grid-cols-1 gap-3', !isPhoneFrame && 'md:grid-cols-2')}>
              {items.map((item) => (
                <ListingCard
                  key={`search-${item.listing.id}`}
                  item={item}
                  isSaved={savedListingIds.includes(item.listing.id)}
                  onToggleSave={handleToggleSave}
                  layout="sideImage"
                />
              ))}
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Section 1: Recommended Listings (Always First Above Category Discovery Carousels) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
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
                    className="flex w-[252px] shrink-0 snap-start"
                  >
                    <ListingCard
                      item={item}
                      isSaved={savedListingIds.includes(item.listing.id)}
                      onToggleSave={handleToggleSave}
                      layout="grid2"
                    />
                  </div>
                ))}
              </HorizontalCarousel>
            </section>

            {/* Section 2: Nearest / Available Nearby Listings */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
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
                    className="flex w-[252px] shrink-0 snap-start"
                  >
                    <ListingCard
                      item={item}
                      isSaved={savedListingIds.includes(item.listing.id)}
                      onToggleSave={handleToggleSave}
                      layout="grid2"
                    />
                  </div>
                ))}
              </HorizontalCarousel>
            </section>

            {/* Section 3 (Below Nearest & Recommended): Food Source, Restaurants & Kitchens, Nearby Best Rating */}
            {serviceCategory === 'food' && foodSourceCards.length > 0 && (
              <DiscoveryCarousel title="Explore by food source">
                {foodSourceCards.map((source) => (
                  <DiscoveryCard
                    key={source.id}
                    imageSrc={source.image}
                    label={source.label}
                    onClick={() => {
                      updateFilters({
                        foodSourceTag: source.id,
                        foodSource: source.foodSource,
                        query: '',
                      });
                      navigate('/app/search?category=food');
                    }}
                  />
                ))}
              </DiscoveryCarousel>
            )}

            {serviceCategory === 'food' && (foodEstablishmentsQuery.data?.length ?? 0) > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                    {lang === 'hi' ? 'लोकप्रिय रसोई और रेस्टोरेंट' : 'Restaurants & Kitchens'}
                  </h2>
                </div>

                <HorizontalCarousel ariaLabel="Restaurants & Kitchens">
                  {(foodEstablishmentsQuery.data ?? []).map((estRes) => (
                    <Link
                      key={estRes.establishment.id}
                      to={`/app/food/kitchen/${estRes.establishment.id}`}
                      className="service-card flex w-[236px] shrink-0 snap-start flex-col overflow-hidden rounded-[14px] border border-[#E5E7EB]/85 bg-[var(--rahi-surface-elevated)] dark:border-slate-800"
                    >
                      <div className="h-[116px] w-full overflow-hidden bg-[var(--rahi-surface)]">
                        <img
                          src={
                            estRes.establishment.coverImage ||
                            estRes.menuItems[0]?.listing.images[0] ||
                            '/assets/food/cat-restaurant.webp'
                          }
                          alt={estRes.establishment.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)] line-clamp-2">
                            {estRes.establishment.name}
                          </p>
                          <span className="mt-0.5 shrink-0 text-[13.5px] font-semibold text-[#0F172A] dark:text-slate-200">
                            ★ {estRes.provider.ratingAverage.toFixed(1)}
                          </span>
                        </div>
                        <p className="truncate text-[14px] text-[var(--rahi-fg-muted)]">
                          {estRes.menuItems.length} {estRes.menuItems.length === 1 ? 'dish' : 'dishes'} · From ₹{Math.round(estRes.minPriceMinor / 100)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </HorizontalCarousel>
              </section>
            )}

            {serviceCategory === 'food' && bestRatedNearbyFood.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                    {lang === 'hi' ? 'नज़दीकी सर्वश्रेष्ठ रेटिंग' : 'Nearby best rating'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      updateFilters({ sortBy: 'top_rated', query: '' });
                      navigate('/app/search?category=food');
                    }}
                    className="text-[14px] font-medium text-[var(--rahi-fg-muted)] transition-colors hover:text-[var(--rahi-fg)] cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी देखें' : 'See All'}
                  </button>
                </div>

                <HorizontalCarousel ariaLabel="Nearby best rating">
                  {bestRatedNearbyFood.map((item) => (
                    <div
                      key={`rated-${item.listing.id}`}
                      className="flex w-[252px] shrink-0 snap-start"
                    >
                      <ListingCard
                        item={item}
                        isSaved={savedListingIds.includes(item.listing.id)}
                        onToggleSave={handleToggleSave}
                        layout="grid2"
                      />
                    </div>
                  ))}
                </HorizontalCarousel>
              </section>
            )}

            {serviceCategory === 'stay' && (stayPropertiesQuery.data ?? []).length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                    {lang === 'hi' ? 'होटल और मल्टी-रूम प्रॉपर्टी' : 'Hotels & Multi-Room Properties'}
                  </h2>
                </div>

                <HorizontalCarousel ariaLabel="Hotels & Multi-Room Properties">
                  {(stayPropertiesQuery.data ?? []).map((propRes) => (
                    <Link
                      key={propRes.property.id}
                      to={`/app/stay/property/${propRes.property.id}`}
                      className="block w-[238px] shrink-0 snap-start overflow-hidden rounded-[16px] border border-[#E5E7EB]/85 bg-white transition-colors hover:border-[#FECDD3] dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="h-[112px] w-full overflow-hidden bg-slate-100">
                        <img
                          src={
                            propRes.property.coverImage ||
                            propRes.roomTypes[0]?.listing.images[0] ||
                            '/assets/stays/hotel-lobby.webp'
                          }
                          alt={propRes.property.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)] line-clamp-2">
                            {propRes.property.name}
                          </p>
                          <span className="mt-0.5 shrink-0 text-[13.5px] font-semibold text-[#0F172A] dark:text-slate-200">
                            ★ {propRes.provider.ratingAverage.toFixed(1)}
                          </span>
                        </div>
                        <p className="truncate text-[14px] text-[var(--rahi-fg-muted)]">
                          {propRes.roomTypes.length} {propRes.roomTypes.length === 1 ? 'room type' : 'room types'} · From ₹{Math.round(propRes.minPriceMinor / 100)}/night
                        </p>
                      </div>
                    </Link>
                  ))}
                </HorizontalCarousel>
              </section>
            )}

            {/* Ride & Stay Category-Specific Image Discovery Carousels */}

            {serviceCategory === 'ride' && popularRideDestinations.length > 0 && (
              <DiscoveryCarousel title="Popular destinations">
                {popularRideDestinations.map((dest) => (
                  <DiscoveryCard
                    key={dest.city}
                    imageSrc={dest.image}
                    label={dest.city}
                    onClick={() => {
                      updateFilters({
                        rideOrigin: rideFrom,
                        rideDestination: dest.city,
                        rideDate,
                        query: '',
                      });
                      setModuleFilters((prev) => ({
                        ...prev,
                        ridePickupArea: rideFrom,
                        rideDestinationArea: dest.city,
                      }));
                      navigate('/app/search?category=ride');
                    }}
                  />
                ))}
              </DiscoveryCarousel>
            )}

            {serviceCategory === 'ride' && taxiServices.some((t) => t.isAvailable) && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                    {lang === 'hi' ? 'टैक्सी सेवाएं' : 'Taxis for Hire'}
                  </h2>
                  <Link
                    to="/app/search?category=ride"
                    className="text-[14px] font-medium text-[var(--rahi-fg-muted)] transition-colors hover:text-[var(--rahi-fg)]"
                  >
                    {lang === 'hi' ? 'सभी देखें' : 'See All'}
                  </Link>
                </div>
                <HorizontalCarousel ariaLabel="Taxis for Hire">
                  {taxiServices
                    .filter((t) => t.isAvailable)
                    .map((taxi) => (
                      <TaxiServiceCard
                        key={taxi.id}
                        taxi={taxi}
                        compact
                        onViewDetails={(item) => setSelectedTaxiForRequest(item)}
                        onRequestRide={(item) => setSelectedTaxiForRequest(item)}
                      />
                    ))}
                </HorizontalCarousel>
              </section>
            )}

            {serviceCategory === 'stay' && stayKindCards.length > 0 && (
              <DiscoveryCarousel title="Find your kind of stay">
                {stayKindCards.map((kind) => (
                  <DiscoveryCard
                    key={kind.id}
                    imageSrc={kind.image}
                    label={kind.label}
                    onClick={() => {
                      updateFilters({
                        propertyType: kind.types.length === 1 ? kind.types[0] : undefined,
                        propertyTypes: kind.types,
                        query: '',
                      });
                      navigate('/app/search?category=stay');
                    }}
                  />
                ))}
              </DiscoveryCarousel>
            )}

            {serviceCategory === 'stay' && stayCityCards.length >= 2 && (
              <DiscoveryCarousel title="Explore nearby cities">
                {stayCityCards.map((city) => (
                  <DiscoveryCard
                    key={city.name}
                    imageSrc={city.image}
                    label={city.name}
                    onClick={() => {
                      updateFilters({
                        stayArea: city.name,
                        query: '',
                        propertyType: undefined,
                        propertyTypes: undefined,
                      });
                      navigate('/app/search?category=stay');
                    }}
                  />
                ))}
              </DiscoveryCarousel>
            )}

            {/* Visual Category Carousel Across Food, Travel, and Stay */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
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
                        className="relative h-[68px] w-[68px] overflow-hidden rounded-full border border-[#E5E7EB] bg-white p-[2px] transition-transform duration-200 ease-out active:scale-95 dark:border-slate-700"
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
                          selected ? 'font-semibold' : 'font-medium text-[var(--rahi-fg)]',
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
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
              <section className="space-y-3 pb-6">
                <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {lang === 'hi' ? 'प्रमुख सेवा प्रदाता' : 'Top Providers'}
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {topProviders.slice(0, 2).map(({ provider, leadListingId, leadListingImage }) => (
                    <Link
                      key={provider.id}
                      to={`/app/listings/${leadListingId}`}
                      className="service-card group relative flex h-[196px] flex-col justify-end overflow-hidden rounded-[14px] bg-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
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

      <TaxiRequestSheet
        open={Boolean(selectedTaxiForRequest)}
        onOpenChange={(open) => {
          if (!open) setSelectedTaxiForRequest(null);
        }}
        taxi={selectedTaxiForRequest}
      />
    </div>
  );
}
