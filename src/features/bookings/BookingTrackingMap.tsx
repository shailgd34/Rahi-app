import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { WifiSlash } from '@phosphor-icons/react';
import type { GeoCoordinates, Listing, ServiceCategory } from '@/types/domain';
import { useUIStore } from '@/stores/useUIStore';
import { Button } from '@/components/ui/Button';

const CATEGORY_PIN_SVG: Record<ServiceCategory, string> = {
  // Utensils / Food icon
  food: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  // Car / Ride icon
  ride: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
  // Home / Stay icon
  stay: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
};

const CATEGORY_PIN_GRADIENT: Record<ServiceCategory, string> = {
  food: 'linear-gradient(135deg,#2563EB 0%,#1E3A8A 100%)',
  ride: 'linear-gradient(135deg,#7C3AED 0%,#4C1D95 100%)',
  stay: 'linear-gradient(135deg,#E11D48 0%,#BE185D 100%)',
};

function makeCategoryMarkerIcon(category: ServiceCategory, accentHex: string) {
  const svg = CATEGORY_PIN_SVG[category];
  const grad = CATEGORY_PIN_GRADIENT[category] || accentHex;
  return L.divIcon({
    className: 'rahi-booking-service-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;"><div style="display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:999px;background:${grad};border:3px solid #FFFFFF;box-shadow:0 6px 16px rgba(15,23,42,0.28);">${svg}</div><div style="width:8px;height:8px;margin-top:-5px;transform:rotate(45deg);background:${accentHex};border-right:2px solid #FFFFFF;border-bottom:2px solid #FFFFFF;"></div></div>`,
    iconSize: [38, 44],
    iconAnchor: [19, 41],
  });
}

