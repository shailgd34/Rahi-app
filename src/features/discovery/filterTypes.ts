import type { DiscoveryListingResult } from '@/services/interfaces';
import type { ServiceCategory, StayListing, VehicleInfo } from '@/types/domain';
import {
  buildListingSearchHaystack,
  fuzzyMatchesQuery,
  getStayGuestCapacity,
  matchesStayCheckInAndOut,
} from './searchEngine';

export type FilterSortOption =
  | 'recommended'
  | 'distance'
  | 'price_asc'
  | 'top_rated'
  | 'earliest_departure';
export type FoodPreferenceFilter = 'all' | 'veg' | 'non_veg';
export type FoodCategoryTag = 'thali' | 'snacks' | 'chinese' | 'south_indian' | 'homemade';
export type RideTimeWindow = 'any' | 'morning' | 'afternoon' | 'evening';

export interface UnifiedModuleFilterState {
  sortBy: FilterSortOption;
  maxDistanceKm: number;
  maxPriceRupees: number;
  verifiedOnly: boolean;

  // Food
  foodPreference: FoodPreferenceFilter;
  foodCategories: FoodCategoryTag[];
  foodAvailableNow: boolean;
  foodDeliveryOnly: boolean;

  // Travel (Ride)
  ridePickupArea: string;
  rideDestinationArea: string;
  rideDate: string;
  rideTimeWindow: RideTimeWindow;
  rideMinSeats: number;
  rideVehicleTypes: VehicleInfo['vehicleType'][];
  rideAcOnly: boolean;
  rideLuggageOnly: boolean;

  // Stay
  stayArea: string;
  stayPropertyTypes: StayListing['propertyType'][];
  stayFurnishing: 'any' | StayListing['furnishing'];
  stayMoveInDate: string;
  stayCheckOutDate: string;
  stayGuests: number;
  stayAmenities: string[];
  stayPetsAllowedOnly: boolean;
}

export const MODULE_DEFAULT_MAX_PRICE: Record<ServiceCategory, number> = {
  food: 200,
  ride: 500,
  stay: 25000,
};

export function createDefaultModuleFilters(category: ServiceCategory): UnifiedModuleFilterState {
  return {
    sortBy: 'recommended',
    maxDistanceKm: 10,
    maxPriceRupees: MODULE_DEFAULT_MAX_PRICE[category],
    verifiedOnly: false,

    foodPreference: 'all',
    foodCategories: [],
    foodAvailableNow: false,
    foodDeliveryOnly: false,

    ridePickupArea: '',
    rideDestinationArea: '',
    rideDate: '',
    rideTimeWindow: 'any',
    rideMinSeats: 1,
    rideVehicleTypes: [],
    rideAcOnly: false,
    rideLuggageOnly: false,

    stayArea: '',
    stayPropertyTypes: [],
    stayFurnishing: 'any',
    stayMoveInDate: '',
    stayCheckOutDate: '',
    stayGuests: 1,
    stayAmenities: [],
    stayPetsAllowedOnly: false,
  };
}

export function countActiveModuleFilters(
  category: ServiceCategory,
  state: UnifiedModuleFilterState,
): number {
  let count = 0;
  if (state.sortBy !== 'recommended') count += 1;
  if (state.maxDistanceKm !== 10) count += 1;
  if (state.maxPriceRupees < MODULE_DEFAULT_MAX_PRICE[category]) count += 1;
  if (state.verifiedOnly) count += 1;

  if (category === 'food') {
    if (state.foodPreference !== 'all') count += 1;
    count += state.foodCategories.length;
    if (state.foodAvailableNow) count += 1;
    if (state.foodDeliveryOnly) count += 1;
  } else if (category === 'ride') {
    if (state.ridePickupArea.trim()) count += 1;
    if (state.rideDestinationArea.trim()) count += 1;
    if (state.rideDate.trim()) count += 1;
    if (state.rideTimeWindow !== 'any') count += 1;
    if (state.rideMinSeats > 1) count += 1;
    count += state.rideVehicleTypes.length;
    if (state.rideAcOnly) count += 1;
    if (state.rideLuggageOnly) count += 1;
  } else if (category === 'stay') {
    if (state.stayArea.trim()) count += 1;
    count += state.stayPropertyTypes.length;
    if (state.stayFurnishing !== 'any') count += 1;
    if (state.stayMoveInDate.trim()) count += 1;
    if (state.stayCheckOutDate.trim()) count += 1;
    if (state.stayGuests > 1) count += 1;
    count += state.stayAmenities.length;
    if (state.stayPetsAllowedOnly) count += 1;
  }

  return count;
}

