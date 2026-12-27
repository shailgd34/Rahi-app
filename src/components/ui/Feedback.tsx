import { CheckCircle, Clock, ShieldCheck, WarningCircle, XCircle } from '@phosphor-icons/react';
import type { ListingStatus, VerificationStatus } from '@/types/domain';
import { Button } from './Button';
import { cn } from '@/utils/cn';

export function SkeletonLoader({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-border)]/70', className)}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--rahi-radius-card)] border border-dashed border-[var(--rahi-border-strong)] bg-[var(--rahi-surface)] px-6 py-10 text-center">
      {icon && <div className="mb-3 text-[var(--rahi-fg-muted)]">{icon}</div>}
      <h3 className="type-title text-[var(--rahi-fg)]">{title}</h3>
      <p className="mt-1.5 max-w-sm type-body text-[var(--rahi-fg-muted)]">{description}</p>
      {(actionLabel || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button variant="secondary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-error)]/30 bg-[var(--rahi-error-tint)] p-4"
    >
      <div className="flex items-start gap-2.5">
        <WarningCircle className="h-5 w-5 text-[var(--rahi-error-fg)] shrink-0 mt-0.5" weight="fill" />
        <div>
          <p className="type-body font-semibold text-[var(--rahi-error-fg)]">{title}</p>
          <p className="type-caption text-[var(--rahi-error-fg)]/90 mt-0.5">{description}</p>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, { label: string; classes: string; icon: React.ReactNode }> = {
    approved: {
      label: 'Verified Provider',
      classes: 'bg-[var(--rahi-success-tint)] text-[var(--rahi-success-fg)]',
      icon: <ShieldCheck className="h-3.5 w-3.5" weight="fill" />,
    },
    pending: {
      label: 'Verification Pending',
      classes: 'bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]',
      icon: <Clock className="h-3.5 w-3.5" weight="fill" />,
    },
    rejected: {
      label: 'Verification Rejected',
      classes: 'bg-[var(--rahi-error-tint)] text-[var(--rahi-error-fg)]',
      icon: <XCircle className="h-3.5 w-3.5" weight="fill" />,
    },
    info_required: {
      label: 'Info Requested',
      classes: 'bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]',
      icon: <WarningCircle className="h-3.5 w-3.5" weight="fill" />,
    },
    expired: {
      label: 'Verification Expired',
      classes: 'bg-[var(--rahi-warning-tint)] text-[var(--rahi-warning-fg)]',
      icon: <WarningCircle className="h-3.5 w-3.5" weight="fill" />,
    },
    unverified: {
      label: 'Not Verified',
      classes: 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]',
      icon: <Clock className="h-3.5 w-3.5" />,
    },
  };

  const info = map[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--rahi-radius-badge)] px-2.5 py-1 type-caption font-semibold',
        info.classes,
      )}
    >
      {info.icon}
      {info.label}
    </span>
  );
}

export function StatusIndicator({ status }: { status: ListingStatus }) {
  const styles: Record<ListingStatus, { label: string; classes: string }> = {
    active: { label: 'Active', classes: 'bg-[var(--rahi-success-tint)] text-[var(--rahi-success-fg)]' },
    draft: { label: 'Draft', classes: 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]' },
    pending_review: { label: 'Pending Review', classes: 'bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]' },
    paused: { label: 'Paused', classes: 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]' },
    rejected: { label: 'Rejected', classes: 'bg-[var(--rahi-error-tint)] text-[var(--rahi-error-fg)]' },
    expired: { label: 'Expired', classes: 'bg-[var(--rahi-warning-tint)] text-[var(--rahi-warning-fg)]' },
    sold_out: { label: 'Sold Out', classes: 'bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]' },
    completed: { label: 'Completed', classes: 'bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]' },
    unavailable: { label: 'Unavailable', classes: 'bg-[var(--rahi-error-tint)] text-[var(--rahi-error-fg)]' },
  };
  const s = styles[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-[var(--rahi-radius-badge)] px-2.5 py-0.5 type-caption font-semibold', s.classes)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {s.label}
    </span>
  );
}

export function ProgressStepper({
  steps,
  currentStep,
}: {
  steps: string[];
  currentStep: number;
}) {
  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="flex items-center justify-between gap-2">
        {steps.map((step, idx) => {
          const done = idx < currentStep;
          const active = idx === currentStep;
          return (
            <li key={step} className="flex flex-1 flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                    done
                      ? 'bg-[var(--rahi-success)] text-white'
                      : active
                        ? 'bg-[var(--rahi-action-primary)] text-white'
                        : 'bg-[var(--rahi-border)] text-[var(--rahi-fg-muted)]',
                  )}
                >
                  {done ? <CheckCircle className="h-4 w-4" weight="fill" /> : idx + 1}
                </span>
                <div
                  className={cn(
                    'h-1 flex-1 rounded-full',
                    done ? 'bg-[var(--rahi-success)]' : active ? 'bg-[var(--rahi-action-primary)]/40' : 'bg-[var(--rahi-border)]',
                  )}
                />
              </div>
              <span
                className={cn(
                  'type-caption truncate',
                  active ? 'font-semibold text-[var(--rahi-fg)]' : 'text-[var(--rahi-fg-muted)]',
                )}
              >
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