function makeDestinationMarkerIcon() {
  return L.divIcon({
    className: 'rahi-booking-dest-pin',
    html: `<div style="width:16px;height:16px;border-radius:999px;background:#0F172A;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,23,42,0.3);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function makeCustomerPulseMarkerIcon() {
  return L.divIcon({
    className: 'rahi-booking-customer-pin',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;"><span style="position:absolute;inset:0;border-radius:999px;background:rgba(30,58,138,0.22);animation:rahiLocPulse 2.2s cubic-bezier(0.22,1,0.36,1) infinite;"></span><span style="position:relative;width:14px;height:14px;border-radius:999px;background:#1E3A8A;border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(30,58,138,0.45);"></span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function MapViewportController({
  points,
  recenterSignal,
  sheetHeightPx,
}: {
  points: GeoCoordinates[];
  recenterSignal: number;
  sheetHeightPx: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView([points[0]!.lat, points[0]!.lng], 15, { animate: recenterSignal > 0 });
      return;
    }

    const safeBottomPad = Math.max(430, sheetHeightPx + 76);
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 112],
      paddingBottomRight: [48, safeBottomPad],
      maxZoom: 15,
      animate: recenterSignal > 0,
    });
  }, [map, points, recenterSignal, sheetHeightPx]);

  return null;
}

export function BookingTrackingMap({
  listing,
  customerCoords,
  accentHex,
  recenterSignal,
  sheetHeightPx,
  isDark = false,
}: {
  listing: Listing;
  customerCoords: GeoCoordinates | null;
  accentHex: string;
  recenterSignal: number;
  sheetHeightPx: number;
  isDark?: boolean;
}) {
  const isOffline = useUIStore((s) => s.isOfflineSimulated);
  const [tileSource, setTileSource] = useState<'carto' | 'osm' | 'error'>('carto');
  const [roadRouteCoords, setRoadRouteCoords] = useState<[number, number][] | null>(null);

  const pickupCoords =
    listing.category === 'ride'
      ? listing.origin.coordinates
      : listing.publicLocation.coordinates;

  const destinationCoords =
    listing.category === 'ride' ? listing.destination.coordinates : null;

  // Fetch genuine road-following route geometry when endpoints exist (never fake straight-line routing)
  useEffect(() => {
    const start = customerCoords ?? (destinationCoords ? pickupCoords : null);
    const end = destinationCoords && !customerCoords ? destinationCoords : customerCoords ? pickupCoords : null;

    if (!start || !end || isOffline) {
      setRoadRouteCoords(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { routes?: Array<{ geometry?: { coordinates?: [number, number][] } }> } | null) => {
        if (cancelled) return;
        const coords = data?.routes?.[0]?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length >= 2) {
          setRoadRouteCoords(coords.map(([lng, lat]) => [lat, lng]));
        } else {
          setRoadRouteCoords(null);
        }
      })
      .catch(() => {
        if (!cancelled) setRoadRouteCoords(null);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    customerCoords?.lat,
    customerCoords?.lng,
    pickupCoords.lat,
    pickupCoords.lng,
    destinationCoords?.lat,
    destinationCoords?.lng,
    isOffline,
  ]);

  const viewportPoints = useMemo(() => {
    const pts: GeoCoordinates[] = [];
    if (customerCoords) pts.push(customerCoords);
    pts.push(pickupCoords);
    if (destinationCoords) pts.push(destinationCoords);
    return pts;
  }, [customerCoords, pickupCoords, destinationCoords]);

  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  if (isOffline || tileSource === 'error') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E2E8F0] px-6 pb-48 text-center dark:bg-slate-900">
        <div className="max-w-xs space-y-2.5 rounded-[16px] bg-[var(--rahi-surface-elevated)] p-5 shadow-md">
          <WifiSlash className="mx-auto h-7 w-7 text-[var(--rahi-warning)]" />
          <p className="text-[15px] font-semibold text-[var(--rahi-fg)]">
            Map tiles unavailable
          </p>
          <p className="text-[13px] text-[var(--rahi-fg-muted)]">
            Confirmed location: {listing.privateAddress || listing.publicLocation.label}
          </p>
          {tileSource === 'error' && (
            <Button size="sm" variant="secondary" onClick={() => setTileSource('carto')}>
              Retry Map
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rahi-tracking-map relative h-full w-full">
      <style>{`
        @keyframes rahiLocPulse { 0% { transform: scale(0.7); opacity: 0.75; } 70% { transform: scale(1.6); opacity: 0; } 100% { transform: scale(1.6); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .rahi-booking-customer-pin span { animation: none !important; } }
        .rahi-tracking-map .leaflet-tile-pane { filter: ${
          isDark
            ? 'invert(92%) hue-rotate(180deg) brightness(94%) contrast(90%)'
            : 'grayscale(22%) saturate(85%) contrast(96%) brightness(1.03)'
        }; }
        [data-theme="dark"] .rahi-tracking-map .leaflet-tile-pane {
          filter: invert(92%) hue-rotate(180deg) brightness(94%) contrast(90%);
        }
      `}</style>
      <MapContainer
        center={[pickupCoords.lat, pickupCoords.lng]}
        zoom={14}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={true}
        className="h-full w-full z-0"
      >
        <TileLayer
          url={tileUrl}
          eventHandlers={{
            tileerror: () => {
              setTileSource((prev) => (prev === 'carto' ? 'osm' : 'error'));
            },
          }}
        />

        <MapViewportController
          points={viewportPoints}
          recenterSignal={recenterSignal}
          sheetHeightPx={sheetHeightPx}
        />

        {/* Genuine road-following solid Raahi blue route */}
        {roadRouteCoords && roadRouteCoords.length >= 2 && (
          <Polyline
            positions={roadRouteCoords}
            pathOptions={{
              color: '#1E3A8A',
              weight: 4.5,
              opacity: 0.92,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        )}

        {/* Customer Location Marker with subtle pulse */}
        {customerCoords && (
          <Marker
            position={[customerCoords.lat, customerCoords.lng]}
            icon={makeCustomerPulseMarkerIcon()}
          />
        )}

        {/* Category-specific Service / Pickup Pin */}
        <Marker
          position={[pickupCoords.lat, pickupCoords.lng]}
          icon={makeCategoryMarkerIcon(listing.category, accentHex)}
        />

        {/* Ride Destination Pin */}
        {destinationCoords && (
          <Marker
            position={[destinationCoords.lat, destinationCoords.lng]}
            icon={makeDestinationMarkerIcon()}
          />
        )}
      </MapContainer>
    </div>
  );
}
