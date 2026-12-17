import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from '@phosphor-icons/react';
import type { UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { Button } from '@/components/ui/Button';

export function RoleChoicePage() {
  const navigate = useNavigate();
  const { languageSelected, setIntendedRole } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const chooseRole = (role: UserRole) => {
    setIntendedRole(role);
    navigate(languageSelected ? '/auth' : '/language');
  };

  return (
    <main
      id="main-content"
      className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#0F172A]"
    >
      {/* Full-Bleed Edge-to-Edge Real Photograph (zero top or bottom white gaps) */}
      <motion.img
        src="/assets/onboarding/onboarding-welcome.jpg"
        alt="Mumbai neighborhood street scene with everyday commuters and auto-rickshaws"
        initial={reducedMotion ? false : { opacity: 0.55, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Top Gradient Scrim ensuring white status bar & floating controls read clearly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#0F172A]/70 via-[#0F172A]/25 to-transparent"
      />

      {/* Floating Top Bar cleanly positioned below Dynamic Island */}
      <header className="relative z-20 flex items-center justify-between px-4 pt-[56px]">
        <button
          type="button"
          onClick={() => navigate('/onboarding')}
          aria-label="Back to onboarding"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0F172A] shadow-sm backdrop-blur-xs hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" weight="bold" />
        </button>

        <Link
          to="/language"
          className="inline-flex min-h-[36px] items-center rounded-full bg-white/90 px-3.5 py-1 type-caption font-semibold text-[#0F172A] shadow-sm backdrop-blur-xs hover:bg-white"
        >
          EN / हिन्दी
        </Link>
      </header>

      {/* Smooth Dark Bottom Gradient Overlay directly over the image */}
      <section className="relative z-20 mt-auto bg-gradient-to-t from-[#0F172A] via-[#0F172A]/88 to-transparent px-6 pt-28 pb-10 space-y-5">
        <div className="flex flex-col items-center space-y-2.5 text-center">
          <div className="inline-flex items-center gap-2.5 select-none">
            <img
              src="/logo/rahi-icon-white.png"
              alt="Rahi"
              className="h-8 w-auto object-contain"
            />
            <img
              src="/logo/rahi-wordmark-white.png"
              alt=""
              aria-hidden="true"
              className="h-6 w-auto object-contain"
            />
          </div>
          <h1 className="type-h1 text-white">
            {language === 'hi' ? 'आस-पास मदद पाएं या सेवा दें' : 'Find help nearby, or lend a hand'}
          </h1>
          <p className="max-w-[320px] type-body text-white/85">
            {language === 'hi'
              ? 'घर का खाना, शेयर राइड्स और रहने की जगह खोजें — या अपनी सेवा दूसरों तक पहुंचाएं।'
              : 'Discover home meals, shared rides, and stays — or share yours with people nearby.'}
          </p>
        </div>

        <footer className="space-y-3 pt-1">
          <Button fullWidth size="lg" onClick={() => chooseRole('customer')}>
            {language === 'hi' ? 'शुरू करें' : 'Get Started'}
          </Button>
          <button
            type="button"
            onClick={() => chooseRole('provider')}
            className="inline-flex min-h-[44px] w-full items-center justify-center px-4 text-[15px] font-semibold text-white/90 transition-colors hover:text-white cursor-pointer"
          >
            {language === 'hi' ? 'सर्विस प्रोवाइडर बनें' : 'Become a Service Provider'}
          </button>
        </footer>
      </section>
    </main>
  );
}
