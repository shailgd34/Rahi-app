import { describe, expect, it } from 'vitest';
import { rahiService } from '@/services/mock/rahiService';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import {
  buildLocationAutocompleteSuggestions,
  fuzzyMatchesQuery,
  getSearchPlaceholder,
} from '@/features/discovery/searchEngine';

const indoreLoc = PRESET_INDIAN_LOCATIONS[0]!;

describe('Unified Food, Ride & Stay Search Engine', () => {
  it('supports case-insensitive, partial, and minor-typo fuzzy matching', () => {
    expect(fuzzyMatchesQuery('Indore to Bhopal Express Sedan', 'bhopal')).toBe(true);
    expect(fuzzyMatchesQuery('Indore to Bhopal Express Sedan', 'bhopl')).toBe(true);
    expect(fuzzyMatchesQuery('Avantika Homestay Freeganj Ujjain', 'ujjain')).toBe(true);
    expect(fuzzyMatchesQuery('Avantika Homestay Freeganj Ujjain', 'ujain')).toBe(true);
    expect(fuzzyMatchesQuery('Rajma Chawal North Indian', 'rajma')).toBe(true);
    expect(fuzzyMatchesQuery('Maruti Suzuki Ciaz sedan', 'sedn')).toBe(true);
    expect(fuzzyMatchesQuery('Rajma Chawal', 'pizza')).toBe(false);
  });

  it('finds rides to Bhopal, handles swap/origin/vehicle type/seats/partial spelling cleanly', async () => {
    const bhopalRides = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'ride',
        query: '',
        rideOrigin: 'Indore',
        rideDestination: 'Bhopal',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(bhopalRides.length).toBeGreaterThanOrEqual(3);
    expect(
      bhopalRides.every(
        (r) =>
          r.listing.category === 'ride' &&
          (r.listing.destination.city.toLowerCase() === 'bhopal' ||
            r.listing.routeStops.some((s) => s.toLowerCase().includes('bhopal'))),
      ),
    ).toBe(true);

    // Search by vehicle type "Sedan" or "Ciaz"
    const sedanRides = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'ride',
        query: 'sedan',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(sedanRides.length).toBeGreaterThanOrEqual(1);
    expect(sedanRides.every((r) => r.listing.category === 'ride')).toBe(true);

    // Swapping Bhopal -> Indore returns 0 since seeded highway rides travel Indore -> Bhopal
    const reverseRides = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'ride',
        query: '',
        rideOrigin: 'Bhopal',
        rideDestination: 'Indore',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(reverseRides.length).toBe(0);
  });

  it('finds Stay properties in Ujjain even from Indore (city search bypasses 10km neighborhood radius)', async () => {
    const ujjainStays = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'stay',
        query: 'Ujjain',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(ujjainStays.length).toBeGreaterThanOrEqual(2);
    expect(ujjainStays.every((s) => s.listing.category === 'stay')).toBe(true);
    expect(ujjainStays.some((s) => s.listing.title.includes('Avantika Homestay'))).toBe(true);
    expect(ujjainStays.some((s) => s.listing.title.includes('Mahakal Guest House'))).toBe(true);

    // Accommodation type & amenity search ("homestay" + Wi-Fi)
    const homestayWifi = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'stay',
        query: 'homestay',
        amenity: 'Wi-Fi',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(homestayWifi.length).toBeGreaterThanOrEqual(1);
  });

  it('keeps Food search accurate and module-isolated, and exposes contextual placeholders', async () => {
    const foodResults = await rahiService.discoverListings({
      userLocation: indoreLoc,
      filters: {
        category: 'food',
        query: 'Rajma',
        maxDistanceKm: 10,
        sortBy: 'distance',
        verifiedOnly: false,
      },
    });
    expect(foodResults.length).toBeGreaterThanOrEqual(1);
    expect(foodResults.every((f) => f.listing.category === 'food')).toBe(true);

    expect(getSearchPlaceholder('food')).toBe('Search food or dishes');
    expect(getSearchPlaceholder('ride')).toBe('Where are you going?');
    expect(getSearchPlaceholder('stay')).toBe('Search destination or property');

    const staySuggestions = buildLocationAutocompleteSuggestions('ujj', PRESET_INDIAN_LOCATIONS, [], 'stay');
    expect(staySuggestions.some((s) => s.toLowerCase().includes('ujjain'))).toBe(true);
  });

  it('routes Voice Assistant queries cleanly to Bhopal Ride and Ujjain Stay filters', async () => {
    const rideIntent = await rahiService.interpretVoiceQuery('Find a ride to Bhopal', 'en');
    expect(rideIntent.intent).toBe('search_ride');
    expect(rideIntent.filters?.rideDestination).toBe('Bhopal');

    const stayUjjainIntent = await rahiService.interpretVoiceQuery('Show stays in Ujjain', 'en');
    expect(stayUjjainIntent.intent).toBe('search_stay');
    expect(stayUjjainIntent.filters?.stayArea).toBe('Ujjain');
    expect(stayUjjainIntent.filters?.query).toBe('Ujjain');
  });
});
