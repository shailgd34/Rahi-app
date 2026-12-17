import { LottieAnimation } from '@/components/shared/LottieAnimation';
import rahiPaymentSuccessAnim from '@/assets/animations/rahi-payment-success.json';
import { cn } from '@/utils/cn';

interface PaymentSuccessAnimationProps {
  className?: string;
}

export function PaymentSuccessAnimation({ className }: PaymentSuccessAnimationProps) {
  return (
    <LottieAnimation
      animationData={rahiPaymentSuccessAnim}
      loop={false}
      className={cn('h-[140px] w-[140px]', className)}
    />
  );
}
