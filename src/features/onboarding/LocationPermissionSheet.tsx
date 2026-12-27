import { useMemo, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Crosshair, MapPin, X } from '@phosphor-icons/react';
import { useLocationStore } from '@/stores/useLocationStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { PRESET_INDIAN_LOCATIONS, findNearestPresetLocation } from '@/utils/geo';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { cn } from '@/utils/cn';
import type { Location } from '@/types/domain';

interface LocationPermissionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLocationConfirmed: () => void;
}

export function LocationPermissionSheet({
  open,
  onOpenChange,
  onLocationConfirmed,
}: LocationPermissionSheetProps) {
  const { portalContainer } = useMobileFrame();
  const { currentLocation, permissionStatus, setCurrentLocation, setPermissionStatus } =
    useLocationStore();
  const { locationSelected, setLocationSelected } = useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [manualOpen, setManualOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const filteredLocations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRESET_INDIAN_LOCATIONS;
    return PRESET_INDIAN_LOCATIONS.filter(
      (loc) =>
        loc.label.toLowerCase().includes(q) ||
        loc.area.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.state.toLowerCase().includes(q),
    );
  }, [query]);

  const confirmLocation = (loc: Location) => {
    setCurrentLocation(loc);
    setLocationSelected(true);
    onOpenChange(false);
    onLocationConfirmed();
  };

  const handleUseCurrentLocation = () => {
    setGeoError(null);
    if (!('geolocation' in navigator)) {
      setPermissionStatus('unavailable');
      setGeoError('Device location is unavailable here. Please enter your location manually.');
      setManualOpen(true);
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
        confirmLocation(resolved);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === 1) {
          setPermissionStatus('denied');
          setGeoError(
            'Location permission was denied. You can try again or enter your area manually.',
          );
        } else {
          setPermissionStatus('unavailable');
          setGeoError(
            'Unable to detect your current location right now. Please enter your location manually.',
          );
        }
        setManualOpen(true);
      },
      { timeout: 6500 },
    );
  };

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={portalContainer ?? undefined}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl rounded-t-[24px] border-t border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-4 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none max-h-[86%] overflow-y-auto no-scrollbar safe-bottom"
        >
          <div className="relative flex items-center justify-center">
            <div
              className="h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]"
              aria-hidden="true"
            />
            <DialogPrimitive.Close
              aria-label="Close sheet"
              className="absolute right-0 top-0 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          <div className="mt-4 flex flex-col items-center text-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              {!disableMotion && (
                <>
                  <motion.span
                    animate={{ scale: [0.85, 1.45], opacity: [0.4, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[var(--rahi-action-primary)]/20"
                  />
                  <motion.span
                    animate={{ scale: [0.85, 1.45], opacity: [0.35, 0] }}
                    transition={{ duration: 2.6, delay: 1.3, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[var(--rahi-action-primary)]/15"
                  />
                </>
              )}
              <div className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border border-[var(--rahi-action-primary)]/15 bg-[var(--rahi-surface-alt)] shadow-[0_8px_24px_rgba(30, 58, 138,0.12)]">
                <MapPin
                  className="h-8 w-8 text-[var(--rahi-action-primary)]"
                  weight="fill"
                  aria-hidden="true"
                />
              </div>
            </div>

            <DialogPrimitive.Title
              asChild
            >
              <h2
                style={{ fontFamily: 'var(--rahi-font-heading)' }}
                className="mt-4 text-[24px] leading-[30px] font-bold tracking-[-0.02em] text-[var(--rahi-fg)]"
              >
                Find services near you
              </h2>
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1.5 max-w-[300px] text-[14.5px] leading-[21px] text-[var(--rahi-fg-muted)]">
              Enable your location to discover nearby food, rides and stays.
            </DialogPrimitive.Description>
          </div>

          {(geoError || permissionStatus === 'denied') && (
            <div
              role="status"
              className="mt-4 rounded-[14px] border border-[var(--rahi-amber-tint)] bg-[var(--rahi-amber-tint)] px-3.5 py-2.5 text-[13.5px] leading-[19px] font-medium text-[var(--rahi-amber-fg)]"
            >
              {geoError || 'Location permission was denied. Choose your area manually below.'}
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            <Button
              fullWidth
              size="lg"
              loading={geoLoading}
              onClick={handleUseCurrentLocation}
              className="h-[52px] rounded-[14px]"
            >
              <Crosshair className="h-5 w-5" weight="bold" />
              <span>Use My Current Location</span>
            </Button>

            <Button
              variant="secondary"
              fullWidth
              size="lg"
              onClick={() => setManualOpen((prev) => !prev)}
              className="h-[52px] rounded-[14px]"
            >
              <MapPin className="h-5 w-5 text-[var(--rahi-action-primary)]" weight="bold" />
              <span>Enter Location Manually</span>
            </Button>
          </div>

          {manualOpen && (
            <motion.div
              initial={disableMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-4 space-y-2.5 border-t border-[var(--rahi-border)] pt-4"
            >
              <SearchInput
                placeholder="Search city or area"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onClear={() => setQuery('')}
                aria-label="Search city or area"
              />

              <ul className="max-h-[220px] space-y-2 overflow-y-auto pr-0.5">
                {filteredLocations.map((loc) => {
                  const isSelected = locationSelected && currentLocation.id === loc.id;
                  return (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => confirmLocation(loc)}
                        className={cn(
                          'flex min-h-[52px] w-full items-center justify-between rounded-[14px] border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                          isSelected
                            ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)]'
                            : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] hover:border-[var(--rahi-border-strong)]',
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <MapPin
                            className={cn(
                              'h-5 w-5 shrink-0',
                              isSelected
                                ? 'text-[var(--rahi-action-primary)]'
                                : 'text-[var(--rahi-fg-muted)]',
                            )}
                            weight={isSelected ? 'fill' : 'regular'}
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-[15px] font-semibold text-[var(--rahi-fg)]">
                              {loc.area}
                            </span>
                            <span className="block truncate text-[13px] text-[var(--rahi-fg-muted)]">
                              {loc.city}, {loc.state}
                            </span>
                          </span>
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--rahi-action-primary)]" weight="bold" />
                        )}
                      </button>
                    </li>
                  );
                })}
                {filteredLocations.length === 0 && (
                  <li className="rounded-[14px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-4 py-3 text-center text-[14px] text-[var(--rahi-fg-muted)]">
                    No matching localities found. Try Indore, Vijay Nagar, or Bhopal.
                  </li>
                )}
              </ul>
            </motion.div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
