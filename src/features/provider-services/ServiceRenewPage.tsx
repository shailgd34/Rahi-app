import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { ListingPlanCard } from './ListingPlanCard';

export function ServiceRenewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);

  const query = useQuery({
    queryKey: ['provider-renew-service', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Renew Plan" backTo={`/provider/services/${id}`} />
        <div className="mx-auto max-w-2xl px-4 pt-5">
          <SkeletonLoader className="h-52 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Renew Plan" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState description="Unable to load renewal details." onRetry={() => void query.refetch()} />
        </div>
      </div>
    );
  }

  const { listing } = query.data;
  const theme = SERVICE_THEMES[listing.category];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-28">
      <AppHeader variant="internal" title="Renew Listing" backTo={`/provider/services/${listing.id}`} />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <div className="flex items-center gap-3.5 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
          />
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-bold text-[#111827]">{listing.title}</h2>
            <p className="mt-0.5 text-[14px] text-[#475569]">
              Current expiry: {formatDateTime(listing.expiresAt, 'dd MMM yyyy', language)}
            </p>
          </div>
        </div>

        <ListingPlanCard category={listing.category} actionType="renew" />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white px-4 py-3 safe-bottom">
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            size="lg"
            onClick={() => navigate(`/provider/checkout/${listing.id}?action=renew`)}
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
          >
            <RefreshCw size={18} className="mr-2" />
            Continue to Renewal Payment
          </Button>
        </div>
      </div>
    </div>
  );
}
