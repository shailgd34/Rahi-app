import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import type { ServiceCategory } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { ServiceCategoryCards } from '@/components/shared/ServiceCategoryCards';
import { Button } from '@/components/ui/Button';

export function CategorySelectionPage() {
  const navigate = useNavigate();
  const { intendedRole, selectedCategories, setSelectedCategories } = useAuthStore();
  const setActiveCategory = useDiscoveryStore((s) => s.setActiveCategory);

  const [picked, setPicked] = useState<ServiceCategory[]>(
    selectedCategories.length > 0 ? selectedCategories : ['food'],
  );

  const isProvider = intendedRole === 'provider';

  const toggleCategory = (cat: ServiceCategory) => {
    setPicked((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleContinue = () => {
    const finalCats: ServiceCategory[] = picked.length > 0 ? picked : ['food'];
    setSelectedCategories(finalCats);

    if (isProvider) {
      navigate('/provider', { replace: true });
      return;
    }

    const first = finalCats[0] ?? 'food';
    setActiveCategory(first);
    navigate(`/app/${first}`, { replace: true });
  };

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-[var(--rahi-canvas)] px-4 pt-3 pb-6"
    >
      <div>
        {/* Minimal Header (Back button only; logo kept on loading screen) */}
        <header className="flex h-11 items-center">
          <button
            type="button"
            onClick={() => navigate('/location')}
            aria-label="Back to location"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" weight="bold" />
          </button>
        </header>

        {/* Heading */}
        <section className="mt-4">
          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-[var(--rahi-fg)]"
          >
            {isProvider ? 'What would you like to offer?' : 'What are you looking for?'}
          </h1>
          <p className="mt-1.5 text-[14.5px] leading-[21px] text-[var(--rahi-fg-muted)]">
            {isProvider
              ? 'Select one or more services you want to share.'
              : 'Select one or more services to explore nearby.'}
          </p>
        </section>

        {/* Three Large Visual Category Cards (Multi-Select Enabled) */}
        <section className="mt-5">
          <ServiceCategoryCards
            mode="multi"
            selectedCategories={picked}
            onSelect={toggleCategory}
          />
        </section>
      </div>

      {/* Fixed Bottom Continue Action */}
      <footer className="sticky bottom-0 z-20 mt-6 bg-[var(--rahi-canvas)] pt-3">
        <Button fullWidth size="lg" onClick={handleContinue} className="h-[54px] rounded-[14px]">
          Continue
        </Button>
      </footer>
    </main>
  );
}
