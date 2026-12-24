import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  ExternalLink,
  IndianRupee,
  Laptop,
  Layers,
  LayoutDashboard,
  Moon,
  Search,
  Shield,
  ShieldCheck,
  Store,
  Sun,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminLoginPage } from './AdminAuthPages';
import { AdminRolesPage } from './AdminRolesPage';
import { AdminKpiCard } from './AdminPrimitives';
import { SHOW_ADMIN_THEME_TOGGLE, useAdminAuthStore } from './useAdminAuthStore';

const PREVIEW_SERIES = [
  { label: 'Mon', revenueRupees: 18400, commissionRupees: 2150, food: 54, ride: 36, stay: 22 },
  { label: 'Tue', revenueRupees: 21900, commissionRupees: 2490, food: 61, ride: 41, stay: 26 },
  { label: 'Wed', revenueRupees: 24600, commissionRupees: 2780, food: 68, ride: 46, stay: 31 },
  { label: 'Thu', revenueRupees: 23800, commissionRupees: 2610, food: 65, ride: 44, stay: 30 },
  { label: 'Fri', revenueRupees: 29400, commissionRupees: 3390, food: 82, ride: 52, stay: 34 },
  { label: 'Sat', revenueRupees: 34800, commissionRupees: 3920, food: 94, ride: 60, stay: 40 },
  { label: 'Sun', revenueRupees: 31500, commissionRupees: 3610, food: 88, ride: 55, stay: 39 },
];

/**
 * Interactive Laptop Hardware Mockup showcase wrapping the Raahi Admin Portal UI directly
 * inside an authentic 16:10 workstation bezel (instant render, zero iframe flash, live theme sync).
 */
