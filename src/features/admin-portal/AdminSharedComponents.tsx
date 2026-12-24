import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleMinus,
  Clock,
  Copy,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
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
      ? 'h-[68px] w-[68px] text-[20px]'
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

export function AdminSummaryStrip({
  items,
  flat = false,
}: {
  items: SummaryStripItem[];
  flat?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        const inner = (
          <div
            className={cn(
              'relative overflow-hidden rounded-[8px] bg-white text-left transition-all duration-200 ease-out dark:bg-slate-900',
              flat
                ? 'p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.07)]'
                : 'p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)]',
              item.active && 'ring-1 ring-[#1E3A8A]/30 dark:ring-blue-400/40',
            )}
          >
            {!flat && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-95 dark:opacity-35"
                style={{
                  backgroundImage:
                    'radial-gradient(58% 54% at 100% 0%, rgba(30, 58, 138, 0.11) 0%, rgba(59, 130, 246, 0.04) 44%, transparent 72%)',
                }}
              />
            )}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="adm-kpi-label text-[#475467] dark:text-slate-300">
                {item.label}
              </span>
              <Icon
                size={18}
                strokeWidth={1.6}
                className={cn(
                  'shrink-0',
                  flat
                    ? 'text-[#64748B] dark:text-slate-400'
                    : item.iconColorClass ?? 'text-[#667085] dark:text-slate-400',
                )}
              />
            </div>
            <p className="adm-kpi-value relative z-10 mt-2 text-[#101828] dark:text-slate-100">
              {item.value}
            </p>
            {item.sublabel && (
              <p className="relative z-10 mt-1 text-[12px] font-normal leading-[16px] text-[#667085] dark:text-slate-400">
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
              className="block w-full rounded-[8px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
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
  showUnavailableMethods = false,
  extraActions,
  onAction,
}: {
  recipientName: string;
  rawPhone?: string;
  rawEmail?: string;
  whatsappSupported?: boolean;
  canRevealContact: boolean;
  canSupportMessage: boolean;
  showUnavailableMethods?: boolean;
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
          className="h-[36px] min-h-0 gap-1.5 rounded-[6px] px-3"
        >
          <MessageSquare size={15} strokeWidth={1.6} />
          <span>Contact</span>
          <ChevronDown size={14} />
        </Button>

        {open && (
          <div className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-[12px] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700">
            {canRevealContact && rawPhone ? (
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
            ) : showUnavailableMethods ? (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#94A3B8] opacity-60"
              >
                <Phone size={15} strokeWidth={1.6} />
                <span>Call unavailable</span>
              </button>
            ) : null}

            {canRevealContact && rawEmail ? (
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
            ) : showUnavailableMethods ? (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#94A3B8] opacity-60"
              >
                <Mail size={15} strokeWidth={1.6} />
                <span>Email unavailable</span>
              </button>
            ) : null}

            {canSupportMessage ? (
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
            ) : showUnavailableMethods ? (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#94A3B8] opacity-60"
              >
                <Send size={15} strokeWidth={1.6} />
                <span>Support message restricted</span>
              </button>
            ) : null}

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
          <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[8px] bg-white p-5 shadow-xl focus:outline-none dark:bg-slate-900">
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
  variant = 'underline',
}: {
  tabs: Array<{
    id: string;
    label: string;
    count?: number;
    icon?: LucideIcon;
    iconColorClass?: string;
    iconBgClass?: string;
  }>;
  activeTab: string;
  onChange: (id: string) => void;
  variant?: 'underline' | 'cards';
}) {
  const layoutGroupId = useId();
  const reduced = useReducedMotion();

  if (variant === 'cards') {
    return (
      <div
        role="tablist"
        className="flex items-center gap-1.5 overflow-x-auto rounded-[8px] bg-white p-1.5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] no-scrollbar dark:bg-slate-900"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative shrink-0 whitespace-nowrap rounded-[6px] px-3 py-2 text-[13.5px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]',
                isActive
                  ? 'font-semibold text-[#1E3A8A] dark:text-blue-300'
                  : 'font-medium text-[#475467] hover:bg-[#F8FAFC] hover:text-[#101828] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={reduced ? undefined : `admin-tab-card-${layoutGroupId}`}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-[6px] bg-[#EFF6FF] dark:bg-blue-950/60"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                {TabIcon && (
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]',
                      tab.iconBgClass ?? 'bg-[#F1F5F9] dark:bg-slate-800',
                    )}
                  >
                    <TabIcon
                      size={13}
                      strokeWidth={2}
                      className={tab.iconColorClass ?? 'text-[#1E3A8A] dark:text-blue-400'}
                    />
                  </span>
                )}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={cn(
                      'rounded-[5px] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                      isActive
                        ? 'bg-white text-[#1E3A8A] shadow-2xs dark:bg-slate-900 dark:text-blue-300'
                        : 'bg-[#F1F5F9] text-[#64748B] dark:bg-slate-800 dark:text-slate-400',
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] pb-px no-scrollbar dark:border-slate-800"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const TabIcon = tab.icon;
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
              {TabIcon && (
                <TabIcon
                  size={15}
                  strokeWidth={1.85}
                  className={tab.iconColorClass ?? (isActive ? 'text-[#1E3A8A] dark:text-blue-400' : 'text-[#64748B]')}
                />
              )}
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

const TAB_ICON_THEMES: Record<string, { iconColor: string; bgColor: string }> = {
  overview: {
    iconColor: 'text-[#1D4ED8] dark:text-blue-300',
    bgColor: 'bg-[#EFF6FF] dark:bg-blue-950/60',
  },
  services: {
    iconColor: 'text-[#D97706] dark:text-amber-300',
    bgColor: 'bg-[#FFFBEB] dark:bg-amber-950/60',
  },
  unlocks: {
    iconColor: 'text-[#7C3AED] dark:text-purple-300',
    bgColor: 'bg-[#F5F3FF] dark:bg-purple-950/60',
  },
  connections: {
    iconColor: 'text-[#0891B2] dark:text-cyan-300',
    bgColor: 'bg-[#ECFEFF] dark:bg-cyan-950/60',
  },
  verification: {
    iconColor: 'text-[#15803D] dark:text-emerald-300',
    bgColor: 'bg-[#ECFDF5] dark:bg-emerald-950/60',
  },
  wallet: {
    iconColor: 'text-[#15803D] dark:text-emerald-300',
    bgColor: 'bg-[#ECFDF5] dark:bg-emerald-950/60',
  },
  wallets: {
    iconColor: 'text-[#15803D] dark:text-emerald-300',
    bgColor: 'bg-[#ECFDF5] dark:bg-emerald-950/60',
  },
  payouts: {
    iconColor: 'text-[#4F46E5] dark:text-indigo-300',
    bgColor: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
  },
  reviews: {
    iconColor: 'text-[#F59E0B] dark:text-amber-300',
    bgColor: 'bg-[#FFFBEB] dark:bg-amber-950/60',
  },
  referrals: {
    iconColor: 'text-[#DB2777] dark:text-pink-300',
    bgColor: 'bg-[#FDF2F8] dark:bg-pink-950/60',
  },
  support: {
    iconColor: 'text-[#E11D48] dark:text-rose-300',
    bgColor: 'bg-[#FFF1F2] dark:bg-rose-950/60',
  },
  activity: {
    iconColor: 'text-[#0284C7] dark:text-sky-300',
    bgColor: 'bg-[#F0F9FF] dark:bg-sky-950/60',
  },
  history: {
    iconColor: 'text-[#4F46E5] dark:text-indigo-300',
    bgColor: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
  },
  scheduled: {
    iconColor: 'text-[#D97706] dark:text-amber-300',
    bgColor: 'bg-[#FFFBEB] dark:bg-amber-950/60',
  },
  templates: {
    iconColor: 'text-[#1D4ED8] dark:text-blue-300',
    bgColor: 'bg-[#EFF6FF] dark:bg-blue-950/60',
  },
  disputes: {
    iconColor: 'text-[#DC2626] dark:text-rose-300',
    bgColor: 'bg-[#FEF2F2] dark:bg-rose-950/60',
  },
  queue: {
    iconColor: 'text-[#D97706] dark:text-amber-300',
    bgColor: 'bg-[#FFFBEB] dark:bg-amber-950/60',
  },
  resolved: {
    iconColor: 'text-[#15803D] dark:text-emerald-300',
    bgColor: 'bg-[#ECFDF5] dark:bg-emerald-950/60',
  },
  moderation: {
    iconColor: 'text-[#7C3AED] dark:text-purple-300',
    bgColor: 'bg-[#F5F3FF] dark:bg-purple-950/60',
  },
};

export function AdminTabPanelContainer({
  tabs,
  activeTab,
  onChange,
  children,
  className,
}: {
  tabs: Array<{
    id: string;
    label: string;
    icon?: LucideIcon;
    iconColorClass?: string;
    iconBgClass?: string;
  }>;
  activeTab: string;
  onChange: (id: string) => void;
  children: ReactNode;
  className?: string;
}) {
  const layoutGroupId = useId();
  const reduced = useReducedMotion();

  return (
    <section
      className={cn(
        'overflow-hidden rounded-[8px] bg-white shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900',
        className,
      )}
    >
      {/* Unified Filled-Pill Header Tabs + Horizontal Divider */}
      <div
        role="tablist"
        className="flex items-center gap-1.5 overflow-x-auto border-b border-[#EAECF0] px-4 py-2.5 no-scrollbar dark:border-slate-800"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const TabIcon = tab.icon;
          const theme = TAB_ICON_THEMES[tab.id];
          const iconBg = tab.iconBgClass ?? theme?.bgColor ?? 'bg-[#F1F5F9] dark:bg-slate-800';
          const iconColor =
            tab.iconColorClass ?? theme?.iconColor ?? 'text-[#1D4ED8] dark:text-blue-300';

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative shrink-0 whitespace-nowrap rounded-[6px] px-3 py-2 text-[13.5px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]',
                isActive
                  ? 'font-semibold text-[#1E3A8A] dark:text-blue-300'
                  : 'font-medium text-[#475467] hover:bg-[#F8FAFC] hover:text-[#101828] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={reduced ? undefined : `admin-unified-tab-${layoutGroupId}`}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-[6px] bg-[#EFF6FF] dark:bg-blue-950/60"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                {TabIcon && (
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]',
                      iconBg,
                    )}
                  >
                    <TabIcon size={13} strokeWidth={2} className={iconColor} />
                  </span>
                )}
                <span>{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content directly beneath divider with 20px consistent padding */}
      <div className="adm-tab-body p-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -2 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

