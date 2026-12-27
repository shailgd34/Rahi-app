import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CaretLeft,
  CaretRight,
  Heart,
  ShareNetwork,
  Star as PhosphorStar,
  X,
} from '@phosphor-icons/react';
import {
  AlertTriangle,
  Bath,
  BedDouble,
  Clock,
  Flag,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sofa,
  Star,
  Truck,
  Users,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useUIStore } from '@/stores/useUIStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { cn } from '@/utils/cn';
import { formatCurrencyMinor, formatDateTime, formatDistanceKm } from '@/utils/format';
import { getFoodFulfillmentPriceMinor } from '@/utils/pricing';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { DetailRow, FeatureGrid, RulesList } from '@/components/shared/ServiceFeatureBlocks';
import { ReadAloudButton } from '@/components/shared/ReadAloudButton';
import { GiveReviewModals } from '@/components/shared/GiveReviewModals';
import { HorizontalCarousel } from '@/components/shared/HorizontalCarousel';
import { ListingCard } from '@/components/shared/ListingCard';
import {
  ContactDetailsBlock,
  DetailSection,
  ExpandableDescription,
  GuestBlurredRow,
  InformationTile,
  LockedGuestDetailsBlock,
  PriceDisplay,
  ProviderProfileBlock,
  ReviewSection,
  RouteTimeline,
  StickyBookingBar,
  resolveProviderPortrait,
  type DetailReviewItem,
} from '@/features/listings/detail/DetailPrimitives';
import {
  buildFoodDetailSections,
  buildRideDetailSections,
  buildStayDetailSections,
} from '@/features/listings/listingFeatureMappers';
import { Button } from '@/components/ui/Button';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { SelectField } from '@/components/ui/Controls';
import { TextAreaField } from '@/components/ui/Input';
import { isFigmaExportActive } from '@/stores/exportSupport';

const SAMPLE_REVIEWS: Record<'food' | 'ride' | 'stay', DetailReviewItem[]> = {
  food: [
    {
      id: 'rev-f1',
      author: 'Aditi Kulkarni',
      rating: 5,
      date: '2 days ago',
      verified: true,
      text: 'Freshly packed and mild spice just as requested. Warm and clean home cooking.',
    },
    {
      id: 'rev-f2',
      author: 'Pranav Mehta',
      rating: 5,
      date: '1 week ago',
      verified: true,
      text: 'Generous portion size and punctual pickup outside Palasia lane.',
    },
    {
      id: 'rev-f3',
      author: 'Shruti Tiwari',
      rating: 4,
      date: '2 weeks ago',
      verified: false,
      text: 'Clean packaging and fresh flavours. Great option near office hours.',
    },
  ],
  ride: [
    {
      id: 'rev-r1',
      author: 'Kunal Saxena',
      rating: 5,
      date: '3 days ago',
      verified: true,
      text: 'Punctual departure and calm highway driving.',
    },
    {
      id: 'rev-r2',
      author: 'Neha Patel',
      rating: 5,
      date: '1 week ago',
      verified: true,
      text: 'Clean AC car and easy pickup near Vijay Nagar.',
    },
    {
      id: 'rev-r3',
      author: 'Siddharth Joshi',
      rating: 5,
      date: '3 weeks ago',
      verified: true,
      text: 'Comfortable seat and smooth route via bypass.',
    },
  ],
  stay: [
    {
      id: 'rev-s1',
      author: 'Riya Verma',
      rating: 5,
      date: '4 days ago',
      verified: true,
      text: 'Quiet lane with good natural light and responsive owner.',
    },
    {
      id: 'rev-s2',
      author: 'Devansh Kapoor',
      rating: 5,
      date: '2 weeks ago',
      verified: true,
      text: 'Room matched photos cleanly and deposit terms were transparent.',
    },
    {
      id: 'rev-s3',
      author: 'Ananya Sharma',
      rating: 4,
      date: '1 month ago',
      verified: false,
      text: 'Good water supply and close to coaching institutes.',
    },
  ],
};

const STAY_PROPERTY_LABELS: Record<string, string> = {
  private_room: 'Private Room',
  entire_home: 'Entire Home',
  homestay: 'Homestay',
  hotel: 'Hotel',
  hostel: 'Hostel',
  guest_house: 'Guest House',
  shared_room: 'Shared Room',
  studio: 'Studio',
  '1bhk': '1BHK Flat',
  '2bhk': '2BHK Flat',
  pg: 'PG Room',
};

interface ListingDetailPageProps {
  exportOverlay?:
    | 'gallery'
    | 'allReviews'
    | 'giveReview'
    | 'reviewSuccess'
    | 'providerProfile'
    | 'callDialog'
    | 'report';
}

