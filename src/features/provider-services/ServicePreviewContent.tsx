import { useState } from 'react';
import { Bath, BedDouble, Car, Clock, Home, MapPin, ShieldCheck, Sofa, Users, Utensils } from 'lucide-react';
import type { Listing, ProviderProfile } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { DetailImageGallery } from '@/features/listings/detail/DetailImageGallery';
import {
  DetailSection,
  ExpandableDescription,
  InformationTile,
  PriceDisplay,
  ProviderProfileBlock,
  RouteTimeline,
} from '@/features/listings/detail/DetailPrimitives';
import {
  buildFoodDetailSections,
  buildRideDetailSections,
  buildStayDetailSections,
} from '@/features/listings/listingFeatureMappers';
import { DetailRow, FeatureGrid, RulesList } from '@/components/shared/ServiceFeatureBlocks';

export function ServicePreviewContent({
  listing,
  provider,
}: {
  listing: Listing;
  provider?: ProviderProfile | null;
}) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { portalContainer } = useMobileFrame();
  const [activeIdx, setActiveIdx] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const theme = SERVICE_THEMES[listing.category];
  const priceSuffix =
    listing.category === 'ride'
      ? '/ seat'
      : listing.category === 'stay'
        ? `/ ${listing.billingPeriod}`
        : undefined;

  const foodSections =
    listing.category === 'food' ? buildFoodDetailSections(listing) : null;
  const rideSections =
    listing.category === 'ride' ? buildRideDetailSections(listing) : null;
  const staySections =
    listing.category === 'stay' ? buildStayDetailSections(listing, 'en') : null;

  return (
    <div className="bg-white pb-8">
      <DetailImageGallery
        images={listing.images}
        title={listing.title}
        activeIdx={activeIdx}
        onChangeIdx={setActiveIdx}
        galleryOpen={galleryOpen}
        onGalleryOpenChange={setGalleryOpen}
        isSaved={false}
        onBack={() => {}}
        onShare={() => {}}
        onToggleSave={() => {}}
        reducedMotion={reducedMotion}
        isPhoneFrame={false}
        portalContainer={portalContainer}
      />

      <div className="relative z-10 -mt-5 rounded-t-[20px] bg-white px-4 pt-5 space-y-6">
        {/* Top Overview Block */}
        <section className="space-y-2.5">
          <PriceDisplay
            price={formatCurrencyMinor(listing.priceMinor, listing.currency, 'en')}
            suffix={priceSuffix}
          />
          <h2 className="text-[22px] font-bold leading-[28px] text-[#0F172A]">
            {listing.title || 'Untitled Service'}
          </h2>

          {listing.category === 'food' && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              {listing.portionSize && (
                <InformationTile icon={Utensils} label="Serving" value={listing.portionSize} />
              )}
              <InformationTile
                icon={Clock}
                label="Available"
                value={`${listing.availableFrom} – ${listing.availableUntil}`}
              />
              <InformationTile
                icon={Home}
                label="Stock"
                value={`${listing.availableServings} left`}
                tone="positive"
              />
            </div>
          )}

          {listing.category === 'ride' && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <InformationTile
                icon={Clock}
                label="Departure"
                value={formatDateTime(listing.departureAt, 'dd MMM, h:mm a', 'en')}
              />
              <InformationTile
                icon={Users}
                label="Seats"
                value={`${listing.availableSeats} seats left`}
                tone="positive"
              />
              <InformationTile
                icon={Car}
                label="Vehicle"
                value={listing.vehicle.makeModel}
              />
            </div>
          )}

          {listing.category === 'stay' && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <InformationTile
                icon={Home}
                label="Type"
                value={listing.propertyType.replace('_', ' ')}
              />
              <InformationTile
                icon={Sofa}
                label="Furnishing"
                value={listing.furnishing.replace('_', ' ')}
              />
              <InformationTile
                icon={BedDouble}
                label="Rooms"
                value={`${listing.bedrooms} Bed`}
              />
              <InformationTile
                icon={Bath}
                label="Baths"
                value={`${listing.bathrooms} Bath`}
              />
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-0.5 text-[14px] text-[#475569]">
            <MapPin size={16} className="shrink-0" style={{ color: theme.primaryHex }} />
            <span>
              {listing.publicLocation.area}, {listing.publicLocation.city} (approximate public location)
            </span>
          </div>
        </section>

        {/* Ride Route Timeline */}
        {listing.category === 'ride' && (
          <DetailSection title="Route">
            <RouteTimeline
              originLabel={`${listing.origin.area}, ${listing.origin.city}`}
              destinationLabel={`${listing.destination.area}, ${listing.destination.city}`}
              stops={listing.routeStops}
              accentColor={theme.primaryHex}
            />
          </DetailSection>
        )}

        {/* Description */}
        {listing.description && (
          <DetailSection title="About">
            <ExpandableDescription text={listing.description} />
          </DetailSection>
        )}

        {/* Food Sections */}
        {foodSections && (
          <>
            <DetailSection title="Food Details">
              <FeatureGrid items={foodSections.details} />
            </DetailSection>
            <DetailSection title="Allergens">
              <RulesList items={foodSections.allergens} />
            </DetailSection>
            <DetailSection title="Pickup & Delivery">
              <DetailRow label="Handover" value={foodSections.fulfillmentLabel} />
            </DetailSection>
          </>
        )}

        {/* Ride Sections */}
        {rideSections && (
          <>
            <DetailSection title="Vehicle Details">
              <FeatureGrid items={rideSections.features} />
            </DetailSection>
            <DetailSection title="Ride Preferences">
              <RulesList items={rideSections.preferences} />
            </DetailSection>
          </>
        )}

        {/* Stay Sections */}
        {staySections && listing.category === 'stay' && (
          <>
            <DetailSection title="Property Details">
              <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
                {staySections.propertyDetails.map((row) => (
                  <DetailRow
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    icon={row.icon}
                    tone={row.tone}
                  />
                ))}
              </dl>
            </DetailSection>
            {staySections.amenities.length > 0 && (
              <DetailSection title="Amenities">
                <FeatureGrid items={staySections.amenities} />
              </DetailSection>
            )}
            <DetailSection title="Property Rules">
              <RulesList items={staySections.rules} />
            </DetailSection>
          </>
        )}

        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 rounded-[14px] bg-[#F5F6F8] p-3.5 text-[14px] text-[#374151]">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#15803D]" />
          <span>
            Exact house/street address ({listing.privateAddress || 'protected'}) and your mobile number
            stay private until a customer unlocks contact.
          </span>
        </div>

        {/* Provider Block Preview */}
        {provider && (
          <ProviderProfileBlock
            sectionTitle="Provider"
            provider={provider}
            onViewProfile={() => {}}
          />
        )}
      </div>
    </div>
  );
}
