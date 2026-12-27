import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, TileLayer, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { ArrowRight, MapPin, WifiSlash } from '@phosphor-icons/react';
import type { DiscoveryListingResult } from '@/services/interfaces';
import type { GeoCoordinates } from '@/types/domain';
import { useLocationStore } from '@/stores/useLocationStore';
import { useUIStore } from '@/stores/useUIStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor, formatDistanceKm } from '@/utils/format';
import { findNearestPresetLocation } from '@/utils/geo';
import { Button } from '@/components/ui/Button';

function makeCategoryIcon(category: 'food' | 'ride' | 'stay', selected: boolean) {
  const bg =
    category === 'food'
      ? '#F59E0B'
      : category === 'ride'
        ? '#06B6D4'
        : '#1E3A8A';
  const fg = category === 'stay' ? '#FFFFFF' : '#0F172A';
  const label = category === 'food' ? 'F' : category === 'ride' ? 'R' : 'S';
  const scale = selected ? 'transform: scale(1.18); box-shadow: 0 0 0 4px rgba(30,58,138,0.22);' : '';

  return L.divIcon({
    className: 'rahi-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:999px;background:${bg};color:${fg};font-weight:700;font-size:13px;border:2px solid #fff;${scale}">${label}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function MapCenterWatcher({ onCenterChange }: { onCenterChange: (coords: GeoCoordinates) => void }) {
  useMapEvents({
    moveend: (e) => {
      const c = e.target.getCenter();
      onCenterChange({ lat: c.lat, lng: c.lng });
    },
  });
  return null;
}

export function DiscoveryMap({
  items,
  radiusKm,
}: {
  items: DiscoveryListingResult[];
  radiusKm: number;
}) {
  const { currentLocation, setCurrentLocation } = useLocationStore();
  const isOffline = useUIStore((s) => s.isOfflineSimulated);
  const language = usePreferencesStore((s) => s.language);

  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.listing.id ?? null);
  const [tileError, setTileError] = useState(false);
  const [pendingCenter, setPendingCenter] = useState<GeoCoordinates | null>(null);

  const selected = useMemo(
    () => items.find((i) => i.listing.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  );

  if (isOffline || tileError) {
    return (
      <div className="space-y-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[var(--rahi-fg)]">
            <WifiSlash className="h-5 w-5 text-[var(--rahi-warning)]" />
            <div>
              <p className="type-body font-semibold">Interactive map tiles unavailable</p>
              <p className="type-caption text-[var(--rahi-fg-muted)]">
                Showing approximate coordinates fallback around {currentLocation.label}
              </p>
            </div>
          </div>
          {tileError && (
            <Button size="sm" variant="secondary" onClick={() => setTileError(false)}>
              Retry Map
            </Button>
          )}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((item) => (
            <Link
              key={item.listing.id}
              to={`/app/listings/${item.listing.id}`}
              className="flex items-center justify-between rounded-[var(--rahi-radius-badge)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-3 hover:border-[var(--rahi-action-primary)]"
            >
              <div className="min-w-0">
                <p className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">
                  {item.listing.category} · {formatDistanceKm(item.distanceKm, language)}
                </p>
                <p className="type-body font-semibold truncate">{item.listing.title}</p>
                <p className="type-caption text-[var(--rahi-fg-muted)]">{item.listing.publicLocation.area}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
      <div className="h-[380px] sm:h-[440px] w-full">
        <MapContainer
          center={[currentLocation.coordinates.lat, currentLocation.coordinates.lng]}
          zoom={13}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => setTileError(true),
            }}
          />
          <MapCenterWatcher onCenterChange={setPendingCenter} />
          <Circle
            center={[currentLocation.coordinates.lat, currentLocation.coordinates.lng]}
            radius={radiusKm * 1000}
            pathOptions={{ color: '#1E3A8A', fillColor: '#06B6D4', fillOpacity: 0.08, weight: 1.5 }}
          />
          {items.map((item) => (
            <Marker
              key={item.listing.id}
              position={[
                item.listing.publicLocation.coordinates.lat,
                item.listing.publicLocation.coordinates.lng,
              ]}
              icon={makeCategoryIcon(item.listing.category, selected?.listing.id === item.listing.id)}
              eventHandlers={{
                click: () => setSelectedId(item.listing.id),
              }}
            />
          ))}
        </MapContainer>
      </div>

      {pendingCenter && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400]">
          <Button
            size="sm"
            variant="secondary"
            className="shadow-[var(--rahi-shadow-md)]"
            onClick={() => {
              const resolved = findNearestPresetLocation(pendingCenter);
              setCurrentLocation(resolved);
              setPendingCenter(null);
            }}
          >
            <MapPin className="h-4 w-4 text-[var(--rahi-action-primary)]" />
            Search this area
          </Button>
        </div>
      )}

      {selected && (
        <div className="border-t border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selected.listing.images[0]}
                alt={selected.listing.title}
                className="h-14 w-16 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">
                  {selected.listing.category} · {formatDistanceKm(selected.distanceKm, language)} · {selected.listing.publicLocation.area}
                </p>
                <p className="type-body font-semibold text-[var(--rahi-fg)] truncate">
                  {selected.listing.title}
                </p>
                <p className="type-caption font-bold text-[var(--rahi-fg)]">
                  {formatCurrencyMinor(
                    selected.pricing?.customerUnitPriceMinor ?? selected.listing.priceMinor,
                    selected.listing.currency,
                    language,
                  )}
                </p>
              </div>
            </div>
            <Link to={`/app/listings/${selected.listing.id}`}>
              <Button size="sm">View Details</Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
