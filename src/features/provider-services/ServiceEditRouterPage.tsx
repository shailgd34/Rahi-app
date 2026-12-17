import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { FoodWizardPage } from './FoodWizardPage';
import { RideWizardPage } from './RideWizardPage';
import { StayWizardPage } from './StayWizardPage';

export function ServiceEditRouterPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.currentUser);

  const query = useQuery({
    queryKey: ['provider-edit-router', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Edit Service" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-5">
          <SkeletonLoader className="h-56 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Edit Service" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState
            description="Could not load service editor."
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>
    );
  }

  const category = query.data.listing.category;
  if (category === 'food') return <FoodWizardPage />;
  if (category === 'ride') return <RideWizardPage />;
  return <StayWizardPage />;
}
