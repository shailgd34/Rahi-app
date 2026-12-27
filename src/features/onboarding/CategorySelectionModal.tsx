import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { ServiceCategory, UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

interface CategorySelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: UserRole;
}

function FoodCategoryIllustration() {
  return (
    <svg viewBox="0 0 72 72" fill="none" className="h-[68px] w-[68px] shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="64" height="60" rx="16" fill="#EFF6FF" />
      <path
        d="M28 17C28 14 31 14 31 11M36 16C36 13 39 13 39 10M44 17C44 14 47 14 47 11"
        stroke="#2563EB"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path d="M21 28C21 24.6863 23.6863 22 27 22H45C48.3137 22 51 24.6863 51 28H21Z" fill="#1E3A8A" />
      <rect x="32" y="18.5" width="8" height="4" rx="2" fill="#172554" />
      <rect x="19" y="29" width="34" height="12" rx="4" fill="#2563EB" />
      <rect x="21" y="42" width="30" height="12" rx="4" fill="#1E3A8A" />
      <circle cx="29" cy="35" r="2.2" fill="#FEF3C7" />
      <circle cx="36" cy="35" r="2.2" fill="#16A34A" />
      <circle cx="43" cy="35" r="2.2" fill="#FEF3C7" />
      <rect x="15" y="55" width="42" height="4.5" rx="2.25" fill="#172554" opacity="0.85" />
    </svg>
  );
}

function StayCategoryIllustration() {
  return (
    <svg viewBox="0 0 72 72" fill="none" className="h-[68px] w-[68px] shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="64" height="60" rx="16" fill="#FFF1F2" />
      <rect x="44" y="17" width="6" height="11" rx="2" fill="#9D174D" />
      <path d="M18 33H54V56C54 57.6569 52.6569 59 51 59H21C19.3431 59 18 57.6569 18 56V33Z" fill="#FFFFFF" />
      <path d="M18 33H54V56C54 57.6569 52.6569 59 51 59H21C19.3431 59 18 57.6569 18 56V33Z" fill="#FECDD3" fillOpacity="0.45" />
      <path d="M13 35L36 16L59 35" stroke="#BE185D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 34L36 17L57 34H15Z" fill="#E11D48" />
      <rect x="38" y="40" width="10" height="19" rx="2.5" fill="#BE185D" />
      <circle cx="45.5" cy="49.5" r="1.3" fill="#FDE047" />
      <rect x="23" y="40" width="10" height="10" rx="2.5" fill="#FDE68A" stroke="#E11D48" strokeWidth="1.5" />
    </svg>
  );
}

function VehicleCategoryIllustration() {
  return (
    <svg viewBox="0 0 72 72" fill="none" className="h-[68px] w-[68px] shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="64" height="60" rx="16" fill="#F5F3FF" />
      <rect x="11" y="53" width="50" height="4" rx="2" fill="#DDD6FE" />
      <path
        d="M21 31C22.4 26.5 26.2 24 31 24H42C46.5 24 50.2 26.5 51.8 31L54 36H18L21 31Z"
        fill="#7C3AED"
      />
      <path d="M24 32L26 27H35V32H24Z" fill="#FFFFFF" opacity="0.92" />
      <path d="M37 27H45.5L48 32H37V27Z" fill="#FFFFFF" opacity="0.92" />
      <rect x="14" y="34" width="44" height="15" rx="6" fill="#4C1D95" />
      <rect x="52" y="38.5" width="4.5" height="3.5" rx="1.5" fill="#FDE047" />
      <rect x="15.5" y="38.5" width="3.5" height="3.5" rx="1.5" fill="#DDD6FE" />
      <circle cx="24.5" cy="49.5" r="5.5" fill="#3B0764" />
      <circle cx="24.5" cy="49.5" r="2.2" fill="#E2E8F0" />
      <circle cx="47.5" cy="49.5" r="5.5" fill="#3B0764" />
      <circle cx="47.5" cy="49.5" r="2.2" fill="#E2E8F0" />
    </svg>
  );
}