export function AdminLaptopMockupPage() {
  const { session, adminTheme, toggleAdminTheme } = useAdminAuthStore();
  const activeTheme = SHOW_ADMIN_THEME_TOGGLE ? adminTheme : 'light';
  const [activeTab, setActiveTab] = useState<'dashboard' | 'login' | 'roles'>('dashboard');

  const directTarget =
    activeTab === 'login'
      ? '/admin-portal/login'
      : activeTab === 'roles'
        ? '/admin-portal/roles'
        : '/admin-portal/dashboard';

  return (
    <div
      className={cn(
        'min-h-screen w-full transition-colors',
        activeTheme === 'dark'
          ? 'bg-[#070B14] text-slate-100'
          : 'bg-[#EEF2F6] text-[#0F172A]',
      )}
    >
      {/* Top Showcase Bar */}
      <header
        className={cn(
          'border-b px-5 py-3.5',
          activeTheme === 'dark'
            ? 'border-slate-800 bg-slate-900/80 backdrop-blur'
            : 'border-[#E2E8F0] bg-white/90 backdrop-blur',
        )}
      >
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Mobile App
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#1E3A8A] text-white">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold leading-tight">
                  Raahi Admin Portal — Desktop Workstation Preview
                </p>
                <p className="text-[11.5px] text-[#64748B] dark:text-slate-400">
                  Interactive enterprise console · Light &amp; Dark mode · Recharts Analytics &amp; RBAC
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Showcase Tab Switcher */}
            <div className="inline-flex rounded-[9px] border border-[#E2E8F0] bg-[#F6F7FA] p-1 dark:border-slate-700 dark:bg-slate-800">
              {[
                { id: 'dashboard' as const, label: 'Dashboard' },
                { id: 'login' as const, label: 'Auth Split-View' },
                { id: 'roles' as const, label: 'Roles & RBAC' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'rounded-[7px] px-2.5 py-1 text-[12px] font-semibold transition-colors cursor-pointer',
                    activeTab === tab.id
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {SHOW_ADMIN_THEME_TOGGLE && (
              <button
                type="button"
                onClick={toggleAdminTheme}
                className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {adminTheme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" /> Light Theme
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#1E3A8A]" /> Dark Theme
                  </>
                )}
              </button>
            )}

            <Link to={directTarget}>
              <Button variant="primary" size="sm">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open Full Admin Panel
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Realistic Laptop Hardware Frame */}
      <main className="mx-auto flex max-w-[1260px] flex-col items-center justify-center px-4 py-7 sm:px-8">
        {/* Lid / Screen Bezel */}
        <div className="relative w-full max-w-[1160px] overflow-hidden rounded-t-[22px] border-[10px] border-[#1A1F2E] bg-[#0F172A] shadow-[0_32px_70px_-15px_rgba(15,23,42,0.45)] ring-1 ring-white/10">
          {/* Browser / Window Top Chrome */}
          <div className="flex h-7 items-center justify-between border-b border-slate-800/80 bg-[#141926] px-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/90" />
            </div>
            <div className="flex items-center gap-2 rounded-full bg-slate-800/90 px-3 py-0.5 text-[11px] font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              https://admin.rahi.in{directTarget}
            </div>
            <Laptop className="h-3.5 w-3.5 text-slate-500" />
          </div>

          {/* Live Admin Screen Inside Laptop */}
          <div
            data-theme={activeTheme}
            className={cn(
              'admin-portal-root h-[680px] w-full overflow-y-auto',
              activeTheme === 'dark'
                ? 'dark bg-[#0B1120] text-slate-100'
                : 'bg-[#F6F7FA] text-[#0F172A]',
            )}
          >
            {activeTab === 'login' ? (
              <AdminLoginPage />
            ) : (
              <div className="flex min-h-full">
                {/* Embedded Workstation Sidebar */}
                <aside className="hidden w-[210px] shrink-0 flex-col border-r border-[#E2E8F0] bg-white p-3 md:flex dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center gap-2 px-1.5 py-1">
                    <BrandLogo variant="icon-only" size="sm" />
                    <div>
                      <p className="font-heading text-[14.5px] font-semibold leading-tight">Raahi Admin</p>
                      <p className="text-[10.5px] text-[#64748B]">Control Console</p>
                    </div>
                  </div>
                  <div className="space-y-1 text-[12.5px] font-semibold">
                    {[
                      { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
                      { id: 'roles' as const, label: 'Roles & RBAC', icon: Shield },
                    ].map((nav) => {
                      const NavIcon = nav.icon;
                      return (
                        <button
                          key={nav.id}
                          type="button"
                          onClick={() => setActiveTab(nav.id)}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left transition-colors cursor-pointer',
                            activeTab === nav.id
                              ? 'bg-[#1E3A8A] text-white'
                              : 'text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                          )}
                        >
                          <NavIcon className="h-4 w-4" />
                          <span>{nav.label}</span>
                        </button>
                      );
                    })}
                    <Link
                      to="/admin-portal/verifications"
                      className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <ShieldCheck className="h-4 w-4" /> Verifications
                    </Link>
                    <Link
                      to="/admin-portal/wallets"
                      className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <IndianRupee className="h-4 w-4" /> Wallets &amp; Payouts
                    </Link>
                  </div>
                </aside>

                {/* Embedded Workstation Main */}
                <div className="flex flex-1 flex-col min-w-0">
                  <div className="flex h-13 items-center justify-between border-b border-[#E2E8F0] bg-white px-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#64748B]">
                      <span>Raahi Admin</span>
                      <span>›</span>
                      <span className="text-[#0F172A] dark:text-white">
                        {activeTab === 'dashboard' ? 'Dashboard' : 'Roles & Permissions'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="hidden items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-2.5 py-1 text-[11.5px] text-[#64748B] sm:inline-flex dark:border-slate-700 dark:bg-slate-800">
                        <Search className="h-3.5 w-3.5" /> Search portal…
                      </span>
                      <Bell className="h-4 w-4 text-[#64748B]" />
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300">
                        {session ? session.name : 'Preview Mode'}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    {session ? (
                      activeTab === 'dashboard' ? (
                        <AdminDashboardPage />
                      ) : (
                        <AdminRolesPage />
                      )
                    ) : activeTab === 'roles' ? (
                      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
                        <Shield className="mx-auto h-9 w-9 text-[#1E3A8A]" />
                        <h3 className="mt-2 text-[17px] font-semibold">Roles &amp; Permissions Matrix Protected</h3>
                        <p className="mt-1 text-[13.5px] text-[#64748B]">
                          Sign in on the Auth tab or open the full portal to manage the 7 RBAC roles and 17-module permission matrix.
                        </p>
                        <div className="mt-4 flex justify-center gap-2">
                          <Button variant="primary" size="sm" onClick={() => setActiveTab('login')}>
                            Go to Admin Sign In
                          </Button>
                        </div>
                      </div>
                    ) : (
                      /* Safe Read-Only Showcase Dashboard when unauthenticated (does not bypass RBAC) */
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-[20px] font-semibold">Marketplace Operations Pulse</h2>
                            <p className="text-[12.5px] text-[#64748B]">
                              Workstation preview · Sign in via Auth Split-View to execute audited actions
                            </p>
                          </div>
                          <Link to="/admin-portal/login">
                            <Button variant="primary" size="sm">Sign In for Live Control</Button>
                          </Link>
                        </div>

                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                          <AdminKpiCard
                            title="Total users"
                            value={1842}
                            changePct={12.4}
                            icon={Users}
                            accentHex="#1E3A8A"
                            sparklineData={[42, 48, 45, 56, 61, 69, 76]}
                          />
                          <AdminKpiCard
                            title="Service providers"
                            value={412}
                            changePct={8.1}
                            icon={Store}
                            accentHex="#06B6D4"
                            sparklineData={[18, 21, 20, 24, 27, 30, 34]}
                          />
                          <AdminKpiCard
                            title="Active listings"
                            value={651}
                            changePct={6.8}
                            icon={Layers}
                            accentHex="#7C3AED"
                            sparklineData={[55, 58, 60, 62, 65, 69, 74]}
                          />
                          <AdminKpiCard
                            title="Platform revenue"
                            value={28488}
                            prefix="₹"
                            changePct={15.2}
                            icon={IndianRupee}
                            accentHex="#16A34A"
                            sparklineData={[22, 27, 25, 31, 36, 42, 48]}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                            <p className="mb-2 text-[14px] font-semibold">Revenue &amp; Commission Trend</p>
                            <div className="h-[190px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={PREVIEW_SERIES}>
                                  <defs>
                                    <linearGradient id="laptopRev" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.35} />
                                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.03} />
                                    </linearGradient>
                                  </defs>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" strokeOpacity={0.5} vertical={false} />
                                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Tooltip />
                                  <Area
                                    type="monotone"
                                    dataKey="revenueRupees"
                                    stroke="#1E3A8A"
                                    strokeWidth={2.5}
                                    fill="url(#laptopRev)"
                                    isAnimationActive={false}
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                            <p className="mb-2 text-[14px] font-semibold">Food · Ride · Stay Bookings</p>
                            <div className="h-[190px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={PREVIEW_SERIES}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" strokeOpacity={0.5} vertical={false} />
                                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Tooltip />
                                  <Bar dataKey="food" fill="#1E3A8A" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                                  <Bar dataKey="ride" fill="#7C3AED" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                                  <Bar dataKey="stay" fill="#EC4899" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Metallic Hinge + Laptop Base Deck */}
        <div className="relative h-5 w-[104%] max-w-[1210px] rounded-b-[14px] bg-gradient-to-b from-[#CBD5E1] via-[#94A3B8] to-[#64748B] shadow-[0_14px_28px_-8px_rgba(15,23,42,0.35)] dark:from-slate-600 dark:via-slate-700 dark:to-slate-800">
          <div className="mx-auto h-1.5 w-28 rounded-b-md bg-slate-700/40 dark:bg-slate-900/60" />
        </div>

        {/* Direct Links Bar below Laptop */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[13px]">
          <span className="text-[#64748B] dark:text-slate-400">
            Direct Admin Portal Links:
          </span>
          <Link
            to="/admin-portal/login"
            className="font-semibold text-[#1E3A8A] underline-offset-4 hover:underline dark:text-blue-400"
          >
            /admin-portal/login
          </Link>
          <span className="text-[#CBD5E1]">·</span>
          <Link
            to="/admin-portal/dashboard"
            className="font-semibold text-[#1E3A8A] underline-offset-4 hover:underline dark:text-blue-400"
          >
            /admin-portal/dashboard
          </Link>
          <span className="text-[#CBD5E1]">·</span>
          <Link
            to="/admin-portal/roles"
            className="font-semibold text-[#1E3A8A] underline-offset-4 hover:underline dark:text-blue-400"
          >
            /admin-portal/roles
          </Link>
          <span className="text-[#CBD5E1]">·</span>
          <Link
            to="/admin-portal/audit-logs"
            className="font-semibold text-[#1E3A8A] underline-offset-4 hover:underline dark:text-blue-400"
          >
            /admin-portal/audit-logs
          </Link>
        </div>
      </main>
    </div>
  );
}
