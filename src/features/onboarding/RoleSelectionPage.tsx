import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from '@phosphor-icons/react';
import { Check, HelpCircle, Store, User as UserIcon, X } from 'lucide-react';
import type { UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { CategorySelectionModal } from './CategorySelectionModal';
import { cn } from '@/utils/cn';

const ROLE_CARDS: Array<{
  id: UserRole;
  title: string;
}> = [
  {
    id: 'customer',
    title: 'User',
  },
  {
    id: 'provider',
    title: 'Service Provider',
  },
];

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const { intendedRole, setIntendedRole } = useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const { portalContainer } = useMobileFrame();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [selectedRole, setSelectedRole] = useState<UserRole>(intendedRole ?? 'customer');
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const handleContinue = () => {
    setIntendedRole(selectedRole);
    setCategoryModalOpen(true);
  };

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-[var(--rahi-canvas)] px-4 pt-3 pb-4"
    >
      <motion.div
        initial={disableMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={disableMotion ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Top Bar: Back Button Left + Contextual Help Button Right */}
        <header className="flex h-11 items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/language')}
            aria-label="Back to language selection"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" weight="bold" />
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help choosing a role"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <HelpCircle className="h-5.5 w-5.5" strokeWidth={2} />
          </button>
        </header>

        {/* Heading & Description */}
        <section className="mt-5">
          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-[var(--rahi-fg)]"
          >
            Choose your role
          </h1>
          <p className="mt-2 text-[16px] leading-[24px] text-[var(--rahi-fg-muted)]">
            Select how you want to use Raahi.
          </p>
        </section>

        {/* Two Side-by-Side Square Role Cards with Outline Icons */}
        <section
          role="radiogroup"
          aria-label="Choose your role"
          className="mt-6 grid grid-cols-2 gap-3"
        >
          {ROLE_CARDS.map((card) => {
            const isSelected = selectedRole === card.id;
            const Icon = card.id === 'customer' ? UserIcon : Store;
            return (
              <motion.button
                key={card.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                whileTap={disableMotion ? undefined : { scale: 0.985 }}
                transition={{ duration: 0.14 }}
                onClick={() => setSelectedRole(card.id)}
                className={cn(
                  'relative flex aspect-square w-full flex-col items-center justify-center gap-3.5 rounded-[18px] border p-4 text-center transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)]',
                  isSelected
                    ? 'border-[1.5px] border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)] shadow-[0_6px_18px_rgba(30,58,138,0.08)]'
                    : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[var(--rahi-border-strong)]',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute right-3 top-3 flex h-5.5 w-5.5 items-center justify-center rounded-full border transition-all duration-150',
                    isSelected
                      ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-action-primary)] text-white'
                      : 'border-[var(--rahi-border-strong)] bg-transparent',
                  )}
                >
                  {isSelected && <Check size={12} strokeWidth={3} />}
                </span>

                <Icon
                  size={44}
                  strokeWidth={1.75}
                  className={cn(
                    'mt-1 shrink-0 transition-colors duration-150',
                    isSelected
                      ? 'text-[var(--rahi-action-primary)]'
                      : 'text-[var(--rahi-fg)]',
                  )}
                />

                <p className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  {card.title}
                </p>
              </motion.button>
            );
          })}
        </section>
      </motion.div>

      {/* Fixed Bottom Continue Button + Helper Text */}
      <footer className="sticky bottom-0 z-20 mt-6 space-y-2.5 bg-[var(--rahi-canvas)]/95 pt-3 pb-2 backdrop-blur-xs safe-bottom">
        <motion.button
          type="button"
          whileTap={disableMotion ? undefined : { scale: 0.985 }}
          transition={{ duration: 0.12 }}
          onClick={handleContinue}
          className="inline-flex h-[54px] w-full items-center justify-center rounded-[14px] bg-[var(--rahi-action-primary)] px-6 text-[17px] font-semibold text-white shadow-[0_6px_16px_rgba(30,58,138,0.18)] transition-colors hover:bg-[var(--rahi-action-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)] cursor-pointer"
        >
          Continue
        </motion.button>

        <p className="text-center text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
          You can change your role later.
        </p>
      </footer>

      {/* Centred Multi-Select Category Popup */}
      <CategorySelectionModal
        open={categoryModalOpen}
        onOpenChange={setCategoryModalOpen}
        role={selectedRole}
      />

      {/* Minimal Swipeable Help Bottom Sheet */}
      <DialogPrimitive.Root open={helpOpen} modal={!isFigmaExportActive()} onOpenChange={setHelpOpen}>
        <AnimatePresence>
          {helpOpen && (
            <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
              <DialogPrimitive.Overlay asChild>
                <motion.div
                  initial={disableMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={disableMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: disableMotion ? 0 : 0.22 }}
                  className="fixed inset-0 z-50 bg-slate-950/45"
                />
              </DialogPrimitive.Overlay>

              <DialogPrimitive.Content
                asChild
                onOpenAutoFocus={(e) => {
                  if (isFigmaExportActive()) e.preventDefault();
                }}
              >
                <motion.section
                  aria-label="Need help?"
                  initial={disableMotion ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  exit={disableMotion ? undefined : { y: '100%' }}
                  transition={
                    disableMotion
                      ? { duration: 0 }
                      : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                  }
                  drag={disableMotion ? false : 'y'}
                  dragDirectionLock
                  dragConstraints={{ top: 0, bottom: 260 }}
                  dragElastic={0.08}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 70 || info.velocity.y > 300) {
                      setHelpOpen(false);
                    }
                  }}
                  className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-xl rounded-t-[24px] bg-[var(--rahi-surface-elevated)] px-4 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none safe-bottom"
                >
                  {/* Swipe-down Handle */}
                  <div
                    className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]"
                    aria-hidden="true"
                  />

                  {/* Compact Sheet Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <DialogPrimitive.Title
                        style={{ fontFamily: 'var(--rahi-font-heading)' }}
                        className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]"
                      >
                        Need help?
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="mt-1 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
                        Choose the role that suits your needs.
                      </DialogPrimitive.Description>
                    </div>

                    <DialogPrimitive.Close
                      aria-label="Close help"
                      className="inline-flex h-10 w-10 -mr-2 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] transition-colors hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
                    >
                      <X size={20} strokeWidth={2} />
                    </DialogPrimitive.Close>
                  </div>

                  {/* Clean Horizontal Guidance Rows Separated by Subtle Divider */}
                  <div className="mt-4 divide-y divide-[var(--rahi-border)]">
                    <div className="flex items-start gap-3.5 py-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A] dark:bg-[#1E3A8A]/30 dark:text-[#93C5FD]">
                        <UserIcon size={20} strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
                          User
                        </p>
                        <p className="mt-0.5 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
                          Find nearby food, rides and places to stay.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5 py-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309] dark:bg-[#B45309]/25 dark:text-[#FCD34D]">
                        <Store size={20} strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
                          Service Provider
                        </p>
                        <p className="mt-0.5 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
                          Offer food, rides or stays and earn money.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Helper Note & Acknowledge CTA */}
                  <div className="mt-3 space-y-3">
                    <p className="text-center text-[13.5px] leading-[19px] text-[var(--rahi-fg-muted)]">
                      You can switch roles anytime.
                    </p>

                    <motion.button
                      type="button"
                      whileTap={disableMotion ? undefined : { scale: 0.985 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => setHelpOpen(false)}
                      className="inline-flex h-[52px] w-full items-center justify-center rounded-[14px] bg-[var(--rahi-action-primary)] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[var(--rahi-action-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)] cursor-pointer"
                    >
                      Okay, understood
                    </motion.button>
                  </div>
                </motion.section>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </main>
  );
}