const CATEGORY_OPTIONS: Array<{
  id: ServiceCategory;
  title: string;
  userSubtitle: string;
  providerSubtitle: string;
  accentHex: string;
  tintBgClass: string;
}> = [
  {
    id: 'food',
    title: 'Food',
    userSubtitle: 'Home-cooked meals',
    providerSubtitle: 'Sell home-cooked meals',
    accentHex: '#1E3A8A',
    tintBgClass: 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25',
  },
  {
    id: 'stay',
    title: 'Stay',
    userSubtitle: 'Rooms & homes',
    providerSubtitle: 'Offer rooms & homes',
    accentHex: '#BE185D',
    tintBgClass: 'bg-[#FFF1F2] dark:bg-[#4C0519]/45',
  },
  {
    id: 'ride',
    title: 'Vehicle',
    userSubtitle: 'Find a ride',
    providerSubtitle: 'Offer rides',
    accentHex: '#4C1D95',
    tintBgClass: 'bg-[#F5F3FF] dark:bg-[#2E1065]/45',
  },
];

export function CategorySelectionModal({
  open,
  onOpenChange,
  role,
}: CategorySelectionModalProps) {
  const navigate = useNavigate();
  const setSelectedCategories = useAuthStore((s) => s.setSelectedCategories);
  const setActiveCategory = useDiscoveryStore((s) => s.setActiveCategory);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const { portalContainer } = useMobileFrame();

  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());
  const isProvider = role === 'provider';

  // Start all 3 cards blank/unselected until the user taps one category
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedCategory(null);
    }
  }, [open]);

  const handleSelectCategory = (cat: ServiceCategory) => {
    setSelectedCategory(cat);
    setSelectedCategories([cat]);
    onOpenChange(false);

    if (isProvider) {
      navigate('/provider', { replace: true });
      return;
    }

    setActiveCategory(cat);
    navigate(`/app/${cat}`, { replace: true });
  };

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={disableMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={disableMotion ? undefined : { opacity: 0 }}
                transition={{ duration: disableMotion ? 0 : 0.22 }}
                className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content
              asChild
              onOpenAutoFocus={(e) => {
                if (isFigmaExportActive()) e.preventDefault();
              }}
            >
              <motion.section
                aria-label={isProvider ? 'What would you like to offer?' : 'What are you looking for?'}
                initial={disableMotion ? false : { opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={disableMotion ? undefined : { opacity: 0, scale: 0.95, y: 8 }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                }
                className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[22px] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] p-5 shadow-[0_24px_48px_rgba(15,23,42,0.18)] focus:outline-none max-h-[88dvh] overflow-y-auto no-scrollbar"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DialogPrimitive.Title
                      style={{ fontFamily: 'var(--rahi-font-heading)' }}
                      className="text-[21px] leading-[27px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]"
                    >
                      {isProvider ? 'What would you like to offer?' : 'What are you looking for?'}
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="mt-1 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
                      Tap a category to continue.
                    </DialogPrimitive.Description>
                  </div>
                  <DialogPrimitive.Close
                    aria-label="Close modal"
                    className="inline-flex h-9 w-9 -mr-1.5 -mt-1 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
                  >
                    <X size={18} strokeWidth={2} />
                  </DialogPrimitive.Close>
                </div>

                {/* Single-Select Category Cards Starting Blank */}
                <div role="radiogroup" aria-label="Service category" className="mt-4 space-y-2.5">
                  {CATEGORY_OPTIONS.map((cat, idx) => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        initial={disableMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          disableMotion
                            ? { duration: 0 }
                            : { duration: 0.22, delay: 0.05 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }
                        }
                        whileTap={disableMotion ? undefined : { scale: 0.985 }}
                        onClick={() => handleSelectCategory(cat.id)}
                        style={isSelected ? { borderColor: cat.accentHex } : undefined}
                        className={cn(
                          'flex w-full items-center gap-3.5 rounded-[16px] border p-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)]',
                          isSelected
                            ? cn(cat.tintBgClass, 'shadow-[0_6px_16px_rgba(15,23,42,0.06)]')
                            : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] hover:bg-[var(--rahi-surface)]',
                        )}
                      >
                        {cat.id === 'food' && <FoodCategoryIllustration />}
                        {cat.id === 'stay' && <StayCategoryIllustration />}
                        {cat.id === 'ride' && <VehicleCategoryIllustration />}

                        <div className="min-w-0 flex-1">
                          <p className="text-[17px] leading-[23px] font-semibold text-[var(--rahi-fg)]">
                            {cat.title}
                          </p>
                          <p className="mt-0.5 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
                            {isProvider ? cat.providerSubtitle : cat.userSubtitle}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          style={
                            isSelected
                              ? { backgroundColor: cat.accentHex, borderColor: cat.accentHex }
                              : undefined
                          }
                          className={cn(
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-150',
                            isSelected
                              ? 'text-white'
                              : 'border-[var(--rahi-border-strong)] bg-transparent',
                          )}
                        >
                          {isSelected && <Check size={13} strokeWidth={3} />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
