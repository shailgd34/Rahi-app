import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle, Info, Warning, WifiSlash, X, XCircle } from '@phosphor-icons/react';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { portalContainer } = useMobileFrame();

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={portalContainer ?? undefined}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--rahi-radius-sheet)] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] p-5 shadow-[var(--rahi-shadow-md)] focus:outline-none max-h-[88dvh] overflow-y-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogPrimitive.Title className="type-title text-[var(--rahi-fg)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 type-body text-[var(--rahi-fg-muted)]">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close dialog"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="mt-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  hideHeader = false,
  fullHeightOnMobile = false,
  desktopModalWidth = false,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  hideHeader?: boolean;
  fullHeightOnMobile?: boolean;
  desktopModalWidth?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { portalContainer, isPhoneFrame } = useMobileFrame();
  const reduced = useReducedMotion();

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
                className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px]"
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              onOpenAutoFocus={(e) => {
                if (isFigmaExportActive()) e.preventDefault();
              }}
            >
              <motion.div
                initial={reduced ? false : { y: '100%' }}
                animate={reduced ? { y: 0 } : { y: 0 }}
                exit={reduced ? undefined : { y: '100%' }}
                transition={
                  reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                }
                className={cn(
                  'fixed inset-x-0 bottom-0 z-50 mx-auto rounded-t-[var(--rahi-radius-sheet)] border-t border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-5 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none safe-bottom',
                  !isPhoneFrame && desktopModalWidth
                    ? 'max-w-xl sm:max-w-2xl sm:bottom-6 sm:rounded-[20px] sm:border'
                    : 'max-w-xl',
                  fullHeightOnMobile
                    ? isPhoneFrame
                      ? 'flex h-[90%] max-h-[90%] flex-col overflow-hidden p-0'
                      : 'flex h-[92dvh] flex-col overflow-hidden p-0 sm:h-auto sm:max-h-[88dvh]'
                    : 'max-h-[82%] overflow-y-auto no-scrollbar',
                )}
              >
                <div className={cn(fullHeightOnMobile && 'shrink-0 px-4 pt-2.5')}>
                  <div
                    className={cn(
                      'mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]',
                      !isPhoneFrame && 'sm:hidden',
                    )}
                    aria-hidden="true"
                  />
                </div>
                {hideHeader ? (
                  <>
                    <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                    {description && (
                      <DialogPrimitive.Description className="sr-only">
                        {description}
                      </DialogPrimitive.Description>
                    )}
                    <div className="flex justify-end -mt-1 -mb-1">
                      <DialogPrimitive.Close
                        aria-label="Close sheet"
                        className="inline-flex h-9 w-9 -mr-1 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] cursor-pointer"
                      >
                        <X className="h-4.5 w-4.5" />
                      </DialogPrimitive.Close>
                    </div>
                  </>
                ) : (
                  <div
                    className={cn(
                      'flex shrink-0 items-start justify-between gap-3',
                      fullHeightOnMobile && 'border-b border-[var(--rahi-border)] px-4 pb-3',
                    )}
                  >
                    <div>
                      <DialogPrimitive.Title className="type-title text-[var(--rahi-fg)]">
                        {title}
                      </DialogPrimitive.Title>
                      {description && (
                        <DialogPrimitive.Description className="mt-0.5 type-caption text-[var(--rahi-fg-muted)]">
                          {description}
                        </DialogPrimitive.Description>
                      )}
                    </div>
                    <DialogPrimitive.Close
                      aria-label="Close sheet"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[var(--rahi-surface)] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </DialogPrimitive.Close>
                  </div>
                )}
                <div
                  className={cn(
                    hideHeader ? 'mt-1' : 'mt-4',
                    fullHeightOnMobile &&
                      'no-scrollbar mt-0 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4',
                  )}
                >
                  {children}
                </div>
                {footer && (
                  <div className="shrink-0 border-t border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
                    {footer}
                  </div>
                )}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export function Toaster() {
  const { toasts, dismissToast } = useUIStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 left-4 sm:top-auto sm:bottom-6 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle
            : toast.variant === 'warning'
              ? Warning
              : toast.variant === 'error'
                ? XCircle
                : Info;
        const color =
          toast.variant === 'success'
            ? 'text-[var(--rahi-success-fg)]'
            : toast.variant === 'warning'
              ? 'text-[var(--rahi-warning-fg)]'
              : toast.variant === 'error'
                ? 'text-[var(--rahi-error-fg)]'
                : 'text-[var(--rahi-action-primary)]';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] p-3.5 shadow-[var(--rahi-shadow-md)]"
          >
            <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', color)} weight="fill" />
            <div className="flex-1 min-w-0">
              <p className="type-body font-semibold text-[var(--rahi-fg)]">{toast.title}</p>
              {toast.description && (
                <p className="type-caption text-[var(--rahi-fg-muted)] mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function OfflineBanner() {
  const isOffline = useUIStore((s) => s.isOfflineSimulated);
  const setOffline = useUIStore((s) => s.setOfflineSimulated);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 bg-[var(--rahi-warning-tint)] px-4 py-2 text-[var(--rahi-warning-fg)] border-b border-[var(--rahi-warning)]/30"
    >
      <div className="flex items-center gap-2">
        <WifiSlash className="h-4 w-4 shrink-0" />
        <span className="type-caption font-semibold">
          Offline mode active (simulated) — showing saved local data.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setOffline(false)}
        className="type-caption font-bold underline cursor-pointer shrink-0"
      >
        Reconnect
      </button>
    </div>
  );
}
