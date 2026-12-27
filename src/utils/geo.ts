import type { GeoCoordinates, Location } from '@/types/domain';

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Haversine great-circle distance in kilometers.
 */
export function calculateHaversineKm(a: GeoCoordinates, b: GeoCoordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

export const PRESET_INDIAN_LOCATIONS: Location[] = [
  {
    id: 'loc-indore-vijaynagar',
    label: 'Vijay Nagar, Indore',
    area: 'Vijay Nagar',
    city: 'Indore',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 22.7533, lng: 75.8937 },
    isApproximate: true,
  },
  {
    id: 'loc-indore-palasia',
    label: 'New Palasia, Indore',
    area: 'New Palasia',
    city: 'Indore',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 22.7244, lng: 75.8839 },
    isApproximate: true,
  },
  {
    id: 'loc-indore-bhawarkua',
    label: 'Bhawarkua, Indore',
    area: 'Bhawarkua',
    city: 'Indore',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 22.6926, lng: 75.8676 },
    isApproximate: true,
  },
  {
    id: 'loc-indore-rajwada',
    label: 'Rajwada, Indore',
    area: 'Rajwada',
    city: 'Indore',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 22.7186, lng: 75.8548 },
    isApproximate: true,
  },
  {
    id: 'loc-bhopal-mpnagar',
    label: 'MP Nagar, Bhopal',
    area: 'MP Nagar',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 23.2332, lng: 77.4343 },
    isApproximate: true,
  },
  {
    id: 'loc-ujjain-freeganj',
    label: 'Freeganj, Ujjain',
    area: 'Freeganj',
    city: 'Ujjain',
    state: 'Madhya Pradesh',
    countryCode: 'IN',
    coordinates: { lat: 23.1793, lng: 75.7849 },
    isApproximate: true,
  },
  {
    id: 'loc-pune-kothrud',
    label: 'Kothrud, Pune',
    area: 'Kothrud',
    city: 'Pune',
    state: 'Maharashtra',
    countryCode: 'IN',
    coordinates: { lat: 18.5074, lng: 73.8077 },
    isApproximate: true,
  },
  {
    id: 'loc-bengaluru-indiranagar',
    label: 'Indiranagar, Bengaluru',
    area: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    countryCode: 'IN',
    coordinates: { lat: 12.9784, lng: 77.6408 },
    isApproximate: true,
  },
];

export function findNearestPresetLocation(coords: GeoCoordinates): Location {
  let nearest = PRESET_INDIAN_LOCATIONS[0]!;
  let minDistance = calculateHaversineKm(coords, nearest.coordinates);
  for (const loc of PRESET_INDIAN_LOCATIONS.slice(1)) {
    const dist = calculateHaversineKm(coords, loc.coordinates);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = loc;
    }
  }
  if (minDistance < 25) {
    return {
      ...nearest,
      coordinates: coords,
      isApproximate: true,
    };
  }
  return {
    id: `loc-gps-${Date.now()}`,
    label: `Near ${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}`,
    area: 'Current Area',
    city: 'Detected Location',
    state: 'India',
    countryCode: 'IN',
    coordinates: coords,
    isApproximate: true,
  };
}