export function ListingDetailPage({ exportOverlay }: ListingDetailPageProps = {}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = !isFigmaExportActive() && (!isAuthenticated || !currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { savedListingIds, toggleSavedListing } = useDiscoveryStore();
  const addToast = useUIStore((s) => s.addToast);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const { isPhoneFrame, portalContainer } = useMobileFrame();

  const promptGuestLogin = (reason?: string) => {
    openAuthSheet(
      id ? `/app/listings/${id}` : '/app',
      reason ?? 'Sign in or create an account to view contact details and exact address.',
    );
  };

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(exportOverlay === 'gallery');
  const [allReviewsOpen, setAllReviewsOpen] = useState(exportOverlay === 'allReviews');
  const [giveReviewOpen, setGiveReviewOpen] = useState(exportOverlay === 'giveReview');
  const [reviewSuccessOpen, setReviewSuccessOpen] = useState(exportOverlay === 'reviewSuccess');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittedReviews, setSubmittedReviews] = useState<DetailReviewItem[]>([]);
  const [providerProfileOpen, setProviderProfileOpen] = useState(exportOverlay === 'providerProfile');
  const [foodFulfillmentMode, setFoodFulfillmentMode] = useState<'pickup' | 'delivery' | null>(null);
  const swipeMoved = useRef(false);
  const [reportOpen, setReportOpen] = useState(exportOverlay === 'report');
  const [reportReason, setReportReason] = useState('Misleading information');
  const [reportDetails, setReportDetails] = useState('');

  const customerBookingsQuery = useQuery({
    queryKey: ['customer-bookings', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listCustomerBookings(currentUser.id) : []),
    enabled: Boolean(currentUser) && !isGuest,
  });

  const detailQuery = useQuery({
    queryKey: ['listing-detail', id, currentLocation.id, currentUser?.id, isGuest],
    queryFn: () => {
      if (!id) return null;
      return isGuest
        ? rahiService.getPublicListingPreview(id, currentLocation)
        : rahiService.getListingDetail(id, currentLocation, currentUser?.id);
    },
    enabled: Boolean(id),
  });

  const activeCategory = detailQuery.data?.listing.category;
  const recommendedQuery = useQuery({
    queryKey: ['detail-recommended', activeCategory, currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: {
          category: activeCategory,
          query: '',
          maxDistanceKm: 25,
          sortBy: 'distance',
          verifiedOnly: false,
        },
        userId: currentUser?.id,
      }),
    enabled: Boolean(activeCategory),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="min-h-full bg-white">
        <SkeletonLoader className="h-72 w-full" />
        <div className="space-y-4 p-4">
          <SkeletonLoader className="h-20 w-full rounded-[12px]" />
          <SkeletonLoader className="h-32 w-full rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <ErrorState
        description={
          detailQuery.error instanceof Error ? detailQuery.error.message : 'Unable to load listing.'
        }
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const data = detailQuery.data;
  if (!data) {
    return (
      <ErrorState
        title="Listing not found"
        description="This listing may have been removed or the link is invalid."
        onRetry={() => navigate('/app')}
      />
    );
  }

  const { listing, provider, establishment, distanceKm, hasActiveBooking, pricing } = data;
  const activeBookingForListing = (customerBookingsQuery.data ?? []).find(
    (b) =>
      b.listingId === listing.id &&
      b.paymentStatus === 'paid' &&
      b.bookingStatus !== 'cancelled' &&
      b.bookingStatus !== 'completed',
  );
  const foodSupportsPickup =
    listing.category === 'food' && listing.fulfillmentOptions.includes('pickup');
  const foodSupportsDelivery =
    listing.category === 'food' && listing.fulfillmentOptions.includes('local_delivery');
  const activeFoodMode: 'pickup' | 'delivery' =
    foodFulfillmentMode === 'delivery' && foodSupportsDelivery
      ? 'delivery'
      : foodFulfillmentMode === 'pickup' && foodSupportsPickup
        ? 'pickup'
        : foodSupportsPickup
          ? 'pickup'
          : 'delivery';
  const customerUnitMinor =
    listing.category === 'food'
      ? getFoodFulfillmentPriceMinor(listing, activeFoodMode)
      : pricing?.customerUnitPriceMinor ?? listing.priceMinor;
  const customerPriceFormatted = formatCurrencyMinor(customerUnitMinor, listing.currency, language);
  const categoryCtaLabel =
    listing.category === 'food'
      ? 'Order Now'
      : listing.category === 'ride'
        ? 'Book Ride'
        : 'Book Stay';
  const priceSuffixLabel =
    listing.category === 'ride'
      ? '/ seat'
      : listing.category === 'stay'
        ? `/ ${listing.billingPeriod}`
        : undefined;
  const isSaved = savedListingIds.includes(listing.id);
  const isUnavailable = listing.status !== 'active';
  const serviceTheme = SERVICE_THEMES[listing.category];
  const reviews = [...submittedReviews, ...SAMPLE_REVIEWS[listing.category]];

  const recommendedItems = (recommendedQuery.data ?? [])
    .filter((item) => item.listing.id !== listing.id)
    .slice(0, 6);

  const secondaryImg =
    listing.category === 'food'
      ? '/assets/food/puri-sabji.webp'
      : listing.category === 'ride'
        ? '/assets/rides/car-interior.webp'
        : '/assets/stays/furnished-room.webp';

  const primaryImg = listing.images[0] ?? secondaryImg;
  const galleryImages =
    listing.images.length > 1
      ? listing.images
      : primaryImg === secondaryImg
        ? [primaryImg]
        : [primaryImg, secondaryImg];

  const safePhotoIdx = activePhotoIdx >= galleryImages.length ? 0 : activePhotoIdx;
  const previewThumbs = galleryImages.slice(0, 3);
  const extraPhotosCount = Math.max(0, galleryImages.length - 3);

  const propertyTypeLabels: Record<string, string> = {
    private_room: 'Single Room',
    shared_room: 'Shared Room',
    studio: 'Studio',
    '1bhk': '1BHK Flat',
    '2bhk': '2BHK Flat',
    pg: 'PG Room',
  };

  const heroCategoryTag =
    listing.category === 'food'
      ? listing.dietary.includes('veg')
        ? 'Pure Veg'
        : 'Home Meal'
      : listing.category === 'ride'
        ? listing.vehicle.vehicleType === 'sedan'
          ? 'AC Sedan'
          : listing.vehicle.vehicleType === 'suv'
            ? 'SUV Ride'
            : 'Hatchback'
        : propertyTypeLabels[listing.propertyType] || 'Stay';

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: listing.title, text: listing.description, url: shareUrl });
        return;
      } catch {
        // User dismissed share
      }
    }
    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Clipboard blocked
    }
    addToast({ title: 'Listing link copied', variant: 'success' });
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard?.writeText(`+91 ${provider.contactPhone}`);
    } catch {
      // Clipboard blocked
    }
    addToast({ title: 'Phone number copied', variant: 'success' });
  };

  const handleSubmitReport = async () => {
    if (!currentUser || reportDetails.trim().length < 5) return;
    await rahiService.submitReport({
      reporterId: currentUser.id,
      targetType: 'listing',
      targetId: listing.id,
      targetLabel: listing.title,
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportOpen(false);
    setReportDetails('');
    addToast({ title: 'Report submitted', variant: 'success' });
  };

  const speechSummary =
    listing.category === 'food'
      ? `${listing.title}. ${customerPriceFormatted}. ${listing.portionSize}. Available ${listing.availableFrom} to ${listing.availableUntil}. ${listing.publicLocation.label}. ${listing.description}`
      : listing.category === 'ride'
        ? `${listing.title}. ${customerPriceFormatted} per seat. ${listing.availableSeats} seats left. ${listing.vehicle.makeModel}. ${listing.description}`
        : `${listing.title}. ${customerPriceFormatted} per ${listing.billingPeriod}. ${listing.publicLocation.label}. ${listing.description}`;

  const showDescription =
    Boolean(listing.description?.trim()) &&
    listing.description.trim().toLowerCase() !== listing.title.trim().toLowerCase();

  return (
    <div className="mx-auto min-h-full max-w-2xl bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] pb-36">
      {/* Framed Rounded Hero Image Card with Floating Actions, Vertical Thumbnails & Rating/Category Badges */}
      <div className="px-3 pt-3">
        <div className="relative aspect-[1/0.98] max-h-[380px] w-full overflow-hidden rounded-[24px] bg-slate-900">
          <motion.div
            animate={{ x: `-${safePhotoIdx * 100}%` }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 340, damping: 34 }
            }
            drag={reducedMotion || galleryImages.length <= 1 ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragStart={() => {
              swipeMoved.current = false;
            }}
            onDrag={(_, info) => {
              if (Math.abs(info.offset.x) > 8) swipeMoved.current = true;
            }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -38) {
                setActivePhotoIdx((i) => (i + 1) % galleryImages.length);
              } else if (info.offset.x > 38) {
                setActivePhotoIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
              }
            }}
            className="flex h-full w-full cursor-pointer"
          >
            {galleryImages.map((imgSrc, idx) => (
              <button
                key={`${imgSrc}-${idx}`}
                type="button"
                aria-label={`Open full-screen photo ${idx + 1} of ${galleryImages.length}`}
                onClick={() => {
                  if (!swipeMoved.current) setGalleryOpen(true);
                }}
                className="h-full w-full shrink-0 focus:outline-none cursor-pointer"
              >
                <img
                  src={imgSrc}
                  alt={`${listing.title} photo ${idx + 1}`}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </motion.div>

          {/* Subtle Bottom Scrim for Pill Readability */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
          />

          {/* Top Bar: Frosted Glass Back on Left, Share & Save Heart on Right (44px touch targets) */}
          <div className="pointer-events-none absolute inset-x-0 top-3.5 z-20 flex items-center justify-between px-3.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Back"
              className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#0F172A]/62 text-white shadow-sm backdrop-blur-md transition-all hover:bg-[#0F172A]/78 active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" weight="bold" />
            </button>

            <div className="pointer-events-auto flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label="Share listing"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#0F172A]/62 text-white shadow-sm backdrop-blur-md transition-all hover:bg-[#0F172A]/78 active:scale-95 cursor-pointer"
              >
                <ShareNetwork className="h-5 w-5" weight="bold" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isGuest) {
                    promptGuestLogin('Sign in to save listings.');
                    return;
                  }
                  toggleSavedListing(listing.id);
                }}
                aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
                aria-pressed={isSaved}
                className={cn(
                  'inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer',
                  isSaved
                    ? 'border-white/35 bg-[#EF4444]/85 text-white hover:bg-[#EF4444]'
                    : 'border-white/30 bg-[#0F172A]/62 text-white hover:bg-[#0F172A]/78',
                )}
              >
                <Heart className="h-5 w-5" weight={isSaved ? 'fill' : 'bold'} />
              </button>
            </div>
          </div>

          {/* Right-Side Vertical Preview Thumbnails Stack */}
          {previewThumbs.length > 1 && (
            <div className="absolute right-3.5 bottom-14 z-20 flex flex-col gap-2">
              {previewThumbs.map((thumbSrc, idx) => {
                const isLastMore = idx === 2 && extraPhotosCount > 0;
                const isActive = idx === safePhotoIdx;
                return (
                  <button
                    key={`thumb-${thumbSrc}-${idx}`}
                    type="button"
                    aria-label={
                      isLastMore ? `View all ${galleryImages.length} photos` : `Preview photo ${idx + 1}`
                    }
                    onClick={() => {
                      if (isLastMore) {
                        setGalleryOpen(true);
                      } else {
                        setActivePhotoIdx(idx);
                      }
                    }}
                    className={cn(
                      'relative h-[50px] w-[50px] overflow-hidden rounded-[12px] border-2 bg-slate-800 shadow-md transition-transform cursor-pointer',
                      isActive ? 'border-white scale-105 ring-2 ring-black/25' : 'border-white/90 hover:scale-105',
                    )}
                  >
                    <img
                      src={thumbSrc}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                    {isLastMore && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#111827]/65 text-[14px] font-bold text-white">
                        +{extraPhotosCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom Overlay: Left Rating + Service Tag Pills, Right Pagination Dots */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#0F172A]/72 px-3 py-1.5 text-[14px] leading-[20px] font-semibold text-white shadow-sm backdrop-blur-md">
                <PhosphorStar className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                {provider.ratingAverage.toFixed(1)}
              </span>
              <span
                className="inline-flex items-center rounded-full px-3.5 py-1.5 text-[14px] leading-[20px] font-semibold text-white shadow-sm"
                style={{ backgroundColor: serviceTheme.primaryHex }}
              >
                {heroCategoryTag}
              </span>
            </div>

            {galleryImages.length > 1 && (
              <div
                role="tablist"
                aria-label="Gallery images"
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0F172A]/62 px-2.5 py-1.5 backdrop-blur-md"
              >
                {galleryImages.map((_, idx) => {
                  const active = idx === safePhotoIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`View photo ${idx + 1} of ${galleryImages.length}`}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={cn(
                        'h-2 rounded-full transition-all cursor-pointer',
                        active ? 'w-4 bg-white' : 'w-2 bg-white/65 hover:bg-white',
                      )}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Container (16px padding, generous 28px major section spacing) */}
      <div className="space-y-7 px-4 pt-6">
        {isUnavailable && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[12px] bg-[#FEF2F2] p-3.5 text-[#B91C1C]"
          >
            <AlertTriangle size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-[14px] font-semibold">This listing is currently unavailable</p>
              <p className="text-[14px]">New bookings are paused for inactive listings.</p>
            </div>
          </div>
        )}

        {/* ==================== FOOD MODULE ==================== */}
        {listing.category === 'food' &&
          (() => {
            const { details, allergens, fulfillmentLabel } = buildFoodDetailSections(listing);
            return (
              <>
                {/* Food Overview */}
                <section className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
                      {listing.title}
                    </h1>
                    <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[14px] font-medium text-[var(--rahi-fg)]">
                      <Star size={16} className="fill-[#F59E0B] text-[#F59E0B]" />
                      {provider.ratingAverage.toFixed(1)}
                      <span className="text-[var(--rahi-fg-muted)]">({provider.reviewCount})</span>
                    </span>
                  </div>

                  {establishment && (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E5E7EB]/85 bg-[var(--rahi-canvas)]/70 px-3 py-2 text-[13.5px] dark:border-slate-800">
                      <span className="truncate font-medium text-[var(--rahi-fg)]">
                        Kitchen: <span className="font-semibold">{establishment.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/food/kitchen/${establishment.id}`)}
                        className="shrink-0 font-semibold text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                      >
                        View full menu →
                      </button>
                    </div>
                  )}

                  <PriceDisplay price={customerPriceFormatted} />

                  <p className="text-[15.5px] leading-[23px] font-normal text-[var(--rahi-fg)]">
                    {listing.portionSize}
                  </p>

                  <p className="flex items-center gap-2 text-[14.5px] leading-[21px] text-[var(--rahi-fg-muted)]">
                    <MapPin size={18} strokeWidth={1.75} className="shrink-0 text-[var(--rahi-fg-muted)]" />
                    <span>
                      {listing.publicLocation.label}
                      {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
                    </span>
                  </p>

                  {isGuest && (
                    <GuestBlurredRow
                      label="Exact address hidden"
                      blurredPlaceholder="House 14, Lane 3, Near Main Square"
                      onLoginClick={() => promptGuestLogin()}
                    />
                  )}
                </section>

                {/* Availability & Fulfillment Selector */}
                <DetailSection title="Fulfillment & Availability">
                  <div className="space-y-3">
                    <div
                      className={cn(
                        'grid gap-2.5',
                        foodSupportsPickup && foodSupportsDelivery ? 'grid-cols-2' : 'grid-cols-1',
                      )}
                      role="radiogroup"
                      aria-label="Choose fulfillment method"
                    >
                      {foodSupportsPickup && (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={activeFoodMode === 'pickup'}
                          onClick={() => setFoodFulfillmentMode('pickup')}
                          className={cn(
                            'flex items-center justify-between gap-2.5 rounded-[14px] border px-3.5 py-3 text-left transition-colors cursor-pointer',
                            activeFoodMode === 'pickup'
                              ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                              : 'border-[var(--rahi-divider)] bg-[var(--rahi-canvas)]/70 text-[var(--rahi-fg)]',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ShoppingBag size={18} className="shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold">Pickup</p>
                              <p className="text-[13px] font-normal text-[#475569] dark:text-slate-300 truncate">Self-collect</p>
                            </div>
                          </div>
                          <span className="shrink-0 text-[15px] font-bold tabular-nums">
                            {formatCurrencyMinor(
                              getFoodFulfillmentPriceMinor(listing, 'pickup'),
                              listing.currency,
                              language,
                            )}
                          </span>
                        </button>
                      )}

                      {foodSupportsDelivery && (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={activeFoodMode === 'delivery'}
                          onClick={() => setFoodFulfillmentMode('delivery')}
                          className={cn(
                            'flex items-center justify-between gap-2.5 rounded-[14px] border px-3.5 py-3 text-left transition-colors cursor-pointer',
                            activeFoodMode === 'delivery'
                              ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                              : 'border-[var(--rahi-divider)] bg-[var(--rahi-canvas)]/70 text-[var(--rahi-fg)]',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Truck size={18} className="shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold">Delivery</p>
                              <p className="text-[13px] font-normal text-[#475569] dark:text-slate-300 truncate">
                                Up to {listing.deliveryRadiusKm ?? 4} km
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-[15px] font-bold tabular-nums">
                            {formatCurrencyMinor(
                              getFoodFulfillmentPriceMinor(listing, 'delivery'),
                              listing.currency,
                              language,
                            )}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <InformationTile
                        icon={Clock}
                        label={activeFoodMode === 'delivery' ? 'Delivery hours' : 'Pickup hours'}
                        value={
                          activeFoodMode === 'delivery' && listing.deliveryFrom && listing.deliveryUntil
                            ? `${listing.deliveryFrom} – ${listing.deliveryUntil}`
                            : `${listing.availableFrom} – ${listing.availableUntil}`
                        }
                      />
                      <InformationTile
                        icon={Package}
                        label="Quantity left"
                        value={`${listing.availableServings} servings`}
                        tone="positive"
                      />
                      <div className="col-span-2">
                        <InformationTile
                          icon={Truck}
                          label="Fulfillment options"
                          value={fulfillmentLabel}
                        />
                      </div>
                    </div>
                  </div>
                </DetailSection>

                {/* Food Details */}
                <DetailSection title="Food Details">
                  <FeatureGrid items={details} />
                </DetailSection>

                {/* Allergens */}
                <DetailSection title="Allergens">
                  <RulesList items={allergens} />
                </DetailSection>

                {/* About the Food */}
                {showDescription && (
                  <DetailSection title="About the Food">
                    <ExpandableDescription text={listing.description} />
                  </DetailSection>
                )}

                <ProviderProfileBlock
                  sectionTitle="Provider"
                  provider={provider}
                  isGuest={isGuest}
                  onViewProfile={() => setProviderProfileOpen(true)}
                  onLoginClick={() => promptGuestLogin()}
                />
              </>
            );
          })()}

        {/* ==================== TRAVEL MODULE ==================== */}
        {listing.category === 'ride' &&
          (() => {
            const { vehicleTypeName, features, preferences } = buildRideDetailSections(listing);
            return (
              <>
                {/* Ride Overview */}
                <section className="space-y-2.5">
                  <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
                    {listing.title}
                  </h1>

                  <PriceDisplay
                    price={customerPriceFormatted}
                    suffix="/ seat"
                  />

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px]">
                    <span className="inline-flex items-center gap-1.5 font-normal text-[var(--rahi-fg-muted)]">
                      <Clock size={18} strokeWidth={1.75} className="text-[var(--rahi-fg-muted)]" />
                      {formatDateTime(listing.departureAt, 'dd MMM · h:mm a', language)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--rahi-success)]">
                      <Users size={18} strokeWidth={1.75} />
                      {listing.availableSeats}{' '}
                      {listing.availableSeats === 1 ? 'seat' : 'seats'} left
                    </span>
                  </div>

                  {isGuest && (
                    <GuestBlurredRow
                      label="Pickup point & vehicle number hidden"
                      blurredPlaceholder="Gate 2 Pickup · MP 09 XX 4821"
                      onLoginClick={() => promptGuestLogin()}
                    />
                  )}
                </section>

                {/* Route Timeline */}
                <DetailSection title="Route">
                  <RouteTimeline
                    originLabel={listing.origin.label}
                    destinationLabel={listing.destination.label}
                    stops={listing.routeStops}
                    accentColor={serviceTheme.primaryHex}
                  />
                </DetailSection>

                {/* Vehicle Details */}
                <DetailSection title="Vehicle Details">
                  <div className="flex items-center gap-3.5 pb-1">
                    <img
                      src={listing.images[0] || '/assets/rides/ac-sedan.webp'}
                      alt={listing.vehicle.makeModel}
                      className="h-16 w-24 shrink-0 rounded-[12px] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-semibold text-[var(--rahi-fg)]">
                        {listing.vehicle.makeModel}
                      </p>
                      <p className="text-[14.5px] font-normal text-[var(--rahi-fg-muted)]">
                        {vehicleTypeName} · {listing.vehicle.color}
                      </p>
                    </div>
                  </div>
                  <FeatureGrid items={features} />
                </DetailSection>

                {/* Ride Preferences */}
                {preferences.length > 0 && (
                  <DetailSection title="Ride Preferences">
                    <RulesList items={preferences} />
                  </DetailSection>
                )}

                {/* About the Ride */}
                {showDescription && (
                  <DetailSection title="About the Ride">
                    <ExpandableDescription text={listing.description} />
                  </DetailSection>
                )}

                <ProviderProfileBlock
                  sectionTitle="Driver"
                  provider={provider}
                  isGuest={isGuest}
                  onViewProfile={() => setProviderProfileOpen(true)}
                  onLoginClick={() => promptGuestLogin()}
                />
              </>
            );
          })()}

        {/* ==================== STAY MODULE ==================== */}
        {listing.category === 'stay' &&
          (() => {
            const { propertyDetails, amenities, rules } = buildStayDetailSections(listing, language);
            const propertyTypeLabel = STAY_PROPERTY_LABELS[listing.propertyType] || 'Stay';
            const furnishingLabel =
              listing.furnishing === 'furnished'
                ? 'Furnished'
                : listing.furnishing === 'semi_furnished'
                  ? 'Semi-furnished'
                  : 'Unfurnished';

            return (
              <>
                {/* Property Overview */}
                <section className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
                      {listing.title}
                    </h1>
                    <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[14px] font-medium text-[var(--rahi-fg)]">
                      <Star size={16} className="fill-[#F59E0B] text-[#F59E0B]" />
                      {provider.ratingAverage.toFixed(1)}
                      <span className="text-[var(--rahi-fg-muted)]">({provider.reviewCount})</span>
                    </span>
                  </div>

                  {establishment && (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E5E7EB]/85 bg-[var(--rahi-canvas)]/70 px-3 py-2 text-[13.5px] dark:border-slate-800">
                      <span className="truncate font-medium text-[var(--rahi-fg)]">
                        Kitchen: <span className="font-semibold">{establishment.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/food/kitchen/${establishment.id}`)}
                        className="shrink-0 font-semibold text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                      >
                        View full menu →
                      </button>
                    </div>
                  )}

                  {listing.category === 'stay' && listing.propertyId && (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#FECDD3] bg-[#FFF1F2]/70 px-3 py-2 text-[13.5px] dark:border-rose-900/50 dark:bg-rose-950/30">
                      <span className="truncate font-medium text-[var(--rahi-fg)]">
                        Property: <span className="font-semibold">{listing.propertyBusinessName || 'Stay Property'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/stay/property/${listing.propertyId}`)}
                        className="shrink-0 font-semibold text-[#BE185D] hover:underline cursor-pointer dark:text-rose-300"
                      >
                        View all rooms →
                      </button>
                    </div>
                  )}

                  <PriceDisplay
                    price={customerPriceFormatted}
                    suffix={`/ ${listing.billingPeriod}`}
                  />

                  <p className="flex flex-wrap items-center gap-1.5 text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
                    <MapPin size={18} strokeWidth={1.75} className="shrink-0 text-[var(--rahi-fg-muted)]" />
                    <span>
                      {propertyTypeLabel} · {listing.publicLocation.label}
                      {distanceKm >= 0.1 ? ` · ${formatDistanceKm(distanceKm, language)}` : ''}
                    </span>
                  </p>

                  {isGuest && (
                    <GuestBlurredRow
                      label="Exact address hidden"
                      blurredPlaceholder="Plot 24, Scheme 54, Main Road"
                      onLoginClick={() => promptGuestLogin()}
                    />
                  )}
                </section>

                {/* Property Highlights */}
                <DetailSection title="Property Highlights">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-[var(--rahi-divider)] py-3.5 text-[15.5px] font-normal text-[var(--rahi-fg)]">
                    <span className="inline-flex items-center gap-2">
                      <BedDouble size={20} strokeWidth={1.75} className="text-[var(--rahi-fg-muted)]" />
                      <span>
                        {listing.bedrooms} {listing.bedrooms === 1 ? 'Bed' : 'Beds'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Bath size={20} strokeWidth={1.75} className="text-[var(--rahi-fg-muted)]" />
                      <span>
                        {listing.bathrooms} {listing.bathrooms === 1 ? 'Bath' : 'Baths'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Sofa size={20} strokeWidth={1.75} className="text-[var(--rahi-fg-muted)]" />
                      <span>{furnishingLabel}</span>
                    </span>
                  </div>
                </DetailSection>

                {/* Property Details */}
                <DetailSection title="Property Details">
                  <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
                    {propertyDetails.map((row) => (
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

                {/* Amenities */}
                {amenities.length > 0 && (
                  <DetailSection title="Amenities">
                    <FeatureGrid items={amenities} />
                  </DetailSection>
                )}

                {/* Property Rules */}
                {rules.length > 0 && (
                  <DetailSection title="Property Rules">
                    <RulesList items={rules} />
                  </DetailSection>
                )}

                {/* About the Property */}
                {showDescription && (
                  <DetailSection title="About the Property">
                    <ExpandableDescription text={listing.description} />
                  </DetailSection>
                )}

                <ProviderProfileBlock
                  sectionTitle="Owner"
                  provider={provider}
                  isGuest={isGuest}
                  onViewProfile={() => setProviderProfileOpen(true)}
                  onLoginClick={() => promptGuestLogin()}
                />
              </>
            );
          })()}

        {/* Protected Contact & Address Card (Blurred/Protected until booking is confirmed) */}
        {hasActiveBooking ? (
          <ContactDetailsBlock
            phone={provider.contactPhone}
            address={listing.privateAddress}
            onCopyPhone={() => void handleCopyPhone()}
          />
        ) : (
          <LockedGuestDetailsBlock
            addressLabel={listing.category === 'ride' ? 'Pickup Landmark' : 'Exact Address'}
            isGuest={isGuest}
            onLoginClick={() => promptGuestLogin('Sign in to book and view exact location details.')}
          />
        )}

        {/* Consistent Reviews Section (Without Fake Progress Charts) */}
        <ReviewSection
          ratingAverage={provider.ratingAverage}
          reviewCount={provider.reviewCount + submittedReviews.length}
          attributionLabel={
            listing.category === 'ride'
              ? 'Driver ratings from completed trips'
              : listing.category === 'stay'
                ? 'Host & property reviews'
                : 'Customer reviews for this kitchen'
          }
          reviews={reviews}
          onSeeAll={() => {
            if (isGuest) {
              promptGuestLogin('Sign in to view all customer reviews.');
              return;
            }
            setAllReviewsOpen(true);
          }}
          onGiveReview={() => {
            if (isGuest) {
              promptGuestLogin('Sign in to submit a review.');
              return;
            }
            setGiveReviewOpen(true);
          }}
        />

        {/* Secondary Actions (Read Aloud, Report & Date) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rahi-divider)] pt-5 text-[14px] font-normal text-[var(--rahi-fg-muted)]">
          <span>Posted {formatDateTime(listing.createdAt, 'dd MMM yyyy', language)}</span>
          <div className="flex items-center gap-2">
            <ReadAloudButton
              variant="inline"
              alwaysVisible
              size="sm"
              text={speechSummary}
              accentColor={serviceTheme.primaryHex}
              label={language === 'hi' ? 'सुनें' : 'Read aloud'}
              stopLabel={language === 'hi' ? 'रोकें' : 'Stop'}
            />
            <button
              type="button"
              onClick={() => {
                if (isGuest) {
                  promptGuestLogin('Sign in to report a listing.');
                  return;
                }
                setReportOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-[14px] font-medium text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-canvas)] hover:text-[var(--rahi-fg)] cursor-pointer"
            >
              <Flag size={16} />
              Report
            </button>
          </div>
        </div>

        {/* Recommended Section Reusing ListingCard */}
        {recommendedItems.length > 0 && (
          <DetailSection
            divider
            title={
              listing.category === 'food'
                ? 'Recommended Food'
                : listing.category === 'ride'
                  ? 'Recommended Rides'
                  : 'Recommended Stays'
            }
          >
            {listing.category === 'ride' ? (
              <HorizontalCarousel ariaLabel="Recommended Rides">
                {recommendedItems.map((recItem) => (
                  <div
                    key={recItem.listing.id}
                    className="flex w-[calc((100%-12px)/2)] min-w-[164px] shrink-0 snap-start"
                  >
                    <ListingCard
                      item={recItem}
                      layout="grid2"
                      isSaved={savedListingIds.includes(recItem.listing.id)}
                      onToggleSave={(recId) => {
                        if (isGuest) {
                          promptGuestLogin('Sign in to save listings.');
                          return;
                        }
                        toggleSavedListing(recId);
                      }}
                    />
                  </div>
                ))}
              </HorizontalCarousel>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {recommendedItems.slice(0, 4).map((recItem) => (
                  <ListingCard
                    key={recItem.listing.id}
                    item={recItem}
                    layout="grid2"
                    isSaved={savedListingIds.includes(recItem.listing.id)}
                    onToggleSave={(recId) => {
                      if (isGuest) {
                        promptGuestLogin('Sign in to save listings.');
                        return;
                      }
                      toggleSavedListing(recId);
                    }}
                  />
                ))}
              </div>
            )}
          </DetailSection>
        )}
      </div>

      {/* Sticky Booking / View Booking Bottom Bar */}
      <StickyBookingBar
        hasActiveBooking={hasActiveBooking}
        isUnavailable={isUnavailable}
        customerPriceFormatted={customerPriceFormatted}
        priceSuffix={priceSuffixLabel}
        priceCaption={
          listing.category === 'food'
            ? activeFoodMode === 'delivery'
              ? 'Local delivery · per serving'
              : 'Self-pickup · per serving'
            : undefined
        }
        ctaLabel={categoryCtaLabel}
        accentColor={serviceTheme.primaryHex}
        accentGradient={serviceTheme.gradientCss}
        isPhoneFrame={isPhoneFrame}
        onBook={() => {
          const checkoutTarget =
            listing.category === 'food'
              ? `/app/checkout/${listing.id}?fulfillment=${activeFoodMode}`
              : `/app/checkout/${listing.id}`;
          if (isGuest) {
            openAuthSheet(
              checkoutTarget,
              `Sign in to continue booking ${listing.title}.`,
            );
            return;
          }
          navigate(checkoutTarget);
        }}
        onViewBooking={
          activeBookingForListing
            ? () => navigate(`/app/bookings/${activeBookingForListing.id}`)
            : undefined
        }
      />

      {/* Full-Screen Gallery Lightbox on Image Tap */}
      <DialogPrimitive.Root open={galleryOpen} modal={!isFigmaExportActive()} onOpenChange={setGalleryOpen}>
        <DialogPrimitive.Portal container={portalContainer ?? undefined}>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/95" />
          <DialogPrimitive.Content
            onOpenAutoFocus={(e) => {
              if (isFigmaExportActive()) e.preventDefault();
            }}
            aria-label={`${listing.title} full-screen gallery`}
            className="fixed inset-0 z-50 flex flex-col justify-between p-4 focus:outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              {listing.title} photos
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Swipe or use buttons to browse all service images.
            </DialogPrimitive.Description>

            <div className={cn('flex items-center justify-between', isPhoneFrame ? 'pt-10' : 'pt-2')}>
              <span className="text-[14px] font-medium text-white">
                {safePhotoIdx + 1} / {galleryImages.length}
              </span>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close full-screen gallery"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#0F172A] shadow-sm hover:bg-white cursor-pointer"
                >
                  <X className="h-[22px] w-[22px]" weight="regular" />
                </button>
              </DialogPrimitive.Close>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden">
              <motion.div
                animate={{ x: `-${safePhotoIdx * 100}%` }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 340, damping: 34 }
                }
                drag={reducedMotion || galleryImages.length <= 1 ? false : 'x'}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -38) {
                    setActivePhotoIdx((i) => (i + 1) % galleryImages.length);
                  } else if (info.offset.x > 38) {
                    setActivePhotoIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
                  }
                }}
                className="flex h-full w-full items-center"
              >
                {galleryImages.map((imgSrc, idx) => (
                  <div
                    key={`fs-${imgSrc}-${idx}`}
                    className="flex h-full w-full shrink-0 items-center justify-center"
                  >
                    <img
                      src={imgSrc}
                      alt={`${listing.title} full view ${idx + 1}`}
                      draggable={false}
                      className="max-h-[75vh] w-full object-contain"
                    />
                  </div>
                ))}
              </motion.div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActivePhotoIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                    }
                    className="absolute left-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#0F172A] shadow-sm hover:bg-white cursor-pointer"
                  >
                    <CaretLeft className="h-[22px] w-[22px]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setActivePhotoIdx((i) => (i + 1) % galleryImages.length)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#0F172A] shadow-sm hover:bg-white cursor-pointer"
                  >
                    <CaretRight className="h-[22px] w-[22px]" />
                  </button>
                </>
              )}
            </div>

            {galleryImages.length > 1 ? (
              <div className="flex items-center justify-center gap-2 pb-6">
                {galleryImages.map((_, idx) => (
                  <button
                    key={`fs-dot-${idx}`}
                    type="button"
                    aria-label={`Select photo ${idx + 1}`}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all cursor-pointer',
                      idx === safePhotoIdx ? 'w-5 bg-white' : 'w-2 bg-white/50',
                    )}
                  />
                ))}
              </div>
            ) : (
              <div className="pb-6" />
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* All Reviews Sheet */}
      <BottomSheet
        open={allReviewsOpen}
        onOpenChange={setAllReviewsOpen}
        title={`Reviews (${provider.reviewCount})`}
        description={`${provider.ratingAverage.toFixed(1)} out of 5`}
      >
        <div className="divide-y divide-[#E5E7EB]">
          {reviews.map((rev) => (
            <div key={`sheet-${rev.id}`} className="py-3.5 first:pt-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[15px] font-semibold text-[#111827]">{rev.author}</p>
                  <p className="text-[14px] text-[#475569]">
                    {rev.date}
                    {rev.verified ? ' · Verified' : ''}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#111827]">
                  <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                  {rev.rating.toFixed(1)}
                </span>
              </div>
              <p className="mt-1.5 text-[16px] leading-[24px] text-[#111827]">{rev.text}</p>
            </div>
          ))}
        </div>
      </BottomSheet>

      {/* Provider / Driver / Owner Profile Sheet */}
      <BottomSheet
        open={providerProfileOpen}
        onOpenChange={setProviderProfileOpen}
        title={provider.displayName}
        description={provider.city}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <img
              src={resolveProviderPortrait(provider.avatarUrl)}
              alt={provider.displayName}
              className="h-16 w-16 shrink-0 rounded-full object-cover object-top ring-1 ring-[var(--rahi-divider)]"
            />
            <div>
              <p className="text-[18px] font-bold text-[var(--rahi-fg)]">{provider.displayName}</p>
              <p className="text-[14px] text-[var(--rahi-fg-muted)]">
                {provider.verificationStatus === 'approved' && (
                  <span className="font-medium text-[var(--rahi-success)]">
                    <ShieldCheck size={14} className="mr-1 inline" />
                    Verified ·{' '}
                  </span>
                )}
                ★ {provider.ratingAverage.toFixed(1)} ({provider.reviewCount})
              </p>
            </div>
          </div>

          <p className="text-[15.5px] leading-[25px] text-[var(--rahi-fg-muted)]">{provider.bio}</p>

          <dl className="space-y-2.5 border-t border-[var(--rahi-divider)] pt-3 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt className="font-normal text-[var(--rahi-fg-muted)]">Completed bookings</dt>
              <dd className="font-medium text-[var(--rahi-fg)]">{provider.completedConnections}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-normal text-[var(--rahi-fg-muted)]">Services</dt>
              <dd className="font-medium capitalize text-[var(--rahi-fg)]">
                {provider.categories.join(', ')}
              </dd>
            </div>
          </dl>
        </div>
      </BottomSheet>

      {/* Report Dialog */}
      <ModalDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        title="Report Listing"
        description="Flag inaccurate details, pricing issues, or safety concerns."
      >
        <div className="space-y-4">
          <SelectField
            label="Reason"
            value={reportReason}
            onValueChange={setReportReason}
            options={[
              { value: 'Misleading information', label: 'Misleading information' },
              { value: 'Listing already unavailable', label: 'Listing already unavailable' },
              { value: 'Safety or hygiene concern', label: 'Safety or hygiene concern' },
              { value: 'Inappropriate behaviour', label: 'Inappropriate behaviour' },
            ]}
          />
          <TextAreaField
            label="Details"
            placeholder="Briefly describe what looks wrong…"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={reportDetails.trim().length < 5}
              onClick={handleSubmitReport}
            >
              Submit Report
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* Customer Give Review Form + Review Submitted Successfully Popup */}
      <GiveReviewModals
        formOpen={giveReviewOpen}
        onFormOpenChange={setGiveReviewOpen}
        successOpen={reviewSuccessOpen}
        onSuccessOpenChange={setReviewSuccessOpen}
        fixedListingTitle={listing.title}
        accentHex={serviceTheme.primaryHex}
        submitting={submittingReview}
        onSubmit={async ({ listingTitle, rating, comment }) => {
          setSubmittingReview(true);
          try {
            await rahiService.submitCustomerReview({
              providerId: provider.id,
              listingId: listing.id,
              listingTitle,
              category: listing.category,
              customerName: currentUser?.name || 'Rahi Member',
              rating,
              comment,
            });
            setSubmittedReviews((prev) => [
              {
                id: `rev-sub-${Date.now()}`,
                author: currentUser?.name || 'Rahi Member',
                date: 'Just now',
                verified: true,
                rating,
                text: comment,
              },
              ...prev,
            ]);
          } finally {
            setSubmittingReview(false);
          }
        }}
      />
    </div>
  );
}
