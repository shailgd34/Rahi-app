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

  const formattedBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);

  return (
    <section
      aria-label="Raahi Wallet"
      style={{
        backgroundColor: '#1E3A8A',
        backgroundImage: 'var(--rahi-grad-primary)',
      }}
      className={cn(
        'rounded-[16px] p-5 text-white space-y-4',
        className,
      )}
    >
      {/* Top Row: Wallet Title & Transactions Action */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet size={20} strokeWidth={1.8} className="shrink-0 text-white" />
          <span className="text-[15px] font-semibold text-white">Raahi Wallet</span>
        </div>

        <Link
          to={transactionsTo}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/14 px-3 text-[13px] font-medium text-white hover:bg-white/22"
        >
          <span>Transactions</span>
          <ChevronRight size={14} strokeWidth={2} />
        </Link>
      </div>

      {/* Balance & Add Money Action */}
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[13px] font-medium text-white/85">Available balance</p>
          <p className="text-[30px] leading-[34px] font-semibold tracking-[-0.02em] text-white tabular-nums">
            {formattedBalance}
          </p>
        </div>

        <Link
          to={`/app/wallet/add?returnTo=${encodeURIComponent(returnTo)}`}
          data-keep-light="true"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[13.5px] font-semibold text-[#1E3A8A] transition-colors hover:bg-[#F8FAFC]"
        >
          <Plus size={16} strokeWidth={2.2} />
          <span>Add Money</span>
        </Link>
      </div>
    </section>
  );
}