export { AdminTabPanelContainer as TabContainer };

export interface ActivityTimelineRecord {
  id: string;
  kind: string;
  title: string;
  detail: string;
  actor: string;
  at: string;
}

function getTimelineVisual(ev: ActivityTimelineRecord): {
  Icon: LucideIcon;
  toneClass: string;
} {
  const titleLower = ev.title.toLowerCase();
  const detailLower = ev.detail.toLowerCase();

  if (detailLower.includes('(failed)') || titleLower.includes('failed')) {
    return {
      Icon: CircleMinus,
      toneClass: 'bg-[#FEF2F2] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-400',
    };
  }
  if (titleLower.includes('block') || titleLower.includes('suspend')) {
    return {
      Icon: ShieldBan,
      toneClass: 'bg-[#FEF2F2] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-400',
    };
  }
  if (titleLower.includes('refund')) {
    return {
      Icon: RotateCcw,
      toneClass: 'bg-[#F1F5F9] text-[#475569] dark:bg-slate-800 dark:text-slate-300',
    };
  }
  if (ev.kind === 'unlock' && (titleLower.includes('pending') || detailLower.includes('pending'))) {
    return {
      Icon: Clock,
      toneClass: 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  if (ev.kind === 'unlock' || titleLower.includes('unlocked')) {
    return {
      Icon: KeyRound,
      toneClass: 'bg-[#ECFDF5] text-[#16A34A] dark:bg-emerald-950/50 dark:text-emerald-400',
    };
  }
  if (titleLower.includes('dispute')) {
    return {
      Icon: ShieldAlert,
      toneClass: 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  if (ev.kind === 'login' || titleLower.includes('signed in')) {
    return {
      Icon: LogIn,
      toneClass: 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300',
    };
  }
  if (
    ev.kind === 'verification' ||
    titleLower.includes('verif') ||
    titleLower.includes('approved')
  ) {
    if (titleLower.includes('pending') || detailLower.includes('pending')) {
      return {
        Icon: ShieldAlert,
        toneClass: 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-300',
      };
    }
    return {
      Icon: ShieldCheck,
      toneClass: 'bg-[#ECFDF5] text-[#16A34A] dark:bg-emerald-950/50 dark:text-emerald-400',
    };
  }
  if (
    titleLower.includes('update') ||
    titleLower.includes('profile') ||
    titleLower.includes('edit') ||
    titleLower.includes('note')
  ) {
    return {
      Icon: Pencil,
      toneClass: 'bg-[#F1F5F9] text-[#475467] dark:bg-slate-800 dark:text-slate-300',
    };
  }
  return {
    Icon: Activity,
    toneClass: 'bg-[#F1F5F9] text-[#475467] dark:bg-slate-800 dark:text-slate-300',
  };
}

function renderInlinePaymentOutcome(detail: string): {
  cleanDetail: string;
  outcome?: 'succeeded' | 'failed' | 'pending' | 'refunded';
} {
  if (/\(succeeded\)/i.test(detail)) {
    return { cleanDetail: detail.replace(/\s*\(succeeded\)/i, ''), outcome: 'succeeded' };
  }
  if (/\(failed\)/i.test(detail)) {
    return { cleanDetail: detail.replace(/\s*\(failed\)/i, ''), outcome: 'failed' };
  }
  if (/\(pending\)/i.test(detail)) {
    return { cleanDetail: detail.replace(/\s*\(pending\)/i, ''), outcome: 'pending' };
  }
  if (/\(refunded\)/i.test(detail)) {
    return { cleanDetail: detail.replace(/\s*\(refunded\)/i, ''), outcome: 'refunded' };
  }
  return { cleanDetail: detail };
}

function toSentenceCase(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function AdminAccountActivityTimeline({
  events,
  ownerName,
  title = 'Account activity',
}: {
  events: ActivityTimelineRecord[];
  ownerName?: string;
  title?: string;
}) {
  if (events.length === 0) {
    return (
      <div className="py-8 text-center text-[13.5px] text-[#64748B] dark:text-slate-400">
        No activity recorded yet.
      </div>
    );
  }

  // Group chronologically sorted events by calendar date
  const groups: Array<{ dateLabel: string; items: ActivityTimelineRecord[] }> = [];
  for (const ev of events) {
    const label = formatDateShort(ev.at);
    const existing = groups.find((g) => g.dateLabel === label);
    if (existing) {
      existing.items.push(ev);
    } else {
      groups.push({ dateLabel: label, items: [ev] });
    }
  }

  return (
    <div className="space-y-5">
      <h2 className="adm-section-title text-[#101828] dark:text-slate-100">{title}</h2>

      <div className="space-y-5">
        {groups.map((grp) => (
          <div key={grp.dateLabel} className="space-y-2.5">
            <p className="text-[12.5px] font-semibold text-[#475467] dark:text-slate-300">
              {grp.dateLabel}
            </p>

            <ol className="relative ml-4 space-y-3.5 border-l border-[#E2E8F0] pl-6 dark:border-slate-800">
              {grp.items.map((ev) => {
                const { Icon: EvIcon, toneClass } = getTimelineVisual(ev);
                const { cleanDetail, outcome } = renderInlinePaymentOutcome(ev.detail);
                const isOwnerActor =
                  !ev.actor ||
                  ev.actor.toLowerCase() === 'account member' ||
                  (ownerName && ev.actor.toLowerCase() === ownerName.toLowerCase());
                const timeOnly = new Date(ev.at).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <li key={ev.id} className="relative flex items-start justify-between gap-4">
                    <span
                      className={cn(
                        'absolute -left-[41px] top-0 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900',
                        toneClass,
                      )}
                    >
                      <EvIcon size={15} strokeWidth={1.8} />
                    </span>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-[14px] font-medium text-[#101828] dark:text-slate-100">
                        {toSentenceCase(ev.title)}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#64748B] dark:text-slate-400">
                        <span>{cleanDetail}</span>
                        {outcome && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-medium',
                              outcome === 'succeeded'
                                ? 'text-[#15803D] dark:text-emerald-400'
                                : outcome === 'failed'
                                  ? 'text-[#DC2626] dark:text-rose-400'
                                  : outcome === 'pending'
                                    ? 'text-[#D97706] dark:text-amber-300'
                                    : 'text-[#64748B] dark:text-slate-400',
                            )}
                          >
                            {outcome === 'succeeded' ? (
                              <CheckCircle2 size={12.5} strokeWidth={2} />
                            ) : outcome === 'failed' ? (
                              <CircleMinus size={12.5} strokeWidth={2} />
                            ) : (
                              <Clock size={12.5} strokeWidth={2} />
                            )}
                            <span>{toSentenceCase(outcome)}</span>
                          </span>
                        )}
                        {!isOwnerActor && (
                          <span className="text-[#475467] dark:text-slate-300">
                            · {ev.actor}
                          </span>
                        )}
                      </p>
                    </div>

                    <time
                      dateTime={ev.at}
                      title={formatDateTime(ev.at)}
                      className="shrink-0 pt-0.5 text-[12px] text-[#64748B] tabular-nums dark:text-slate-400"
                    >
                      {timeOnly}
                    </time>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminModerationDialog({
  open,
  onOpenChange,
  title,
  description,
  affectedEntity,
  summaryRows,
  impactNotice,
  confirmLabel,
  destructive = false,
  tone,
  icon: DialogIcon,
  requireReason = true,
  showReasonInput,
  reasonLabel,
  reasonPlaceholder,
  showDurationSelector = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  affectedEntity?: string;
  summaryRows?: Array<{ label: string; value: string }>;
  impactNotice?: string;
  confirmLabel: string;
  destructive?: boolean;
  tone?: 'destructive' | 'warning' | 'primary';
  icon?: LucideIcon;
  requireReason?: boolean;
  showReasonInput?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  showDurationSelector?: boolean;
  onConfirm: (payload: { reason: string; reviewDate?: string }) => void | Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [durationDays, setDurationDays] = useState<string>('14');
  const [customDate, setCustomDate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const resolvedTone = tone ?? (destructive ? 'destructive' : 'primary');
  const shouldShowReason = showReasonInput ?? requireReason;
  const SemanticIcon =
    DialogIcon ?? (resolvedTone === 'primary' ? ShieldCheck : AlertTriangle);

  const computeReviewDate = (): string | undefined => {
    if (!showDurationSelector) return undefined;
    if (durationDays === 'custom') return customDate || undefined;
    const days = Number(durationDays);
    if (!Number.isFinite(days) || days <= 0) return undefined;
    return new Date(Date.now() + days * 86400 * 1000).toISOString().slice(0, 10);
  };

  const handleConfirm = async () => {
    if (submitting) return;
    if (requireReason && reason.trim().length < 4) {
      setError('Please enter a reason (minimum 4 characters).');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm({ reason: reason.trim(), reviewDate: computeReviewDate() });
      setReason('');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete this action.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[8px] bg-white p-5 shadow-xl focus:outline-none dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <SemanticIcon
                size={24}
                strokeWidth={1.65}
                className={cn(
                  'mt-0.5 shrink-0',
                  resolvedTone === 'destructive'
                    ? 'text-[#DC2626] dark:text-rose-400'
                    : resolvedTone === 'warning'
                      ? 'text-[#B45309] dark:text-amber-300'
                      : 'text-[#1E3A8A] dark:text-blue-400',
                )}
              />
              <div>
                <DialogPrimitive.Title className="adm-section-title text-[#101828] dark:text-slate-100">
                  {title}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="adm-supporting mt-1 text-[#667085] dark:text-slate-400">
                  {description}
                </DialogPrimitive.Description>
                {affectedEntity && (
                  <p className="mt-1.5 text-[13px] font-medium text-[#101828] dark:text-slate-200">
                    Record: {affectedEntity}
                  </p>
                )}
              </div>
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

          {summaryRows && summaryRows.length > 0 && (
            <dl className="mt-4 divide-y divide-[#F1F5F9] rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1 text-[13px] dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/50">
              {summaryRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-[#64748B] dark:text-slate-400">{row.label}</dt>
                  <dd className="font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {impactNotice && (
            <div className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#FFFBEB] p-3 text-[12.5px] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={16} strokeWidth={1.65} className="mt-0.5 shrink-0 text-[#B45309]" />
              <span>{impactNotice}</span>
            </div>
          )}

          {showDurationSelector && (
            <div className="mt-4">
              <label className="mb-1.5 block text-[13px] font-medium text-[#101828] dark:text-slate-200">
                Suspension duration &amp; review date
              </label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[13.5px] text-[#101828] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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

          {shouldShowReason && (
            <div className="mt-4">
              <label className="mb-1.5 block text-[13px] font-medium text-[#101828] dark:text-slate-200">
                {reasonLabel ?? (requireReason ? 'Reason (required for audit log)' : 'Note (optional)')}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={reasonPlaceholder ?? 'Enter clear reason…'}
                className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13.5px] text-[#101828] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {error && (
            <p className="mt-2 text-[12.5px] font-medium text-[#DC2626] dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              autoFocus={resolvedTone !== 'primary'}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              variant={resolvedTone === 'destructive' ? 'destructive' : 'primary'}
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

export { AdminModerationDialog as SharedConfirmationDialog };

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
        'adm-section-card rounded-[8px] bg-white p-4 sm:p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900',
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