export function applyModuleFiltersAndSort(
  items: DiscoveryListingResult[],
  category: ServiceCategory,
  state: UnifiedModuleFilterState,
  query = '',
): DiscoveryListingResult[] {
  const q = query.trim();
  const bypassLocalRadius = Boolean(
    q ||
      (category === 'ride' && (state.ridePickupArea.trim() || state.rideDestinationArea.trim())) ||
      (category === 'stay' && state.stayArea.trim()),
  );

  const filtered = items.filter((item) => {
    const { listing, provider, distanceKm } = item;
    if (listing.category !== category) return false;
    if (!bypassLocalRadius && distanceKm > state.maxDistanceKm) return false;
    if (state.verifiedOnly && provider.verificationStatus !== 'approved') return false;
    const customerUnitPrice = item.pricing?.customerUnitPriceMinor ?? listing.priceMinor;
    if (customerUnitPrice > state.maxPriceRupees * 100) return false;

    if (q) {
      const hay = buildListingSearchHaystack(listing, provider);
      if (!fuzzyMatchesQuery(hay, q)) return false;
    }

    if (listing.category === 'food') {
      const isVeg = listing.dietary.includes('veg');
      if (state.foodPreference === 'veg' && !isVeg) return false;
      if (state.foodPreference === 'non_veg' && isVeg) return false;

      if (state.foodCategories.length > 0) {
        const text = `${listing.title} ${listing.description} ${listing.cuisine}`.toLowerCase();
        const matchesAnyCategory = state.foodCategories.some((cat) => {
          if (cat === 'thali') return text.includes('thali') || text.includes('platter') || text.includes('puri');
          if (cat === 'snacks') return listing.mealType === 'snacks' || listing.mealType === 'breakfast';
          if (cat === 'chinese') return listing.cuisine.toLowerCase().includes('chinese') || text.includes('chowmein');
          if (cat === 'south_indian') return listing.cuisine.toLowerCase().includes('south');
          if (cat === 'homemade') return listing.isHomemade !== false;
          return false;
        });
        if (!matchesAnyCategory) return false;
      }

      if (state.foodAvailableNow && listing.availableServings <= 0) return false;
      if (state.foodDeliveryOnly && !listing.fulfillmentOptions.includes('local_delivery')) return false;
    }

    if (listing.category === 'ride') {
      if (state.ridePickupArea.trim()) {
        const pickupHay = `${listing.origin.area} ${listing.origin.city} ${listing.origin.label} ${listing.pickupPoints.join(' ')} ${listing.routeStops.join(' ')}`;
        if (!fuzzyMatchesQuery(pickupHay, state.ridePickupArea)) return false;
      }
      if (state.rideDestinationArea.trim()) {
        const destHay = `${listing.destination.area} ${listing.destination.city} ${listing.destination.label} ${listing.dropoffPoints.join(' ')} ${listing.routeStops.join(' ')}`;
        if (!fuzzyMatchesQuery(destHay, state.rideDestinationArea)) return false;
      }
      if (state.rideDate.trim()) {
        const depDate = listing.departureAt.slice(0, 10);
        if (depDate !== state.rideDate.trim()) return false;
      }
      if (state.rideTimeWindow !== 'any') {
        const hour = new Date(listing.departureAt).getHours();
        if (state.rideTimeWindow === 'morning' && (hour < 5 || hour >= 12)) return false;
        if (state.rideTimeWindow === 'afternoon' && (hour < 12 || hour >= 17)) return false;
        if (state.rideTimeWindow === 'evening' && hour < 17 && hour >= 5) return false;
      }
      if (listing.availableSeats < state.rideMinSeats) return false;
      if (
        state.rideVehicleTypes.length > 0 &&
        !state.rideVehicleTypes.includes(listing.vehicle.vehicleType)
      ) {
        return false;
      }
      if (state.rideAcOnly && !listing.vehicle.acAvailable) return false;
      if (state.rideLuggageOnly && listing.luggagePolicy === 'no_luggage') return false;
    }

    if (listing.category === 'stay') {
      if (state.stayArea.trim()) {
        const areaHay = `${listing.publicLocation.area} ${listing.publicLocation.city} ${listing.publicLocation.label} ${listing.title}`;
        if (!fuzzyMatchesQuery(areaHay, state.stayArea)) return false;
      }
      if (
        state.stayPropertyTypes.length > 0 &&
        !state.stayPropertyTypes.includes(listing.propertyType)
      ) {
        return false;
      }
      if (state.stayFurnishing !== 'any' && listing.furnishing !== state.stayFurnishing) {
        return false;
      }
      if (
        !matchesStayCheckInAndOut(
          listing.availableFrom,
          state.stayMoveInDate,
          state.stayCheckOutDate,
        )
      ) {
        return false;
      }
      if (
        state.stayGuests > 1 &&
        getStayGuestCapacity(listing.bedrooms, listing.propertyType) < state.stayGuests
      ) {
        return false;
      }
      if (state.stayAmenities.length > 0) {
        const lowerAmenities = listing.amenities.map((a) => a.toLowerCase());
        const hasAll = state.stayAmenities.every((wanted) =>
          lowerAmenities.some((a) => a.includes(wanted.toLowerCase())),
        );
        if (!hasAll) return false;
      }
      if (state.stayPetsAllowedOnly && !listing.petsAllowed) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (state.sortBy === 'price_asc') {
    sorted.sort((a, b) => a.listing.priceMinor - b.listing.priceMinor);
  } else if (state.sortBy === 'top_rated') {
    sorted.sort((a, b) => b.provider.ratingAverage - a.provider.ratingAverage);
  } else if (state.sortBy === 'earliest_departure') {
    sorted.sort((a, b) => {
      const aTime =
        a.listing.category === 'ride'
          ? new Date(a.listing.departureAt).getTime()
          : new Date(a.listing.createdAt).getTime();
      const bTime =
        b.listing.category === 'ride'
          ? new Date(b.listing.departureAt).getTime()
          : new Date(b.listing.createdAt).getTime();
      return aTime - bTime;
    });
  } else if (state.sortBy === 'distance') {
    sorted.sort((a, b) => a.distanceKm - b.distanceKm);
  } else {
    // Recommended: prioritize verified providers, closer distance, and higher rating
    sorted.sort((a, b) => {
      const aVer = a.provider.verificationStatus === 'approved' ? 0 : 1;
      const bVer = b.provider.verificationStatus === 'approved' ? 0 : 1;
      if (aVer !== bVer) return aVer - bVer;
      return a.distanceKm - b.distanceKm;
    });
  }

  return sorted;
}
