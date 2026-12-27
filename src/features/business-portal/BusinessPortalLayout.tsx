import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Menu,
  Moon,
  Plus,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useTaxiPrototypeStore } from '@/stores/useTaxiPrototypeStore';
import type { ServiceCategory } from '@/types/domain';
import { cn } from '@/utils/cn';
import { BUSINESS_WORKSPACES } from './businessWorkspaceConfig';
import { useProviderWorkspace } from './ProviderWorkspaceContext';

export function BusinessPortalLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useAuthStore((s) => s.currentUser);
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const taxiServices = useTaxiPrototypeStore((s) => s.taxiServices);
  const ctx = useProviderWorkspace();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!ctx) {
    return null;
  }

  const {
    provider,
    enabledCategories,
    activeCategory,
    hasMultipleWorkspaces,
    workspace,
    workspaceCssVars,
    switchWorkspace,
    selectedEntityId,
    setSelectedEntityId,
    foodEstablishments,
    stayProperties,
  } = ctx;

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const entityOptions =
    activeCategory === 'food'
      ? foodEstablishments.map((e) => ({ id: e.id, label: e.name }))
      : activeCategory === 'stay'
        ? [
            ...stayProperties.map((p) => ({ id: p.id, label: p.name })),
            { id: 'homestay-single', label: 'Single-Room Home Stay (Demo)' },
          ]
        : Array.from(new Set(taxiServices.map((t) => t.businessOrDriverName))).map((bizName) => ({
            id: bizName,
            label: bizName,
          }));

  const handleCategorySwitch = (cat: ServiceCategory) => {
    switchWorkspace(cat);
    const targetNav = BUSINESS_WORKSPACES[cat].navItems[0]?.path ?? '/business';
    navigate(targetNav);
  };

  const verificationLabel =
    provider?.verificationStatus === 'approved'
      ? 'Verified Partner'
      : provider?.verificationStatus === 'pending' || provider?.verificationStatus === 'info_required'
        ? 'Verification Pending'
        : 'Verification Required';

  const operationsNav = workspace.navItems.filter((item) => item.section === 'Operations');
  const financeNav = workspace.navItems.filter((item) => item.section === 'Finance & Feedback');
  const accountNav = workspace.navItems.filter((item) => item.section === 'Account');

  const renderSidebarBody = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Header — Always Blue BrandLogo */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        {!collapsed || isMobile ? (
          <Link
            to="/business"
            className="flex items-center gap-2 focus:outline-none"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandLogo variant="horizontal" size="sm" showTagline={false} />
            <span
              className={cn(
                'rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-tight',
                workspace.tintBadgeClass,
              )}
            >
              Business
            </span>
          </Link>
        ) : (
          <Link to="/business" className="mx-auto">
            <BrandLogo variant="icon-only" size="sm" />
          </Link>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 lg:inline-flex dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        )}
      </div>

      {/* Category Workspace Switcher (Shown for multi-category providers) */}
      {hasMultipleWorkspaces && (!collapsed || isMobile) && (
        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
          <p className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
            Active Workspace
          </p>
          <div className="space-y-1">
            {enabledCategories.map((cat) => {
              const cfg = BUSINESS_WORKSPACES[cat];
              const isActive = cat === activeCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    handleCategorySwitch(cat);
                    setMobileMenuOpen(false);
                  }}
                  style={isActive ? { backgroundImage: cfg.gradientCss } : undefined}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                    isActive
                      ? 'text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: isActive ? '#FFFFFF' : cfg.primaryHex }}
                    />
                    {cfg.workspaceLabel}
                  </span>
                  {isActive && <span className="text-[11px] font-medium text-white/90">Active</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav aria-label={`${workspace.workspaceLabel} navigation`} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-2.5 text-[13px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
              {workspace.shortLabel} Operations
            </p>
          )}
          <div className="space-y-1">
            {operationsNav.map((item) => {
              const Icon = item.icon;
              const isItemActive =
                item.path === '/business'
                  ? location.pathname === '/business' || location.pathname === '/business/'
                  : location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={isItemActive ? { backgroundImage: workspace.gradientCss } : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
                    collapsed && !isMobile && 'justify-center px-2',
                    isItemActive
                      ? 'text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80',
                  )}
                  title={collapsed && !isMobile ? item.label : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        </div>

        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-2.5 text-[13px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
              Finance & Feedback
            </p>
          )}
          <div className="space-y-1">
            {financeNav.map((item) => {
              const Icon = item.icon;
              const isItemActive = location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={isItemActive ? { backgroundImage: workspace.gradientCss } : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition-colors',
                    collapsed && !isMobile && 'justify-center px-2',
                    isItemActive
                      ? 'text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80',
                  )}
                  title={collapsed && !isMobile ? item.label : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        </div>

        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
              Account &amp; Support
            </p>
          )}
          <div className="space-y-1">
            {accountNav.map((item) => {
              const Icon = item.icon;
              const isItemActive = location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={isItemActive ? { backgroundImage: workspace.gradientCss } : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition-colors',
                    collapsed && !isMobile && 'justify-center px-2',
                    isItemActive
                      ? 'text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80',
                  )}
                  title={collapsed && !isMobile ? item.label : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom Portal Utilities */}
      <div className="shrink-0 space-y-1.5 border-t border-slate-200 p-3 dark:border-slate-800">
        {(!collapsed || isMobile) && (
          <p className="px-2 pb-1 text-[13px] font-medium text-[#64748B] dark:text-slate-400">
            Share. Connect. Care.
          </p>
        )}
        <Link
          to="/provider"
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
            collapsed && !isMobile && 'justify-center px-2',
          )}
        >
          <Smartphone size={16} className="shrink-0" />
          {(!collapsed || isMobile) && <span>Mobile Partner App</span>}
        </Link>
        <Link
          to={`/app/${activeCategory}`}
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
            collapsed && !isMobile && 'justify-center px-2',
          )}
        >
          <ExternalLink size={16} className="shrink-0" />
          {(!collapsed || isMobile) && <span>Customer Marketplace</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div
      style={workspaceCssVars}
      data-business-theme={activeCategory}
      className="business-portal-root flex min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] dark:bg-slate-950 dark:text-slate-50"
    >
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:flex lg:flex-col dark:border-slate-800 dark:bg-slate-900',
          collapsed ? 'w-[76px]' : 'w-[264px]',
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col bg-white dark:bg-slate-900">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open business navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[18px] font-semibold tracking-tight text-[#0F172A] dark:text-white">
                  {workspace.workspaceLabel}
                </h1>
                <span
                  className={cn(
                    'hidden rounded-full border px-2.5 py-0.5 text-[13px] font-semibold sm:inline-flex',
                    workspace.tintBadgeClass,
                  )}
                >
                  {verificationLabel}
                </span>
              </div>
              <p className="hidden truncate text-[13.5px] text-[#475569] sm:block dark:text-slate-300">
                {workspace.dashboardTitle} · {provider?.businessName || provider?.displayName || currentUser?.name || 'Partner'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Multi-Category Quick Switcher in Header */}
            {hasMultipleWorkspaces && (
              <div
                role="tablist"
                aria-label="Switch business workspace"
                className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 md:inline-flex dark:border-slate-800 dark:bg-slate-800/70"
              >
                {enabledCategories.map((cat) => {
                  const cfg = BUSINESS_WORKSPACES[cat];
                  const active = cat === activeCategory;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleCategorySwitch(cat)}
                      style={active ? { backgroundImage: cfg.gradientCss } : undefined}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer',
                        active
                          ? 'text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                      )}
                    >
                      {cfg.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Entity Filter Dropdown for multi-kitchen / multi-property / multi-fleet */}
            {entityOptions.length > 0 && (
              <div className="relative hidden sm:block">
                <select
                  aria-label={
                    activeCategory === 'food'
                      ? 'Select food business'
                      : activeCategory === 'stay'
                        ? 'Select stay property'
                        : 'Select ride business'
                  }
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="h-9 appearance-none rounded-xl border border-slate-200 bg-white pr-8 pl-3 text-[13px] font-medium text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">
                    {activeCategory === 'food'
                      ? 'All Kitchens'
                      : activeCategory === 'stay'
                        ? 'All Properties'
                        : 'All Taxi Businesses'}
                  </option>
                  {entityOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link
              to={`/business/${activeCategory}/notifications`}
              aria-label="Business Notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Bell size={16} />
            </Link>

            <Link
              to={`/business/${activeCategory}/profile`}
              aria-label="Business Profile"
              className="hidden h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 md:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <img
                src={provider?.avatarUrl || currentUser?.avatarUrl || '/assets/providers/provider-meera.jpg'}
                alt=""
                className="h-6 w-6 rounded-full object-cover object-top"
              />
              <span className="max-w-[110px] truncate">{provider?.displayName || currentUser?.name || 'Partner'}</span>
            </Link>

            <Link
              to={
                activeCategory === 'food'
                  ? '/business/food/add'
                  : `/provider/services/new/${activeCategory}`
              }
              style={{ backgroundImage: workspace.gradientCss }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-95"
            >
              <Plus size={15} />
              <span className="hidden sm:inline">Add {workspace.shortLabel}</span>
            </Link>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 lg:p-6">
          {provider && provider.verificationStatus !== 'approved' && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/30">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={18} className="shrink-0 text-amber-700 dark:text-amber-300" />
                <p className="text-[13px] font-medium text-amber-900 dark:text-amber-100">
                  Identity verification is pending. You can manage drafts and operations, while publishing new listings requires verification approval.
                </p>
              </div>
              <Link
                to="/provider/onboarding/verify"
                style={{ backgroundImage: workspace.gradientCss }}
                className="rounded-lg px-3 py-1.5 text-[12px] font-semibold text-white"
              >
                Complete Verification
              </Link>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
