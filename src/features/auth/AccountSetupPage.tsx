import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ServiceCategory } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { rahiService } from '@/services/mock/rahiService';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ServiceCategoryCards } from '@/components/shared/ServiceCategoryCards';

export function AccountSetupPage() {
  const navigate = useNavigate();
  const { currentUser, updateUser, switchRole } = useAuthStore();
  const setActiveCategory = useDiscoveryStore((s) => s.setActiveCategory);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const [openingId, setOpeningId] = useState<ServiceCategory | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleOpenCategory = async (
    chosenCategory: ServiceCategory | 'all',
    destinationRoute: string,
  ) => {
    if (openingId) return;
    if (chosenCategory !== 'all') {
      setOpeningId(chosenCategory);
    }
    try {
      setActiveCategory(chosenCategory);
      if (currentUser) {
        const updated = await rahiService.updateUserProfile(currentUser.id, {
          activeRole: 'customer',
          profileCompleted: true,
          onboardingCompleted: true,
        });
        updateUser(updated);
      }
      switchRole('customer');
      if (chosenCategory !== 'all' && !reducedMotion) {
        await new Promise<void>((resolve) => {
          redirectTimerRef.current = window.setTimeout(resolve, 180);
        });
      }
      navigate(destinationRoute, { replace: true });
    } finally {
      setOpeningId(null);
    }
  };

  const handleSwitchProvider = async () => {
    if (currentUser) {
      const updated = await rahiService.updateUserProfile(currentUser.id, {
        activeRole: 'provider',
        roles: currentUser.roles.includes('provider')
          ? currentUser.roles
          : [...currentUser.roles, 'provider'],
        profileCompleted: true,
        onboardingCompleted: true,
      });
      updateUser(updated);
    }
    switchRole('provider');
    navigate('/provider', { replace: true });
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-full max-w-md flex-col justify-between bg-white px-4 py-6"
    >
      <header className="flex items-center justify-between">
        <BrandLogo variant="icon-only" size="sm" />
        <button
          type="button"
          onClick={() => void handleOpenCategory('all', '/app')}
          className="min-h-[40px] px-2 text-[14px] font-semibold text-[#475569] hover:text-[#111827] cursor-pointer"
        >
          {language === 'hi' ? 'सभी देखें' : 'Browse all'}
        </button>
      </header>

      <section className="my-auto py-4 space-y-5">
        <div className="space-y-1">
          <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.02em] text-[#111827]">
            {language === 'hi' ? 'आप क्या ढूंढ रहे हैं?' : 'What are you looking for?'}
          </h1>
          <p className="text-[14px] leading-[20px] text-[#475569]">
            {language === 'hi'
              ? 'पास की सेवाएं देखने के लिए चुनें।'
              : 'Tap any option to explore nearby services.'}
          </p>
        </div>

        <ServiceCategoryCards
          mode="action"
          selected={openingId}
          disabled={Boolean(openingId)}
          labels={
            language === 'hi'
              ? { food: 'भोजन', ride: 'राइड', stay: 'स्टे' }
              : { food: 'Food', ride: 'Ride', stay: 'Stay' }
          }
          subtitles={
            language === 'hi'
              ? {
                  food: 'घर का ताज़ा खाना व टिफिन',
                  ride: 'शहर और हाइवे राइड्स',
                  stay: 'किराए के कमरे व फ्लैट',
                }
              : {
                  food: 'Homemade meals & tiffins',
                  ride: 'Shared & local rides',
                  stay: 'Rooms & flats near you',
                }
          }
          onSelect={(category) => void handleOpenCategory(category, `/app/${category}`)}
        />
      </section>

      <footer className="pt-2">
        <button
          type="button"
          onClick={handleSwitchProvider}
          className="w-full min-h-[44px] py-2 text-center text-[14px] font-semibold text-[#475569] hover:text-[#1E3A8A] cursor-pointer"
        >
          {language === 'hi'
            ? 'क्या आप सेवा देना चाहते हैं? प्रोवाइडर बनें'
            : 'Want to offer a service? Become a Provider'}
        </button>
      </footer>
    </main>
  );
}
