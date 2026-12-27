import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';

import { cn } from '@/utils/cn';

interface WizardShellProps {
  title?: string;
  questionHeading: string;
  backTo?: string;
  onBack?: () => void;
  /** 1-indexed current step (1..4) */
  stepNumber: 1 | 2 | 3 | 4;
  totalSteps?: number;
  onSaveAndExit: () => void;
  savingDraft?: boolean;
  accentHex: string;
  error?: string | null;
  onNextStep: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  nextLoading?: boolean;
  cleanWhiteSurface?: boolean;
  floatingActionSlot?: ReactNode;
  children: ReactNode;
}

export function WizardShell({
  title = 'Add Service',
  questionHeading,
  backTo,
  onBack,
  stepNumber,
  totalSteps = 4,
  onSaveAndExit,
  savingDraft,
  accentHex,
  error,
  onNextStep,
  nextLabel = 'Continue',
  nextDisabled = false,
  nextLoading = false,
  cleanWhiteSurface = false,
  floatingActionSlot,
  children,
}: WizardShellProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  return (
    <div
      className={cn(
        'min-h-full',
        cleanWhiteSurface ? 'bg-white pb-40' : 'bg-[#F5F6F8] pb-28',
      )}
    >
      <AppHeader
        variant="internal"
        title={title}
        backTo={onBack ? undefined : backTo}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onSaveAndExit}
            disabled={savingDraft}
            className="inline-flex min-h-[36px] items-center rounded-[8px] px-2.5 text-[14px] font-semibold text-[#1E3A8A] hover:bg-[#F5F6F8] cursor-pointer disabled:opacity-60"
          >
            Save & Exit
          </button>
        }
      />

      {/* Segmented 4-Step Progress Bar & Question Heading */}
      <div className="bg-white px-4 pb-4 pt-3 shadow-[0_1px_0_#E5E7EB]">
        <div className="mx-auto max-w-2xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#475569]">
              Step {stepNumber} of {totalSteps}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={stepNumber}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-label={`Step ${stepNumber} of ${totalSteps}`}
            className="grid grid-cols-4 gap-1.5"
          >
            {Array.from({ length: totalSteps }, (_, idx) => {
              const filled = idx < stepNumber;
              return (
                <div
                  key={idx}
                  className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleX: filled ? 1 : 0 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                    }
                    style={{
                      backgroundColor: accentHex,
                      backgroundImage:
                        accentHex === '#4C1D95' || accentHex === '#7C3AED'
                          ? 'var(--raahi-ride-gradient)'
                          : accentHex === '#BE185D' || accentHex === '#E11D48'
                            ? 'var(--raahi-stay-gradient)'
                            : 'var(--raahi-primary-gradient)',
                      transformOrigin: 'left',
                    }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              );
            })}
          </div>

          <h2 className="pt-0.5 text-[22px] leading-[28px] font-bold text-[#111827]">
            {questionHeading}
          </h2>
        </div>
      </div>

      {/* Scrollable Step Content */}
      <motion.div
        key={stepNumber}
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-2xl px-4 pt-5 space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="rounded-[12px] bg-[#FEE2E2] px-3.5 py-3 text-[14px] font-medium text-[#991B1B]"
          >
            {error}
          </div>
        )}
        {children}
      </motion.div>

      {floatingActionSlot}

      {/* Fixed Sticky Bottom Continue CTA (52px height + safe area) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white px-4 py-3 safe-bottom">
        <div className="mx-auto max-w-2xl">
          <Button
            type="button"
            fullWidth
            size="lg"
            disabled={nextDisabled}
            loading={nextLoading}
            onClick={onNextStep}
            className="min-h-[52px]"
            style={{
              backgroundColor: accentHex,
              backgroundImage:
                accentHex === '#1E3A8A'
                  ? 'var(--raahi-primary-gradient)'
                  : accentHex === '#4C1D95' || accentHex === '#7C3AED'
                    ? 'var(--raahi-ride-gradient)'
                    : accentHex === '#BE185D' || accentHex === '#E11D48'
                      ? 'var(--raahi-stay-gradient)'
                      : 'var(--raahi-primary-gradient)',
              color: '#FFFFFF',
            }}
          >
            {nextLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
