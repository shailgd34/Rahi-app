import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  FileCheck2,
  FileClock,
  Flag,
  Gift,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Store,
  Sun,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { cn } from '@/utils/cn';
import { adminPortalService } from './adminPortalService';
import { ADMIN_SIDEBAR_GROUPS, hasAdminPermission, type AdminModuleId } from './adminRbac';
import { AdminDetailDrawer } from './AdminPrimitives';
import { SharedConfirmationDialog } from './AdminSharedComponents';
import { SHOW_ADMIN_THEME_TOGGLE, useAdminAuthStore } from './useAdminAuthStore';

const MODULE_ICONS: Record<AdminModuleId, LucideIcon> = {
  dashboard: LayoutDashboard,
  analytics: BarChart3,
  users: Users,
  providers: Store,
  verifications: FileCheck2,
  listings: Layers,
  bookings: CalendarCheck,
  reviews: Star,
  transactions: ArrowLeftRight,
  wallets: Wallet,
  referrals: Gift,
  support: HelpCircle,
  notifications: Bell,
  reports: Flag,
  roles: KeyRound,
  audit_logs: FileClock,
  settings: Settings,
};

export function AdminPortalLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    session,
    adminTheme,
    toggleAdminTheme,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    logoutAdmin,
  } = useAdminAuthStore();

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const role = session ? adminPortalService.getRoleDefinition(session.roleId) : undefined;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const permittedSections = ADMIN_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => hasAdminPermission(role, item.moduleId, 'view')),
  })).filter((group) => group.items.length > 0);

  const flatItems = permittedSections.flatMap((g) => g.items);
  const activeItem =
    flatItems.find((item) => location.pathname === item.path) ??
    flatItems.find((item) => location.pathname.startsWith(item.path));

  const searchMatches = flatItems.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  const requestLogout = () => {
    setProfileMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleConfirmLogout = () => {
    setProfileDrawerOpen(false);
    logoutAdmin('manual');
    navigate('/admin-portal/login', { replace: true });
  };

  const activeTheme = SHOW_ADMIN_THEME_TOGGLE ? adminTheme : 'light';

  return (
    <div
      data-theme={activeTheme}
      className={cn(
        'admin-portal-root flex min-h-full w-full min-w-0 bg-[#F6F7F9] text-[#101828] dark:bg-[#0B1120] dark:text-slate-100',
        activeTheme === 'dark' && 'dark',
      )}
    >
      {/* Collapsible Enterprise Sidebar (232px expanded / 64px collapsed) */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 64 : 232 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Admin Navigation Sidebar"
        className="sticky top-0 flex h-dvh shrink-0 flex-col border-r border-[#EAECF0] bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[#EAECF0] px-3 dark:border-slate-800">
          <Link
            to="/admin-portal/dashboard"
            className="flex min-w-0 items-center gap-2.5 focus:outline-none"
          >
            <BrandLogo variant="icon-only" size="sm" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-tight text-[#101828] dark:text-white">
                  Raahi Admin
                </p>
                <p className="truncate text-[11px] font-normal text-[#667085] dark:text-slate-400">
                  Management System
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] text-[#64748B] hover:text-[#0F172A] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {sidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>

        {/* Permitted Navigation Groups */}
        <nav className="admin-sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {permittedSections.map((group) => (
            <div key={group.section} className="space-y-1.5">
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#667085] dark:text-slate-400">
                  {group.section}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = MODULE_ICONS[item.moduleId];
                const aliasPrefix =
                  item.moduleId === 'users'
                    ? '/admin/customers'
                    : item.moduleId === 'providers'
                      ? '/admin/providers'
                      : item.moduleId === 'verifications'
                        ? '/admin/verifications'
                        : item.moduleId === 'listings'
                          ? '/admin/listings'
                          : item.moduleId === 'bookings'
                            ? '/admin/unlocks'
                            : item.moduleId === 'transactions'
                              ? '/admin/transactions'
                              : item.moduleId === 'wallets'
                                ? '/admin/wallets'
                                : item.moduleId === 'referrals'
                                  ? '/admin/referrals'
                                  : item.moduleId === 'support'
                                    ? '/admin/support'
                                    : item.moduleId === 'reports'
                                      ? '/admin/reports'
                                      : item.moduleId === 'reviews'
                                        ? '/admin/reviews'
                                        : null;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) => {
                      const active =
                        isActive ||
                        Boolean(aliasPrefix && location.pathname.startsWith(aliasPrefix)) ||
                        (item.moduleId === 'bookings' &&
                          (location.pathname.startsWith('/admin-portal/bookings') ||
                            location.pathname.startsWith('/admin/disputes')));
                      return cn(
                        'flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] leading-[20px] transition-all duration-150',
                        sidebarCollapsed && 'justify-center px-0',
                        active
                          ? 'font-semibold bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#3B82F6] text-white shadow-[0_3px_10px_rgba(30,58,138,0.2)]'
                          : 'font-medium text-[#475467] hover:bg-gradient-to-r hover:from-[#DBEAFE] hover:via-[#EBF3FF] hover:to-[#F8FAFC] hover:text-[#1E3A8A] dark:text-slate-300 dark:hover:from-blue-950/55 dark:hover:to-transparent dark:hover:text-blue-300',
                      );
                    }}
                  >
                    <Icon size={18} strokeWidth={1.6} className="shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Admin Profile & Logout */}
        <div className="border-t border-[#E2E8F0] p-2.5 dark:border-slate-800">
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-[10px] bg-[#F8FAFC] p-2 dark:bg-slate-800/70',
              sidebarCollapsed && 'justify-center',
            )}
          >
            <button
              type="button"
              onClick={() => setProfileDrawerOpen(true)}
              aria-label="View administrator profile"
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
            >
              <span
                style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E3A8A] text-[12px] font-medium text-white"
              >
                {session?.name?.slice(0, 2).toUpperCase() || 'AD'}
              </span>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#101828] dark:text-slate-100">
                    {session?.name}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#667085] dark:text-slate-400">
                    {role?.name}
                  </p>
                </div>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={requestLogout}
                title="Log out"
                aria-label="Log out"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-[#64748B] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer dark:text-slate-400 dark:hover:bg-rose-950/40"
              >
                <LogOut size={16} strokeWidth={1.65} />
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Global Top Navigation Bar (56px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#EAECF0] bg-white/95 px-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <Link
              to="/admin-portal/dashboard"
              className="font-medium text-[#667085] hover:text-[#101828] dark:text-slate-400 dark:hover:text-white"
            >
              Raahi Admin
            </Link>
            <ChevronRight size={14} className="text-[#94A3B8]" />
            <span className="truncate font-medium text-[#101828] dark:text-slate-100">
              {activeItem?.label ?? 'Console'}
            </span>
          </nav>

          {/* Search, Notifications, Theme, Profile */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Global search (Ctrl+K)"
              className="hidden sm:inline-flex h-9 w-56 items-center justify-between rounded-[8px] border border-[#EAECF0] bg-[#F6F7F9] px-3 text-[13px] font-normal text-[#667085] hover:border-[#CBD5E1] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
            >
              <span className="inline-flex items-center gap-2">
                <Search size={15} strokeWidth={1.6} />
                <span>Search portal…</span>
              </span>
              <kbd className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#667085] dark:bg-slate-700 dark:text-slate-300">
                <Command size={10} />K
              </kbd>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Operational alerts"
                title="Operational alerts"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F6F7FA] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#DC2626]" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-[12px] border border-[#E2E8F0] bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <p className="text-[13px] font-semibold text-[#0F172A] dark:text-slate-100">
                    Operational Alerts
                  </p>
                  <ul className="mt-2 space-y-2 text-[12.5px]">
                    <li className="rounded-[8px] bg-[#F8FAFC] p-2 dark:bg-slate-800">
                      <p className="font-semibold">Pending KYC verification queue</p>
                      <p className="text-[#64748B] dark:text-slate-400">Review partner onboarding docs</p>
                    </li>
                    <li className="rounded-[8px] bg-[#F8FAFC] p-2 dark:bg-slate-800">
                      <p className="font-semibold">2 payouts awaiting approval</p>
                      <p className="text-[#64748B] dark:text-slate-400">Finance verification required</p>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {/* Theme Switcher (hidden until multi-theme rollout) */}
            {SHOW_ADMIN_THEME_TOGGLE && (
              <button
                type="button"
                onClick={toggleAdminTheme}
                aria-label="Toggle admin light or dark mode"
                title="Toggle theme"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F6F7FA] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              >
                {adminTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>
            )}

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex h-9 items-center gap-2 rounded-[9px] border border-[#E2E8F0] bg-white pl-2 pr-2.5 text-[13px] font-semibold text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A8A] text-[11px] font-medium text-white">
                  {session?.name?.slice(0, 1) || 'A'}
                </span>
                <span className="hidden md:inline max-w-[110px] truncate">{role?.name}</span>
                <ChevronDown size={14} className="text-[#64748B]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-[12px] border border-[#E2E8F0] bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-[#E2E8F0] px-2.5 py-2 dark:border-slate-800">
                    <p className="truncate text-[13px] font-semibold">{session?.name}</p>
                    <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                      {session?.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setProfileDrawerOpen(true);
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] font-medium text-[#101828] hover:bg-[#F1F5F9] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <UserCheck size={15} strokeWidth={1.65} className="text-[#64748B]" />
                    <span>Administrator profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logoutAdmin('expired');
                      navigate('/admin-portal/session-expired');
                    }}
                    className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#475569] hover:bg-[#F1F5F9] cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <KeyRound size={15} strokeWidth={1.65} className="text-[#64748B]" />
                    <span>Simulate session expiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={requestLogout}
                    className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer dark:hover:bg-rose-950/40"
                  >
                    <LogOut size={15} strokeWidth={1.65} />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="w-full min-w-0 flex-1 p-5 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Ctrl+K Global Command Search Palette */}
      <DialogPrimitive.Root open={cmdOpen} onOpenChange={setCmdOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-slate-950/45 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-[16%] z-[91] w-[92vw] max-w-lg -translate-x-1/2 overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-white shadow-2xl focus:outline-none dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-3 dark:border-slate-800">
              <Search size={18} className="text-[#64748B]" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to admin module…"
                className="flex-1 bg-transparent text-[14.5px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none dark:text-white"
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {searchMatches.length === 0 ? (
                <p className="p-4 text-center text-[13.5px] text-[#64748B]">No matching modules.</p>
              ) : (
                searchMatches.map((item) => {
                  const Icon = MODULE_ICONS[item.moduleId];
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        setCmdQuery('');
                        navigate(item.path);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-[13.5px] font-medium text-[#0F172A] hover:bg-[#EFF6FF] hover:text-[#1E3A8A] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Administrator Profile Drawer */}
      <AdminDetailDrawer
        open={profileDrawerOpen}
        onOpenChange={setProfileDrawerOpen}
        title="Administrator profile"
        subtitle="Account identity, assigned role, and active session status"
      >
        <div className="space-y-5 text-[14px]">
          <div className="flex items-center gap-3.5 rounded-[12px] bg-[#F8FAFC] p-4 dark:bg-slate-800/70">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1E3A8A] text-[15px] font-semibold text-white">
              {session?.name?.slice(0, 2).toUpperCase() || 'AD'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold text-[#101828] dark:text-slate-100">
                {session?.name}
              </p>
              <p className="truncate text-[13px] text-[#667085] dark:text-slate-400">
                {session?.email}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-[12px] border border-[#E2E8F0] p-4 text-[13.5px] dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Assigned role</span>
              <span className="font-semibold text-[#101828] dark:text-slate-100">{role?.name}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Two-factor authentication</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D] dark:text-emerald-400">
                <ShieldCheck size={14} strokeWidth={1.75} />
                {session ? 'Verified' : 'Standard'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Permitted workspace sections</span>
              <span className="font-medium tabular-nums">{flatItems.length} modules</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Session state</span>
              <span className="font-medium text-[#15803D] dark:text-emerald-400">Active</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setProfileDrawerOpen(false)}>
              Close
            </Button>
            <Button variant="destructive" size="sm" onClick={requestLogout}>
              <LogOut size={15} strokeWidth={1.65} className="mr-1.5" />
              Log out
            </Button>
          </div>
        </div>
      </AdminDetailDrawer>

      {/* Logout Confirmation Dialog */}
      <SharedConfirmationDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Log out?"
        description="You will need to sign in again to access the management system."
        confirmLabel="Log out"
        tone="destructive"
        icon={LogOut}
        requireReason={false}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
