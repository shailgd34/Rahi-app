import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Pencil, ShieldAlert } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { ServicePreviewContent } from './ServicePreviewContent';

export function ServicePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);

  const query = useQuery({
    queryKey: ['provider-service-preview', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Customer Preview" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
          <SkeletonLoader className="h-64 rounded-[16px]" />
          <SkeletonLoader className="h-44 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Customer Preview" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState
            description="Could not load preview for this service."
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>
    );
  }

  const { listing, provider } = query.data;
  const theme = SERVICE_THEMES[listing.category];
  const isCategoryVerified =
    provider.verificationStatus === 'approved' ||
    provider.categoryVerification[listing.category] === 'approved';
  const needsPublish = listing.status === 'draft' || listing.status === 'expired';

  return (
    <div className="min-h-full bg-white pb-28">
      <AppHeader
        variant="internal"
        title="Customer Preview"
        backTo={`/provider/services/${listing.id}`}
        rightSlot={
          <Link
            to={`/provider/services/${listing.id}/edit`}
            className="inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-[14px] font-semibold text-[#111827] hover:bg-[#F5F6F8]"
          >
            <Pencil size={15} />
            Edit
          </Link>
        }
      />

      <div className="mx-auto max-w-2xl">
        <div className="bg-[#F5F6F8] px-4 py-2.5 text-[14px] font-medium text-[#475569]">
          Preview mode — showing how customers view your listing.
        </div>

        <ServicePreviewContent listing={listing} provider={provider} />
      </div>

      {/* Bottom Publish / Manage Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white px-4 py-3 safe-bottom">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {!isCategoryVerified && needsPublish ? (
            <div className="flex w-full items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#B45309]">
                <ShieldAlert size={16} />
                Verify identity before publishing
              </span>
              <Button size="md" onClick={() => navigate('/provider/register?step=2')}>
                Verify Now
              </Button>
            </div>
          ) : needsPublish ? (
            <>
              <Button
                variant="secondary"
                onClick={() => navigate(`/provider/services/${listing.id}/edit`)}
                className="shrink-0"
              >
                Edit
              </Button>
              <Button
                fullWidth
                size="lg"
                style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
                onClick={async () => {
                  if (!currentUser) return;
                  await rahiService.publishProviderListing(listing.id, currentUser.id);
                  navigate(`/provider/services/${listing.id}/published`, { replace: true });
                }}
              >
                Publish Service
              </Button>
            </>
          ) : (
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              onClick={() => navigate(`/provider/services/${listing.id}`)}
            >
              Back to Service Management
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
