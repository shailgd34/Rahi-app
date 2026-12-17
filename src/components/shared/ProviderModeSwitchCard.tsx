import { useNavigate } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { cn } from '@/utils/cn';

interface ProviderModeSwitchCardProps {
  mode?: 'customer' | 'provider';
  onBeforeSwitch?: () => void;
  className?: string;
}

export function ProviderModeSwitchCard({
  mode,
  onBeforeSwitch,
  className,
}: ProviderModeSwitchCardProps) {
  const navigate = useNavigate();
  const { currentUser, switchRole } = useAuthStore();

  const isProviderMode = (mode ?? currentUser?.activeRole) === 'provider';

  const handleToggle = () => {
    onBeforeSwitch?.();
    if (!currentUser) {
      navigate('/auth');
      return;
    }
    const nextRole = isProviderMode ? 'customer' : 'provider';
    switchRole(nextRole);
    navigate(nextRole === 'provider' ? '/provider' : '/app');
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isProviderMode}
      aria-label="Provider Mode"
      onClick={handleToggle}
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-[16px] bg-white p-4 text-left shadow-[var(--rahi-shadow-card)] transition-shadow duration-200 hover:shadow-[var(--rahi-shadow-md)] cursor-pointer',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          aria-hidden="true"
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-colors duration-200',
            isProviderMode ? 'bg-[#EFF6FF] text-[#1E3A8A]' : 'bg-[#F5F6F8] text-[#475569]',
          )}
        >
          <Store size={20} strokeWidth={1.85} />
        </span>
        <div className="min-w-0">
          <p className="text-[16px] leading-[22px] font-semibold text-[#111827]">
            Provider Mode
          </p>
          <p className="text-[14px] leading-[20px] font-medium text-[#475569]">
            {isProviderMode ? 'Switch to customer' : 'Switch to provider'}
          </p>
        </div>
      </div>

      {/* Consistent 48 x 28px Toggle Switch with 200ms transition */}
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-1 transition-colors duration-200',
          isProviderMode ? 'bg-[#1E3A8A]' : 'bg-[#D1D5DB]',
        )}
      >
        <span
          data-keep-light="true"
          className={cn(
            'h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200',
            isProviderMode ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  );
}
