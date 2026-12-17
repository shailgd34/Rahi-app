import { AppHeader } from '@/components/navigation/AppHeader';

interface AccountPageHeaderProps {
  title: string;
  rightSlot?: React.ReactNode;
  backTo?: string;
}

export function AccountPageHeader({ title, rightSlot, backTo }: AccountPageHeaderProps) {
  return (
    <AppHeader
      variant="internal"
      title={title}
      rightSlot={rightSlot}
      backTo={backTo}
    />
  );
}
