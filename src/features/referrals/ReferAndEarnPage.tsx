import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  HelpCircle,
  History,
  Link2,
  Send,
  Share2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { AccountPageHeader } from '@/features/account/AccountPageHeader';
import { ReferHeroIllustration } from './ReferHeroIllustration';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

const REFERRAL_TERMS = [
  'Earn ₹100 when a referred friend joins Raahi for the first time using your code or invite link.',
  'Reward is credited automatically to your Rahi Wallet after their first eligible paid booking or contact unlock.',
  'Self-referrals using your own mobile number or account and duplicate referrals are not permitted.',
  'Wallet rewards can be spent on contact unlocks and service listing fees across Raahi.',
];

const CONFETTI_PIECES = [
  { x: -72, y: -64, rot: -45, color: '#FBBF24' },
  { x: -42, y: -88, rot: 25, color: '#60A5FA' },
  { x: -12, y: -96, rot: -20, color: '#FDE047' },
  { x: 18, y: -92, rot: 40, color: '#3B82F6' },
  { x: 52, y: -80, rot: -35, color: '#FBBF24' },
  { x: 76, y: -56, rot: 55, color: '#34D399' },
  { x: -64, y: -32, rot: 70, color: '#F59E0B' },
  { x: 64, y: -28, rot: -65, color: '#93C5FD' },
];

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn('h-[19px] w-[19px] shrink-0', className)} aria-hidden="true">
      <path
        fill="#25D366"
        d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.658 1.438 5.168L2.04 22l4.97-1.363A9.953 9.953 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2Z"
      />
      <path
        fill="#FFFFFF"
        d="M17.46 14.38c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.95 1.17-.18.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.76-1.66-2.06-.18-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.64-.93-2.24-.24-.59-.49-.51-.68-.52h-.58c-.2 0-.52.08-.8.37-.27.3-1.05 1.03-1.05 2.51 0 1.48 1.08 2.91 1.23 3.11.15.2 2.12 3.24 5.14 4.54.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z"
      />
    </svg>
  );
}

/**
 * Counts up cleanly once on initial page load without restarting on re-renders.
 */
