import { useMemo, useState } from 'react';
import { Check, Crosshair, MapPin } from '@phosphor-icons/react';
import { useLocationStore } from '@/stores/useLocationStore';
import { PRESET_INDIAN_LOCATIONS, findNearestPresetLocation } from '@/utils/geo';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

export function LocationPickerModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { currentLocation, permissionStatus, setCurrentLocation, setPermissionStatus } =
    useLocationStore();

  const [query, setQuery] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const filteredLocations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRESET_INDIAN_LOCATIONS.slice(0, 5);
    return PRESET_INDIAN_LOCATIONS.filter(
      (loc) =>
        loc.label.toLowerCase().includes(q) || loc.state.toLowerCase().includes(q),
    );
  }, [query]);

  const handleUseGps = () => {
    setGeoMessage(null);
    if (!('geolocation' in navigator)) {
      setPermissionStatus('unavailable');
      setGeoMessage('Location unavailable. Pick an area below.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setPermissionStatus('granted');
        const resolved = findNearestPresetLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setCurrentLocation(resolved);
        onOpenChange(false);
      },
      (err) => {
        setGeoLoading(false);
        setPermissionStatus(err.code === 1 ? 'denied' : 'unavailable');
        setGeoMessage(
          err.code === 1
            ? 'Location permission denied. Select an area below.'
            : 'Could not detect location. Select an area below.',
        );
      },
      { timeout: 6000 },
    );
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Select location"
      description="Choose your area to discover nearby services."
    >
      <div className="space-y-3.5">
        <Button
          variant="secondary"
          fullWidth
          loading={geoLoading}
          onClick={handleUseGps}
        >
          <Crosshair className="h-4 w-4 text-[var(--rahi-action-primary)]" />
          Use current location
        </Button>

        {(geoMessage || permissionStatus === 'denied') && (
          <p
            role="status"
            className="rounded-lg bg-[var(--rahi-amber-tint)] px-3 py-2 type-caption text-[var(--rahi-amber-fg)]"
          >
            {geoMessage || 'Location permission denied. Choose your area below.'}
          </p>
        )}

        <SearchInput
          placeholder="Search city or area…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
        />

        <ul className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] overflow-hidden">
          {filteredLocations.map((loc) => {
            const selected = currentLocation.id === loc.id;
            return (
              <li key={loc.id}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentLocation(loc);
                    onOpenChange(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between px-3.5 py-3 text-left cursor-pointer transition-colors min-h-[48px]',
                    selected ? 'bg-[var(--rahi-surface-alt)]' : 'hover:bg-[var(--rahi-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MapPin
                      className={cn(
                        'h-4 w-4 shrink-0',
                        selected ? 'text-[var(--rahi-action-primary)]' : 'text-[var(--rahi-fg-muted)]',
                      )}
                      weight={selected ? 'fill' : 'regular'}
                    />
                    <span className="type-body font-medium text-[var(--rahi-fg)] truncate">
                      {loc.label}
                    </span>
                  </span>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--rahi-action-primary)]" weight="bold" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </BottomSheet>
  );
}
