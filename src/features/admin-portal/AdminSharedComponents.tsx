import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Phone,
  Send,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ServiceCategory } from '@/types/domain';
import { cn } from '@/utils/cn';
import { adminPortalService } from './adminPortalService';
import { useAdminAuthStore } from './useAdminAuthStore';

export function useAdminRole() {
  const session = useAdminAuthStore((s) => s.session);
  return session ? adminPortalService.getRoleDefinition(session.roleId) : undefined;
}

export function formatInr(minor: number): string {
  return `₹${Math.round(minor / 100).toLocaleString('en-IN')}`;
}

export function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminAvatar({
  src,
  name,
  size = 'sm',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sizeCls =
    size === 'lg'
      ? 'h-[76px] w-[76px] text-[22px]'
      : size === 'md'
        ? 'h-10 w-10 text-[13px]'
        : 'h-9 w-9 text-[12px]';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={cn(
          'shrink-0 rounded-full bg-slate-100 object-cover dark:bg-slate-800',
          sizeCls,
        )}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] font-medium text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-200',
        sizeCls,
      )}
    >
      {initials || 'RH'}
    </span>
  );
}

export function AdminBreadcrumb({
  backTo,
  backLabel = 'Back',
  items,
}: {
  backTo: string;
  backLabel?: string;
  items: Array<{ label: string; to?: string }>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#64748B] dark:text-slate-400">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 font-medium text-[#0F172A] transition-colors hover:bg-white hover:shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <ArrowLeft size={15} strokeWidth={1.75} />
        <span>{backLabel}</span>
      </Link>
      <span className="text-slate-300 dark:text-slate-700">|</span>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
        {items.map((item, idx) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight size={13} className="opacity-60" />}
            {item.to ? (
              <Link
                to={item.to}
                className="transition-colors hover:text-[#1E3A8A] dark:hover:text-blue-300"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-[#0F172A] dark:text-slate-100">
                {item.label}
              </span>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}

export interface SummaryStripItem {
  id: string;
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  iconColorClass?: string;
  active?: boolean;
  onClick?: () => void;
}

export function AdminSummaryStrip({ items }: { items: SummaryStripItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        const inner = (
          <div
            className={cn(
              'relative overflow-hidden rounded-[12px] bg-white p-5 text-left transition-all duration-200 ease-out dark:bg-slate-900',
              'shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)]',
              item.active && 'ring-1 ring-[#1E3A8A]/30 dark:ring-blue-400/40',
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="adm-kpi-label text-[#475467] dark:text-slate-300">
                {item.label}
              </span>
              <Icon
                size={20}
                strokeWidth={1.6}
                className={cn('shrink-0', item.iconColorClass ?? 'text-[#667085] dark:text-slate-400')}
              />
            </div>
            <p className="adm-kpi-value mt-2.5 text-[#101828] dark:text-slate-100">
              {item.value}
            </p>
            {item.sublabel && (
              <p className="mt-1 text-[12px] font-normal leading-[16px] text-[#667085] dark:text-slate-400">
                {item.sublabel}
              </p>
            )}
          </div>
        );

        if (item.onClick) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="block w-full rounded-[12px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {inner}
            </button>
          );
        }
        return <div key={item.id}>{inner}</div>;
      })}
    </div>
  );
}

const CATEGORY_VISUALS: Record<
  ServiceCategory,
  { label: string; Icon: LucideIcon; colorClass: string }
> = {
  food: { label: 'Food', Icon: Utensils, colorClass: 'text-[#1E3A8A] dark:text-blue-400' },
  ride: { label: 'Ride', Icon: Car, colorClass: 'text-[#7C3AED] dark:text-violet-400' },
  stay: { label: 'Stay', Icon: BedDouble, colorClass: 'text-[#DB2777] dark:text-pink-400' },
};

export function AdminCategoryIndicator({ category }: { category: ServiceCategory }) {
  const cfg = CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS.food;
  const Icon = cfg.Icon;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-normal text-[#0F172A] dark:text-slate-200">
      <Icon size={15} strokeWidth={1.6} className={cfg.colorClass} />
      <span>{cfg.label}</span>
    </span>
  );
}

export interface ThreeDotMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
}

export function AdminThreeDotMenu({
  items,
  label = 'Actions',
}: {
  items: ThreeDotMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <MoreVertical size={17} strokeWidth={1.75} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 top-full z-40 mt-1.5 min-w-[205px] rounded-[12px] bg-white p-1.5 text-left shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700"
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id}>
                  {item.dividerBefore && (
                    <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                  )}
                  <button
                    type="button"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpen(false);
                      item.onSelect();
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-normal transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                      item.destructive
                        ? 'text-[#DC2626] hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30'
                        : 'text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800',
                    )}
                  >
                    {Icon && <Icon size={15} strokeWidth={1.6} className="shrink-0 opacity-80" />}
                    <span>{item.label}</span>
                  </button>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AdminContactMenu({
  recipientName,
  rawPhone,
  rawEmail,
  whatsappSupported = false,
  canRevealContact,
  canSupportMessage,
  extraActions,
  onAction,
}: {
  recipientName: string;
  rawPhone?: string;
  rawEmail?: string;
  whatsappSupported?: boolean;
  canRevealContact: boolean;
  canSupportMessage: boolean;
  extraActions?: Array<{
    id: string;
    label: string;
    icon: LucideIcon;
    onTrigger: (message: string) => void;
  }>;
  onAction: (
    channel: 'call' | 'email' | 'support' | 'whatsapp' | 'copy_phone' | 'copy_email',
    messageText?: string,
  ) => void;
}) {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);
  const [composeMode, setComposeMode] = useState<{
    mode: 'support' | string;
    title: string;
    placeholder: string;
    onSubmit: (msg: string) => void;
  } | null>(null);
  const [messageText, setMessageText] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const copyValue = async (value: string, field: 'phone' | 'email') => {
    try {
      await navigator.clipboard?.writeText(value);
    } catch {
      // Clipboard blocked in sandboxed browser
    }
    onAction(field === 'phone' ? 'copy_phone' : 'copy_email');
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <>
      <div ref={rootRef} className="relative inline-block">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpen((v) => !v)}
          className="gap-1.5"
        >
          <MessageSquare size={15} strokeWidth={1.6} />
          <span>Contact</span>
          <ChevronDown size={14} />
        </Button>

        {open && (
          <div className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-[12px] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700">
            {canRevealContact && rawPhone && (
              <a
                href={`tel:+91${rawPhone}`}
                onClick={() => {
                  onAction('call');
                  setOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Phone size={15} strokeWidth={1.6} className="text-[#1E3A8A] dark:text-blue-400" />
                <span>Call (+91 {rawPhone})</span>
              </a>
            )}

            {canRevealContact && rawEmail && (
              <a
                href={`mailto:${rawEmail}`}
                onClick={() => {
                  onAction('email');
                  setOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Mail size={15} strokeWidth={1.6} className="text-[#1E3A8A] dark:text-blue-400" />
                <span>Send email</span>
              </a>
            )}

            {canSupportMessage && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setComposeMode({
                    mode: 'support',
                    title: `Send support message to ${recipientName}`,
                    placeholder: 'Write an official Rahi support update…',
                    onSubmit: (msg) => onAction('support', msg),
                  });
                }}
                className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Send size={15} strokeWidth={1.6} className="text-[#1E3A8A] dark:text-blue-400" />
                <span>Send support message</span>
              </button>
            )}

            {canRevealContact && whatsappSupported && rawPhone && (
              <a
                href={`https://wa.me/91${rawPhone}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  onAction('whatsapp');
                  setOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <MessageCircle size={15} strokeWidth={1.6} className="text-[#15803D]" />
                <span>WhatsApp (authorised)</span>
              </a>
            )}

            {extraActions?.map((extra) => {
              const Icon = extra.icon;
              return (
                <button
                  key={extra.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setComposeMode({
                      mode: extra.id,
                      title: `${extra.label} — ${recipientName}`,
                      placeholder: `Details for ${extra.label.toLowerCase()}…`,
                      onSubmit: extra.onTrigger,
                    });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Icon size={15} strokeWidth={1.6} className="text-[#64748B]" />
                  <span>{extra.label}</span>
                </button>
              );
            })}

            <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

            {canRevealContact ? (
              <>
                {rawPhone && (
                  <button
                    type="button"
                    onClick={() => copyValue(rawPhone, 'phone')}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Copy size={14} strokeWidth={1.6} className="text-[#64748B]" />
                      Copy mobile
                    </span>
                    {copiedField === 'phone' && (
                      <Check size={14} className="text-[#15803D]" />
                    )}
                  </button>
                )}
                {rawEmail && (
                  <button
                    type="button"
                    onClick={() => copyValue(rawEmail, 'email')}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Copy size={14} strokeWidth={1.6} className="text-[#64748B]" />
                      Copy email
                    </span>
                    {copiedField === 'email' && (
                      <Check size={14} className="text-[#15803D]" />
                    )}
                  </button>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2 px-2.5 py-2 text-[12px] text-[#64748B] dark:text-slate-400">
                <Lock size={13} className="shrink-0" />
                <span>Private contact copy restricted by role</span>
              </div>
            )}
          </div>
        )}
      </div>

      <DialogPrimitive.Root
        open={Boolean(composeMode)}
        onOpenChange={(v) => !v && setComposeMode(null)}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/50 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[81] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[12px] bg-white p-5 shadow-xl focus:outline-none dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <DialogPrimitive.Title className="text-[16px] font-medium text-[#0F172A] dark:text-slate-100">
                {composeMode?.title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close"
                  className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                >
                  <X size={17} />
                </button>
              </DialogPrimitive.Close>
            </div>
            <textarea
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={composeMode?.placeholder}
              className="mt-3 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-3 text-[13.5px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="tertiary" size="sm" onClick={() => setComposeMode(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={messageText.trim().length < 4}
                onClick={() => {
                  if (!composeMode) return;
                  composeMode.onSubmit(messageText.trim());
                  setMessageText('');
                  setComposeMode(null);
                }}
              >
                Send & Record
              </Button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

export function AdminAnimatedTabs({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  activeTab: string;
  onChange: (id: string) => void;
}) {
  const layoutGroupId = useId();
  const reduced = useReducedMotion();

  return (
    <div
      role="tablist"
      className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] pb-px no-scrollbar dark:border-slate-800"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative shrink-0 whitespace-nowrap px-3.5 py-2.5 text-[14px] transition-colors cursor-pointer',
              isActive
                ? 'font-medium text-[#1E3A8A] dark:text-blue-400'
                : 'font-normal text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100',
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] tabular-nums',
                    isActive
                      ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300'
                      : 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-400',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
            {isActive && (
              <motion.span
                layoutId={reduced ? undefined : `admin-tab-bar-${layoutGroupId}`}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[#1E3A8A] dark:bg-blue-400"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AdminModerationDialog({
  open,
  onOpenChange,
  title,
  description,
  impactNotice,
  confirmLabel,
  destructive = false,
  requireReason = true,
  showDurationSelector = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  impactNotice?: string;
  confirmLabel: string;
  destructive?: boolean;
  requireReason?: boolean;
  showDurationSelector?: boolean;
  onConfirm: (payload: { reason: string; reviewDate?: string }) => void | Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [durationDays, setDurationDays] = useState<string>('14');
  const [customDate, setCustomDate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const computeReviewDate = (): string | undefined => {
    if (!showDurationSelector) return undefined;
    if (durationDays === 'custom') return customDate || undefined;
    const days = Number(durationDays);
    if (!Number.isFinite(days) || days <= 0) return undefined;
    return new Date(Date.now() + days * 86400 * 1000).toISOString().slice(0, 10);
  };

  const handleConfirm = async () => {
    if (requireReason && reason.trim().length < 4) {
      setError('Please enter an audit reason (minimum 4 characters).');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm({ reason: reason.trim(), reviewDate: computeReviewDate() });
      setReason('');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply action.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[12px] bg-white p-6 shadow-xl focus:outline-none dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogPrimitive.Title className="adm-section-title text-[#101828] dark:text-slate-100">
                {title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="adm-supporting mt-1 text-[#667085] dark:text-slate-400">
                {description}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </div>

          {impactNotice && (
            <div className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#F8FAFC] p-3 text-[12.5px] text-[#475569] dark:bg-slate-800/80 dark:text-slate-300">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#D97706]" />
              <span>{impactNotice}</span>
            </div>
          )}

          {showDurationSelector && (
            <div className="mt-4">
              <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                Suspension duration & review date
              </label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[13.5px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
                <option value="custom">Custom review date</option>
              </select>
              {durationDays === 'custom' && (
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="mt-2 h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                />
              )}
            </div>
          )}

          <div className="mt-4">
            <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
              {requireReason ? 'Reason (required for audit log)' : 'Review note (optional)'}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter clear moderation rationale…"
              className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-3 text-[13.5px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {error && (
            <p className="mt-2 text-[12.5px] font-medium text-[#DC2626] dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <Button variant="tertiary" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant={destructive ? 'destructive' : 'primary'}
              size="sm"
              loading={submitting}
              onClick={handleConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function AdminSectionCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-[12px] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900',
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="adm-supporting mt-0.5 text-[#667085] dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