function OnceCountUpNumber({
  target,
  prefix = '',
  disableMotion,
}: {
  target: number;
  prefix?: string;
  disableMotion: boolean;
}) {
  const hasPlayedRef = useRef(false);
  const [display, setDisplay] = useState(disableMotion ? target : 0);
  const motionVal = useMotionValue(0);

  useEffect(() => {
    if (disableMotion) {
      setDisplay(target);
      hasPlayedRef.current = true;
      return;
    }
    if (hasPlayedRef.current) {
      setDisplay(target);
      return;
    }
    hasPlayedRef.current = true;
    const controls = animate(motionVal, target, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [target, disableMotion, motionVal]);

  return (
    <>
      {prefix}
      {display.toLocaleString('en-IN')}
    </>
  );
}

export function ReferAndEarnPage({
  exportHelpOpen = false,
  exportInviteOpen = false,
}: {
  exportHelpOpen?: boolean;
  exportInviteOpen?: boolean;
} = {}) {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(exportHelpOpen);
  const [inviteModalOpen, setInviteModalOpen] = useState(exportInviteOpen);
  const [friendName, setFriendName] = useState('');
  const [friendPhone, setFriendPhone] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [showRewardConfetti, setShowRewardConfetti] = useState(false);

  const baselineRewardedRef = useRef<number | null>(null);

  const summaryQuery = useQuery({
    queryKey: ['referrals', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getReferralSummary(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  const summary = summaryQuery.data;
  const referralCode = summary?.referralCode ?? 'RAAHI-FRIEND';
  const shareLink = summary?.shareLink ?? `https://rahi.app/join?ref=${referralCode}`;
  const shareText = `Join me on Raahi for home-cooked meals, shared rides, and stays! Use my code ${referralCode} to sign up: ${shareLink}`;

  const rewardedCount = summary?.successfulReferrals ?? 0;
  const totalRewardsRupees = Math.round((summary?.totalEarningsMinor ?? 0) / 100);
  const totalReferredCount = summary?.referrals.length ?? 0;
  const pendingCount = summary?.pendingCount ?? 0;

  // Trigger short confetti celebration ONLY when a new reward is received during session
  useEffect(() => {
    if (!summary) return;
    if (baselineRewardedRef.current === null) {
      baselineRewardedRef.current = summary.successfulReferrals;
      return;
    }
    if (summary.successfulReferrals > baselineRewardedRef.current) {
      baselineRewardedRef.current = summary.successfulReferrals;
      if (!disableMotion) {
        setShowRewardConfetti(true);
        const timer = window.setTimeout(() => setShowRewardConfetti(false), 1800);
        return () => window.clearTimeout(timer);
      }
    }
  }, [summary, disableMotion]);

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
    if (type === 'code') {
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2000);
      addToast({ title: 'Referral code copied', variant: 'success' });
    } else {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
      addToast({ title: 'Referral link copied', variant: 'success' });
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join Raahi & earn rewards',
          text: shareText,
          url: shareLink,
        });
        return;
      } catch {
        // Fallback to link copy when Web Share unavailable
      }
    }
    await copyText(shareLink, 'link');
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
    addToast({ title: 'Opening WhatsApp share', variant: 'default' });
  };

  const handleSendDirectInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setInviteError(null);
    setSubmittingInvite(true);
    try {
      await rahiService.recordReferralInvite({
        userId: currentUser.id,
        friendName,
        friendPhone,
      });
      await queryClient.invalidateQueries({ queryKey: ['referrals', currentUser.id] });
      setFriendName('');
      setFriendPhone('');
      setInviteModalOpen(false);
      addToast({
        title: 'Invite recorded',
        description: 'Track progress anytime in Referral History.',
        variant: 'success',
      });
    } catch (err) {
      setInviteError(
        err instanceof Error
          ? err.message.replace(/^(SELF_REFERRAL|DUPLICATE_REFERRAL):\s*/i, '')
          : 'Unable to send invite right now.',
      );
    } finally {
      setSubmittingInvite(false);
    }
  };

  const sectionAnim = (delaySec: number) =>
    disableMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.32, delay: delaySec, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24 text-[var(--rahi-fg)]">
      <AccountPageHeader
        title="Refer & Earn"
        rightSlot={
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Refer & Earn help"
            className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <HelpCircle size={21} strokeWidth={2} />
          </button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        {summaryQuery.isLoading ? (
          <div className="space-y-4">
            <SkeletonLoader className="h-[340px] rounded-[24px]" />
            <SkeletonLoader className="h-24 rounded-[18px]" />
            <SkeletonLoader className="h-44 rounded-[18px]" />
          </div>
        ) : (
          <>
            {/* 1. Deep Royal-Blue Rewards Hero Banner */}
            <section
              style={{
                backgroundColor: '#1E3A8A',
                backgroundImage:
                  'radial-gradient(circle at 50% 34%, rgba(37, 99, 235, 0.55) 0%, rgba(30, 58, 138, 0.96) 56%, #172554 100%)',
              }}
              className="relative overflow-hidden rounded-[24px] px-5 pb-6 pt-5 text-center text-white shadow-[0_14px_34px_rgba(30,58,138,0.28)]"
            >
              {/* Short Confetti Celebration When New Reward Credited */}
              <AnimatePresence>
                {showRewardConfetti && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex justify-center"
                  >
                    {CONFETTI_PIECES.map((piece, i) => (
                      <motion.span
                        key={i}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
                        animate={{
                          x: piece.x,
                          y: piece.y,
                          opacity: [1, 1, 0],
                          scale: [0.6, 1.15, 0.8],
                          rotate: piece.rot,
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.4, ease: 'easeOut' }}
                        style={{ backgroundColor: piece.color }}
                        className="absolute h-2.5 w-2.5 rounded-[2px]"
                      />
                    ))}
                  </div>
                )}
              </AnimatePresence>

              {/* Main Animated Gift Box + Floating Rupee Coins Illustration */}
              <ReferHeroIllustration disableMotion={disableMotion} />

              {/* Stationary Hero Typography */}
              <div className="mt-1 space-y-1.5">
                <p className="text-[13.5px] font-medium tracking-[0.01em] text-[#BFDBFE]">
                  Good things are better shared.
                </p>

                <h2 className="font-heading text-[21px] leading-[27px] font-bold text-white">
                  Invite friends. Earn
                </h2>

                <p className="font-heading text-[50px] leading-[54px] font-extrabold tracking-[-0.03em] text-[#FBBF24] tabular-nums">
                  ₹100
                </p>

                <p className="mx-auto max-w-[270px] pt-0.5 text-[14.5px] leading-[20px] font-normal text-white/90">
                  For every friend&apos;s first eligible booking.
                </p>
              </div>
            </section>

            {/* 2. Combined Compact Horizontal Earnings Overview Card */}
            <motion.section
              {...sectionAnim(0.05)}
              aria-label="Earnings overview"
              className="grid grid-cols-[1fr_auto_1fr] items-stretch rounded-[18px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[0_2px_12px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_16px_rgba(2,6,23,0.35)]"
            >
              <div className="pr-3">
                <p className="text-[13.5px] font-medium text-[var(--rahi-fg-muted)]">
                  Total rewards
                </p>
                <p className="mt-1 font-heading text-[28px] leading-[34px] font-bold text-[var(--rahi-fg)] tabular-nums">
                  <OnceCountUpNumber
                    target={totalRewardsRupees}
                    prefix="₹"
                    disableMotion={disableMotion}
                  />
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium text-[var(--rahi-success)]">
                  Credited to your wallet
                </p>
              </div>

              <div
                aria-hidden="true"
                className="my-1 w-px bg-[var(--rahi-divider)]"
              />

              <div className="pl-4">
                <p className="text-[13.5px] font-medium text-[var(--rahi-fg-muted)]">
                  Friends referred
                </p>
                <p className="mt-1 font-heading text-[28px] leading-[34px] font-bold text-[var(--rahi-fg)] tabular-nums">
                  <OnceCountUpNumber
                    target={totalReferredCount}
                    disableMotion={disableMotion}
                  />
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium text-[var(--rahi-fg-muted)]">
                  {rewardedCount} rewarded · {pendingCount} pending
                </p>
              </div>
            </motion.section>

            {/* 3. Clean Referral Code & Sharing Section */}
            <motion.section
              {...sectionAnim(0.1)}
              className="rounded-[18px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[0_2px_12px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_16px_rgba(2,6,23,0.35)] space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[var(--rahi-surface)] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-[var(--rahi-fg-muted)]">
                    Your referral code
                  </p>
                  <p className="truncate font-mono text-[17px] font-bold tracking-wider text-[var(--rahi-fg)]">
                    {referralCode}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void copyText(referralCode, 'code')}
                  aria-label="Copy referral code"
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--rahi-surface-elevated)] px-3 text-[13.5px] font-semibold text-[var(--rahi-action-primary)] shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-colors hover:bg-[var(--rahi-surface-alt)] cursor-pointer"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {codeCopied ? (
                      <motion.span
                        key="copied"
                        initial={disableMotion ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={disableMotion ? undefined : { opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1.5 text-[var(--rahi-success)]"
                      >
                        <Check size={15} strokeWidth={2.5} />
                        <span>Copied</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={disableMotion ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={disableMotion ? undefined : { opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Copy size={15} />
                        <span>Copy</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-2.5">
                <motion.div whileTap={disableMotion ? undefined : { scale: 0.98 }}>
                  <Button
                    fullWidth
                    size="lg"
                    className="min-h-[50px]"
                    onClick={() => setInviteModalOpen(true)}
                  >
                    <UserPlus size={18} strokeWidth={2.1} />
                    Invite Friends
                  </Button>
                </motion.div>

                <motion.button
                  type="button"
                  whileTap={disableMotion ? undefined : { scale: 0.97 }}
                  onClick={handleWhatsAppShare}
                  aria-label="Share on WhatsApp"
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[14px] bg-[var(--rahi-surface)] px-4 text-[14.5px] font-semibold text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface-alt)] cursor-pointer"
                >
                  <WhatsAppIcon />
                  <span>WhatsApp</span>
                </motion.button>
              </div>
            </motion.section>

            {/* 4. Compact Three-Step Horizontal How It Works */}
            <motion.section
              {...sectionAnim(0.15)}
              aria-label="How it works"
              className="rounded-[18px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[0_2px_12px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_16px_rgba(2,6,23,0.35)]"
            >
              <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 text-center">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]">
                    <Send size={18} strokeWidth={2} />
                  </span>
                  <p className="text-[12px] font-medium text-[var(--rahi-fg-muted)]">Step 1</p>
                  <p className="text-[13.5px] font-semibold leading-tight text-[var(--rahi-fg)]">
                    Invite
                  </p>
                </div>

                <ArrowRight size={16} className="text-[var(--rahi-fg-muted)] opacity-60 -mt-5" aria-hidden="true" />

                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]">
                    <CalendarCheck size={18} strokeWidth={2} />
                  </span>
                  <p className="text-[12px] font-medium text-[var(--rahi-fg-muted)]">Step 2</p>
                  <p className="text-[13.5px] font-semibold leading-tight text-[var(--rahi-fg)]">
                    Friend books
                  </p>
                </div>

                <ArrowRight size={16} className="text-[var(--rahi-fg-muted)] opacity-60 -mt-5" aria-hidden="true" />

                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]">
                    <Wallet size={18} strokeWidth={2} />
                  </span>
                  <p className="text-[12px] font-medium text-[var(--rahi-fg-muted)]">Step 3</p>
                  <p className="text-[13.5px] font-semibold leading-tight text-[var(--rahi-fg)]">
                    Earn ₹100
                  </p>
                </div>
              </div>
            </motion.section>

            {/* 5. Minimal Referral History Row & Accessible Terms Disclosure */}
            <motion.div {...sectionAnim(0.2)} className="divide-y divide-[var(--rahi-divider)] pt-1">
              <Link
                to={`${basePrefix}/account/refer/history`}
                className="flex min-h-[54px] items-center justify-between gap-3 px-1 py-2.5 text-[var(--rahi-fg)] transition-opacity hover:opacity-80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <History size={20} strokeWidth={1.85} className="shrink-0 text-[var(--rahi-action-primary)]" />
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-semibold text-[var(--rahi-fg)]">
                      Referral History
                    </p>
                    <p className="text-[13px] text-[var(--rahi-fg-muted)]">
                      {totalReferredCount} total · {rewardedCount} rewarded · {pendingCount} pending
                    </p>
                  </div>
                </div>
                <ChevronRight size={19} className="shrink-0 text-[var(--rahi-fg-muted)]" />
              </Link>

              <div className="px-1">
                <button
                  type="button"
                  aria-expanded={termsOpen}
                  onClick={() => setTermsOpen((v) => !v)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2 text-left cursor-pointer"
                >
                  <span className="text-[14.5px] font-medium text-[var(--rahi-fg-muted)]">
                    Terms &amp; Conditions
                  </span>
                  <ChevronDown
                    size={18}
                    className={cn(
                      'shrink-0 text-[var(--rahi-fg-muted)] transition-transform duration-200',
                      termsOpen && 'rotate-180',
                    )}
                  />
                </button>

                {termsOpen && (
                  <ul className="space-y-2 pb-3 pt-1 text-[13.5px] leading-[20px] text-[var(--rahi-fg-muted)] list-disc pl-5">
                    {REFERRAL_TERMS.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.div>
          </>
        )}
      </div>

      {/* Invite & Share Options Dialog (Includes Native Share, Copy Link & Direct Invite) */}
      <ModalDialog
        open={inviteModalOpen}
        onOpenChange={(next) => {
          setInviteModalOpen(next);
          if (!next) setInviteError(null);
        }}
        title="Invite Friends"
        description={`Share your code ${referralCode} or send an invite directly.`}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[var(--rahi-surface)] px-3 text-[14px] font-semibold text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface-alt)] cursor-pointer"
            >
              <Share2 size={17} className="text-[var(--rahi-action-primary)]" />
              <span>Share via App</span>
            </button>

            <button
              type="button"
              onClick={() => void copyText(shareLink, 'link')}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[var(--rahi-surface)] px-3 text-[14px] font-semibold text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface-alt)] cursor-pointer"
            >
              {linkCopied ? (
                <Check size={17} className="text-[var(--rahi-success)]" />
              ) : (
                <Link2 size={17} className="text-[var(--rahi-action-primary)]" />
              )}
              <span>{linkCopied ? 'Link Copied' : 'Copy Link'}</span>
            </button>
          </div>

          <form onSubmit={handleSendDirectInvite} className="space-y-3 border-t border-[var(--rahi-divider)] pt-3">
            <TextField
              label="Friend’s name"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="e.g. Ananya Verma"
              required
            />
            <TextField
              label="Mobile number (optional)"
              type="tel"
              inputMode="numeric"
              value={friendPhone}
              onChange={(e) => setFriendPhone(e.target.value)}
              placeholder="10-digit Indian mobile number"
            />

            {inviteError && (
              <p
                role="alert"
                className="rounded-[10px] bg-[var(--rahi-error-tint)] px-3 py-2 text-[14px] font-medium text-[var(--rahi-error)]"
              >
                {inviteError}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              disabled={submittingInvite || friendName.trim().length < 2}
            >
              {submittingInvite ? 'Sending...' : 'Send Direct Invite'}
            </Button>
          </form>
        </div>
      </ModalDialog>

      {/* Help Bottom Sheet */}
      <BottomSheet
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="How Refer & Earn works"
        description="Earn ₹100 in your Raahi Wallet for every new friend you invite."
      >
        <div className="space-y-3.5 text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
          <p>
            <strong className="font-semibold text-[var(--rahi-fg)]">1. Share your code:</strong>{' '}
            Send your referral code or link using Invite Friends or WhatsApp.
          </p>
          <p>
            <strong className="font-semibold text-[var(--rahi-fg)]">2. Friend completes first booking:</strong>{' '}
            Once they sign up and finish their first eligible paid booking or contact unlock, your reward qualifies.
          </p>
          <p>
            <strong className="font-semibold text-[var(--rahi-fg)]">3. Wallet credit:</strong>{' '}
            ₹100 is added automatically to your Raahi Wallet.
          </p>
          <Button fullWidth onClick={() => setHelpOpen(false)}>
            Got it
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
