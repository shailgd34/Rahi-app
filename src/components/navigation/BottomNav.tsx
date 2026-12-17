import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Car,
  ChatCircle,
  ForkKnife,
  House,
  List,
  Plus as PhosphorPlus,
  SquaresFour,
  User as PhosphorUser,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { cn } from '@/utils/cn';
import type { ServiceCategory } from '@/types/domain';

interface BottomNavProps {
  mode: 'customer' | 'provider';
  unreadMessages?: number;
  onOpenMenu?: () => void;
}

export function BottomNav({ mode, unreadMessages = 0, onOpenMenu }: BottomNavProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isPhoneFrame } = useMobileFrame();
  const activeCategory = useDiscoveryStore((s) => s.activeCategory);
  const setActiveCategory = useDiscoveryStore((s) => s.setActiveCategory);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  if (mode === 'customer') {
    const resolvedCategory: ServiceCategory =
      location.pathname.startsWith('/app/ride')
        ? 'ride'
        : location.pathname.startsWith('/app/stay')
          ? 'stay'
          : location.pathname.startsWith('/app/food')
            ? 'food'
            : activeCategory === 'ride' || activeCategory === 'stay'
              ? activeCategory
              : 'food';

    const customerServices: Array<{
      id: ServiceCategory;
      to: string;
      label: string;
      icon: typeof ForkKnife;
    }> = [
      { id: 'food', to: '/app/food', label: t('categories.food'), icon: ForkKnife },
      { id: 'ride', to: '/app/ride', label: t('categories.ride'), icon: Car },
      { id: 'stay', to: '/app/stay', label: t('categories.stay'), icon: House },
    ];

    const onServiceClick = (id: ServiceCategory, to: string) => {
      setActiveCategory(id);
      navigate(to);
    };

    return (
      <nav
        aria-label="Customer services and menu"
        className={cn(
          'pointer-events-none fixed inset-x-0 z-30 px-4',
          isPhoneFrame
            ? 'bottom-[34px] pb-2'
            : 'bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] md:hidden',
        )}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          {/* Left Standalone Circular Floating Menu Button (Soft Layered Shadow, Zero Border) */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="pointer-events-auto relative inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-white/88 text-[#111827] shadow-[0_10px_28px_rgba(15,23,42,0.11),0_2px_8px_rgba(15,23,42,0.06)] backdrop-blur-md transition-[transform,background-color,box-shadow] duration-200 ease-out active:scale-95 hover:bg-white/95 dark:bg-[#1E293B]/90 dark:text-[#F8FAFC] dark:shadow-[0_12px_30px_rgba(2,6,23,0.45),0_2px_8px_rgba(2,6,23,0.3)] cursor-pointer"
          >
            <List className="h-6 w-6" weight="bold" />
            {unreadMessages > 0 && (
              <span
                aria-label={`${unreadMessages} unread messages`}
                className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[var(--rahi-error)] ring-2 ring-white dark:ring-[#1E293B]"
              />
            )}
          </button>

          {/* Right Floating Translucent Pill Service Switcher (Food, Ride, Stay) */}
          <div
            role="tablist"
            aria-label="Primary services"
            className="pointer-events-auto flex flex-1 max-w-[292px] items-center rounded-full bg-white/88 p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.11),0_2px_8px_rgba(15,23,42,0.06)] backdrop-blur-md dark:bg-[#1E293B]/90 dark:shadow-[0_12px_30px_rgba(2,6,23,0.45),0_2px_8px_rgba(2,6,23,0.3)]"
          >
            {customerServices.map((item) => {
              const Icon = item.icon;
              const isSelected = resolvedCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onServiceClick(item.id, item.to)}
                  className={cn(
                    'relative z-10 flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors duration-200 cursor-pointer',
                    isSelected
                      ? 'text-white'
                      : 'text-[#111827] hover:text-[var(--rahi-royal-sapphire)] dark:text-[#E2E8F0] dark:hover:text-white',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="rahi-bottom-nav-active-pill"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 32 }
                      }
                      style={{ backgroundColor: SERVICE_THEMES[item.id].primaryHex }}
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full shadow-[0_2px_6px_rgba(15,23,42,0.16)]"
                    />
                  )}
                  <Icon className="h-[18px] w-[18px] shrink-0" weight={isSelected ? 'fill' : 'regular'} />
                  <span className="leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  const providerItems = [
    { to: '/provider', label: 'Home', icon: House, end: true },
    { to: '/provider/services', label: 'Services', icon: SquaresFour },
    { to: '/provider/services/new', label: 'Add', icon: PhosphorPlus },
    { to: '/provider/messages', label: 'Chats', icon: ChatCircle, badge: unreadMessages },
    { to: '/provider/account', label: 'Account', icon: PhosphorUser },
  ];

  const activeIndex = providerItems.findIndex((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to) ||
        (item.to === '/provider/services' && location.pathname.startsWith('/provider/listings')) ||
        (item.to === '/provider/account' && location.pathname.startsWith('/provider/profile')),
  );

  return (
    <nav
      aria-label="Provider navigation"
      className={cn(
        'pointer-events-none fixed inset-x-0 z-30 px-4',
        isPhoneFrame
          ? 'bottom-[34px] pb-2'
          : 'bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] md:hidden',
      )}
    >
      <ul className="pointer-events-auto mx-auto flex max-w-sm items-center justify-between rounded-full bg-white/92 px-3 py-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.11),0_2px_8px_rgba(15,23,42,0.06)] backdrop-blur-md dark:bg-[#1E293B]/92">
        {providerItems.map((item, idx) => {
          const Icon = item.icon;
          const isSelected = idx === activeIndex;
          const isCenterAdd = item.to === '/provider/services/new';
          return (
            <li key={item.to} className="flex flex-1 justify-center">
              <NavLink
                to={item.to}
                end={item.end}
                aria-label={item.label}
                className={cn(
                  'relative z-10 flex min-h-[46px] min-w-[46px] items-center justify-center rounded-full transition-transform duration-200 active:scale-90',
                  isCenterAdd
                    ? 'h-[48px] w-[48px] bg-[#1E3A8A] text-white shadow-[0_6px_16px_rgba(30,58,138,0.28)]'
                    : isSelected
                      ? 'text-[#1E3A8A] dark:text-[#60A5FA]'
                      : 'text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8]',
                )}
              >
                <span className="relative flex items-center justify-center">
                  <Icon
                    className={isCenterAdd ? 'h-6 w-6' : 'h-[24px] w-[24px]'}
                    weight={isCenterAdd ? 'bold' : isSelected ? 'fill' : 'regular'}
                  />
                  {Boolean(item.badge && item.badge > 0) && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white ring-1 ring-white">
                      {item.badge}
                    </span>
                  )}
                </span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
