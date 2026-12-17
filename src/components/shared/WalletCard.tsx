import { Link } from 'react-router-dom';
import { ChevronRight, Plus, Wallet } from 'lucide-react';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor } from '@/utils/format';
import { cn } from '@/utils/cn';

interface WalletCardProps {
  returnTo?: string;
  transactionsTo?: string;
  className?: string;
}

export function WalletCard({
  returnTo = '/app/profile',
  transactionsTo = '/app/payments',
  className,
}: WalletCardProps) {
  const walletBalanceMinor = usePaymentStore((s) => s.walletBalanceMinor);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const formattedBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);

  return (
    <section
      aria-label="Rahi Wallet"
      style={{
        backgroundColor: '#0F2557',
        backgroundImage: [
          'radial-gradient(circle at 86% 16%, rgba(96, 165, 250, 0.34) 0%, transparent 48%)',
          'radial-gradient(circle at 14% 88%, rgba(37, 99, 235, 0.42) 0%, transparent 52%)',
          'linear-gradient(135deg, #0B1B42 0%, #1E3A8A 52%, #1D4ED8 100%)',
        ].join(', '),
      }}
      className={cn(
        'relative flex min-h-[178px] flex-col justify-between overflow-hidden rounded-[20px] p-5 text-white shadow-[0_10px_28px_rgba(30,58,138,0.28)] transition-shadow duration-200 hover:shadow-[0_14px_34px_rgba(30,58,138,0.36)]',
        !reducedMotion && 'rahi-success-mesh',
        className,
      )}
    >
      {/* Abstract Curved Fintech Wave Lines (Subtle Depth, Zero Clutter) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 210"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
      >
        <path
          d="M-30 155C45 105 140 165 235 110C305 68 355 30 430 45"
          stroke="white"
          strokeWidth="1.5"
        />
        <path
          d="M-20 185C75 130 175 190 270 130C330 92 375 64 430 78"
          stroke="white"
          strokeWidth="1.2"
        />
        <circle cx="342" cy="36" r="68" fill="white" fillOpacity="0.08" />
        <circle cx="38" cy="182" r="54" fill="white" fillOpacity="0.06" />
      </svg>

      {/* Top Row: Wallet Title & Transactions Action */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Wallet size={22} strokeWidth={1.75} className="shrink-0 text-white" />
          <span className="text-[16px] leading-[22px] font-semibold text-white">
            Rahi Wallet
          </span>
        </div>

        <Link
          to={transactionsTo}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white/14 px-3 text-[14px] font-semibold text-white hover:bg-white/22"
        >
          <span>Transactions</span>
          <ChevronRight size={15} strokeWidth={2} />
        </Link>
      </div>

      {/* Middle: Balance & Bottom Action */}
      <div className="relative z-10 flex items-end justify-between gap-4 pt-4">
        <div>
          <p className="text-[14.5px] leading-[20px] font-medium text-white/95">
            Available balance
          </p>
          <p className="mt-0.5 text-[34px] leading-[40px] font-bold tracking-[-0.02em] text-white tabular-nums">
            {formattedBalance}
          </p>
        </div>

        <Link
          to={`/app/wallet/add?returnTo=${encodeURIComponent(returnTo)}`}
          data-keep-light="true"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] bg-white px-4 text-[14px] font-bold text-[#1E3A8A] shadow-sm transition-transform active:scale-95 hover:bg-[#F8FAFC]"
        >
          <Plus size={18} strokeWidth={2.25} />
          <span>Add Money</span>
        </Link>
      </div>
    </section>
  );
}
