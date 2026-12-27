import type {
  Listing,
  ListingFilterState,
  Location,
  ProviderProfile,
  ServiceCategory,
} from '@/types/domain';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n]!;
}

/**
 * Case-insensitive, partial-word, and minor-typo-tolerant matcher shared
 * across Food, Ride, Stay, Voice Search, and Discovery Filter engines.
 */
export function fuzzyMatchesQuery(haystackRaw: string, queryRaw: string): boolean {
  const query = normalizeText(queryRaw);
  if (!query) return true;

  const haystack = normalizeText(haystackRaw);
  if (haystack.includes(query)) return true;

  const queryTokens = query
    .split(/[\s,→>-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t !== 'to' && t !== 'in' && t !== 'from');

  if (queryTokens.length === 0) return true;

  const hayWords = haystack.split(/[\s,./()→>-]+/).filter(Boolean);

  return queryTokens.every((token) => {
    if (haystack.includes(token)) return true;
    // Allow 1 typo for 4-6 char tokens, up to 2 typos for 7+ char tokens (e.g. "Bhopl"->"bhopal", "Ujain"->"ujjain")
    const maxEdit = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
    if (maxEdit === 0) return false;
    return hayWords.some(
      (word) =>
        Math.abs(word.length - token.length) <= maxEdit && levenshtein(token, word) <= maxEdit,
    );
  });
}

export function formatStayPropertyLabel(propertyType: string): string {
  return propertyType.replace(/_/g, ' ');
}

export function buildListingSearchHaystack(listing: Listing, provider?: ProviderProfile): string {
  const parts: string[] = [
    listing.title,
    listing.description,
    listing.publicLocation.label,
    listing.publicLocation.area,
    listing.publicLocation.city,
    listing.publicLocation.state,
    provider?.displayName ?? '',
    provider?.businessName ?? '',
  ];

  if (listing.category === 'food') {
    parts.push(
      listing.cuisine,
      listing.mealType,
      listing.portionSize,
      listing.foodSource ?? '',
      listing.kitchenOrBusinessName ?? '',
      ...listing.dietary,
      ...listing.fulfillmentOptions,
    );
  } else if (listing.category === 'ride') {
    parts.push(
      listing.origin.label,
      listing.origin.area,
      listing.origin.city,
      listing.destination.label,
      listing.destination.area,
      listing.destination.city,
      listing.vehicle.makeModel,
      listing.vehicle.vehicleType,
      listing.vehicle.fuelType ?? '',
      listing.rideType ?? '',
      ...listing.routeStops,
      ...listing.pickupPoints,
      ...listing.dropoffPoints,
    );
  } else if (listing.category === 'stay') {
    parts.push(
      formatStayPropertyLabel(listing.propertyType),
      listing.propertyType,
      listing.propertyBusinessName ?? '',
      listing.furnishing.replace(/_/g, ' '),
      listing.preferredTenants.replace(/_/g, ' '),
      listing.billingPeriod,
      ...listing.amenities,
    );
  }

  return parts.filter(Boolean).join(' ');
}

export function hasExplicitSearchTarget(filters: Partial<ListingFilterState>): boolean {
  return Boolean(
    filters.query?.trim() ||
      filters.rideOrigin?.trim() ||
      filters.rideDestination?.trim() ||
      filters.stayArea?.trim(),
  );
}

export function matchesStayCheckInAndOut(
  availableFromIso: string,
  checkInIso?: string,
  checkOutIso?: string,
): boolean {
  if (checkInIso?.trim()) {
    const checkInTime = new Date(checkInIso).getTime();
    const availableTime = new Date(availableFromIso).getTime();
    if (!Number.isNaN(checkInTime) && !Number.isNaN(availableTime)) {
      // Available if ready on or before check-in (or within 30 days planning window when seeded with future-offset hours)
      const checkInDayEnd = checkInTime + 86400000;
      if (availableTime > checkInDayEnd + 86400000 * 30) {
        return false;
      }
    }
  }
  if (checkInIso?.trim() && checkOutIso?.trim()) {
    const inMs = new Date(checkInIso).getTime();
    const outMs = new Date(checkOutIso).getTime();
    if (!Number.isNaN(inMs) && !Number.isNaN(outMs) && outMs < inMs) {
      return false;
    }
  }
  return true;
}

export function getStayGuestCapacity(bedrooms: number, propertyType: string): number {
  if (propertyType === 'private_room' || propertyType === 'shared_room' || propertyType === 'pg') {
    return 2;
  }
  if (propertyType === 'studio' || propertyType === '1bhk' || propertyType === 'hostel') {
    return 3;
  }
  return Math.max(2, bedrooms * 2);
}

export function buildLocationAutocompleteSuggestions(
  queryRaw: string,
  presets: Location[],
  listings: Listing[],
  mode: 'all' | 'ride_origin' | 'ride_destination' | 'stay' = 'all',
): string[] {
  const candidates = new Set<string>();

  for (const loc of presets) {
    if (loc.city) candidates.add(loc.city);
    if (loc.area && loc.city) candidates.add(`${loc.area}, ${loc.city}`);
  }

  for (const listing of listings) {
    if (mode === 'ride_origin' && listing.category === 'ride') {
      candidates.add(listing.origin.city);
      candidates.add(`${listing.origin.area}, ${listing.origin.city}`);
      for (const p of listing.pickupPoints) candidates.add(p);
    } else if (mode === 'ride_destination' && listing.category === 'ride') {
      candidates.add(listing.destination.city);
      candidates.add(`${listing.destination.area}, ${listing.destination.city}`);
      for (const stop of listing.routeStops) candidates.add(stop);
    } else if (mode === 'stay' && listing.category === 'stay') {
      candidates.add(listing.publicLocation.city);
      candidates.add(`${listing.publicLocation.area}, ${listing.publicLocation.city}`);
    } else {
      candidates.add(listing.publicLocation.city);
      candidates.add(`${listing.publicLocation.area}, ${listing.publicLocation.city}`);
    }
  }

  const list = Array.from(candidates).filter(Boolean);
  const q = normalizeText(queryRaw);
  if (!q) return list.slice(0, 6);

  return list
    .filter((entry) => fuzzyMatchesQuery(entry, q))
    .slice(0, 6);
}

export function getSearchPlaceholder(category?: ServiceCategory | 'all'): string {
  if (category === 'food') return 'Search food or dishes';
  if (category === 'ride') return 'Where are you going?';
  if (category === 'stay') return 'Search destination or property';
  return 'Search meals, rides, or stays';
}
