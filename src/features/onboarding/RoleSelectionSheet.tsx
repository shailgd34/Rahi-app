import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

interface RoleSelectionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Custom 80x80 duotone SVG icon: simple human profile silhouette in Raahi primary blue & lighter blue tints.
 */
function UserDuotoneIcon({ selected }: { selected: boolean }) {
  const fillLight = selected ? '#EFF6FF' : '#E2E8F0';
  const fillMid = selected ? '#93C5FD' : '#CBD5E1';

  return (
    <svg viewBox="0 0 80 80" fill="none" className="h-20 w-20 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="sheet-user-grad" x1="12" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>
      {/* Soft rounded backdrop glyph */}
      <rect x="8" y="10" width="64" height="60" rx="18" fill={fillLight} />
      {/* Shoulders / Bust */}
      <path
        d="M20 63C20 50.8497 28.9543 43 40 43C51.0457 43 60 50.8497 60 63V64C60 66.2091 58.2091 68 56 68H24C21.7909 68 20 66.2091 20 64V63Z"
        fill="url(#sheet-user-grad)"
      />
      {/* Head */}
      <circle cx="40" cy="28.5" r="11" fill={fillMid} />
      <circle cx="40" cy="28.5" r="7.5" fill="url(#sheet-user-grad)" />
    </svg>
  );
}

function StorefrontDuotoneIcon({ selected }: { selected: boolean }) {
  const fillLight = selected ? '#EFF6FF' : '#E2E8F0';
  const fillMid = selected ? '#93C5FD' : '#CBD5E1';

  return (
    <svg viewBox="0 0 80 80" fill="none" className="h-20 w-20 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="sheet-store-grad" x1="12" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>
      {/* Soft rounded backdrop glyph */}
      <rect x="8" y="10" width="64" height="60" rx="18" fill={fillLight} />
      {/* Shop Body */}
      <rect x="19" y="34" width="42" height="30" rx="4" fill={fillMid} />
      {/* Modern Window & Door */}
      <rect x="24" y="40" width="15" height="12" rx="2.5" fill="#FFFFFF" />
      <rect x="44" y="40" width="11" height="24" rx="2.5" fill="url(#sheet-store-grad)" />
      {/* Awning Roof */}
      <path
        d="M15 26C15 23.7909 16.7909 22 19 22H61C63.2091 22 65 23.7909 65 26L67 34C67 36.2091 65.2091 38 63 38H17C14.7909 38 13 36.2091 13 34L15 26Z"
        fill="url(#sheet-store-grad)"
      />
      {/* Subtle Awning Ribs */}
      <path d="M27 22V38M40 22V38M53 22V38" stroke={fillLight} strokeWidth="2" strokeOpacity="0.45" />
    </svg>
  );
}

const ROLE_OPTIONS: Array<{
  id: UserRole;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'customer',
    title: 'User',
    subtitle: 'Find & book services',
  },
  {
    id: 'provider',
    title: 'Service Provider',
    subtitle: 'Offer services & earn',
  },
];

export function RoleSelectionSheet({ open, onOpenChange }: RoleSelectionSheetProps) {
  const navigate = useNavigate();
  const { intendedRole, setIntendedRole } = useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const { portalContainer } = useMobileFrame();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [selectedRole, setSelectedRole] = useState<UserRole>(intendedRole ?? 'customer');

  const handleContinue = () => {
    setIntendedRole(selectedRole);
    onOpenChange(false);
    navigate('/categories');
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
                className="fixed inset-0 z-50 bg-[#0F172A]/45"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content
              asChild
              onOpenAutoFocus={(e) => {
                if (isFigmaExportActive()) e.preventDefault();
              }}
            >
              <motion.section
                aria-label="Choose your role"
                initial={disableMotion ? false : { y: '100%' }}
                animate={{ y: 0 }}
                exit={disableMotion ? undefined : { y: '100%' }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                }
                className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-xl rounded-t-[24px] bg-white px-4 pt-3 pb-6 focus:outline-none safe-bottom"
              >
                {/* Drag Handle */}
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1]" aria-hidden="true" />

                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                  <DialogPrimitive.Title
                    style={{ fontFamily: 'var(--rahi-font-heading)' }}
                    className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[#0F172A]"
                  >
                    Choose your role
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Close
                    aria-label="Close sheet"
                    className="inline-flex h-10 w-10 -mr-2 shrink-0 items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X size={20} strokeWidth={2} />
                  </DialogPrimitive.Close>
                </div>

                {/* Side-by-Side Equal-Width Role Cards */}
                <div
                  role="radiogroup"
                  aria-label="Choose your role"
                  className="mt-4 grid grid-cols-2 gap-3"
                >
                  {ROLE_OPTIONS.map((option) => {
                    const isSelected = selectedRole === option.id;
                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        whileTap={disableMotion ? undefined : { scale: 0.985 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => setSelectedRole(option.id)}
                        className={cn(
                          'relative flex flex-col items-start rounded-[18px] p-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]',
                          isSelected
                            ? 'bg-[#EFF6FF] text-[#0F172A]'
                            : 'bg-[#F4F5F7] text-[#0F172A] hover:bg-[#ECEDF0]',
                        )}
                      >
                        {/* Checkmark shown ONLY on the selected card */}
                        <AnimatePresence>
                          {isSelected && (
                            <motion.span
                              initial={disableMotion ? false : { scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={disableMotion ? undefined : { scale: 0.5, opacity: 0 }}
                              transition={{ duration: disableMotion ? 0 : 0.16, ease: 'easeOut' }}
                              aria-hidden="true"
                              style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                              className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full text-white"
                            >
                              <Check size={12} strokeWidth={3} />
                            </motion.span>
                          )}
                        </AnimatePresence>

                        <div className="mt-1">
                          {option.id === 'customer' ? (
                            <UserDuotoneIcon selected={isSelected} />
                          ) : (
                            <StorefrontDuotoneIcon selected={isSelected} />
                          )}
                        </div>

                        <p className="mt-3 text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                          {option.title}
                        </p>
                        <p className="mt-0.5 text-[13.5px] leading-[19px] font-normal text-[#475569]">
                          {option.subtitle}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Continue Action & Helper Text */}
                <div className="mt-5 space-y-2.5">
                  <motion.button
                    type="button"
                    whileTap={disableMotion ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.12 }}
                    onClick={handleContinue}
                    style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                    className="inline-flex h-[52px] w-full items-center justify-center rounded-[14px] px-5 text-[16px] font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] cursor-pointer"
                  >
                    Continue
                  </motion.button>
                  <p className="text-center text-[13.5px] leading-[18px] font-normal text-[#64748B]">
                    You can change your role later.
                  </p>
                </div>
              </motion.section>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
