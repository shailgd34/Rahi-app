import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Location } from '@/types/domain';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';

export type LocationPermissionStatus = 'prompt' | 'granted' | 'denied' | 'unavailable';

interface LocationState {
  currentLocation: Location;
  permissionStatus: LocationPermissionStatus;
  searchRadiusKm: number;
  recentLocations: Location[];
  setCurrentLocation: (loc: Location) => void;
  setPermissionStatus: (status: LocationPermissionStatus) => void;
  setSearchRadiusKm: (km: number) => void;
}

const DEFAULT_LOCATION = PRESET_INDIAN_LOCATIONS[0]!;

export const useLocationStore = create<LocationState>()(
  persist(
    (set, get) => ({
      currentLocation: DEFAULT_LOCATION,
      permissionStatus: 'prompt',
      searchRadiusKm: 10,
      recentLocations: [PRESET_INDIAN_LOCATIONS[0]!, PRESET_INDIAN_LOCATIONS[1]!],
      setCurrentLocation: (loc) => {
        const existing = get().recentLocations.filter((l) => l.id !== loc.id);
        set({
          currentLocation: loc,
          recentLocations: [loc, ...existing].slice(0, 5),
        });
      },
      setPermissionStatus: (permissionStatus) => set({ permissionStatus }),
      setSearchRadiusKm: (searchRadiusKm) => set({ searchRadiusKm }),
    }),
    {
      name: 'rahi-location-store',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
