import * as DialogPrimitive from '@radix-ui/react-dialog';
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
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl rounded-t-[var(--rahi-radius-sheet)] border-t border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-5 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none max-h-[82%] overflow-y-auto no-scrollbar safe-bottom"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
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
          <div className="mt-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Toaster() {
  const { toasts, dismissToast } = useUIStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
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
