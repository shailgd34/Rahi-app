import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { ServiceCategoryCards } from '@/components/shared/ServiceCategoryCards';
import { PROVIDER_PLANS } from './providerPlans';
import { WizardShell } from './WizardShell';
import { formatCurrencyMinor } from '@/utils/format';

export function AddServiceCategoryPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<ServiceCategory>('food');
  const activeTheme = SERVICE_THEMES[selected];

  return (
    <WizardShell
      title="Add Service"
      questionHeading="What service are you offering?"
      backTo="/provider"
      stepNumber={1}
      totalSteps={4}
      onSaveAndExit={() => navigate('/provider')}
      accentHex={activeTheme.primaryHex}
      onNextStep={() => navigate(`/provider/services/new/${selected}`)}
      nextLabel="Continue"
      cleanWhiteSurface
    >
      <ServiceCategoryCards
        mode="radio"
        selected={selected}
        onSelect={setSelected}
        subtitles={{
          food: `${formatCurrencyMinor(PROVIDER_PLANS.food.priceMinor, 'INR', 'en')} · ${PROVIDER_PLANS.food.validityDays} days`,
          ride: `${formatCurrencyMinor(PROVIDER_PLANS.ride.priceMinor, 'INR', 'en')} · ${PROVIDER_PLANS.ride.validityDays} days`,
          stay: `${formatCurrencyMinor(PROVIDER_PLANS.stay.priceMinor, 'INR', 'en')} · ${PROVIDER_PLANS.stay.validityDays} days`,
        }}
      />
    </WizardShell>
  );
}
