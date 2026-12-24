import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { RahiLogoMark } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { adminPortalService } from './adminPortalService';
import { SHOW_ADMIN_THEME_TOGGLE, useAdminAuthStore } from './useAdminAuthStore';
import { AdminErrorState } from './AdminPrimitives';

const IS_PROTOTYPE_ENV =
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_DISABLE_DEMO_ACCESS !==
  'true';

function GeometricBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18]"
    >
      {/* Subtle architectural line grid */}
      <g stroke="white" strokeOpacity="0.22" strokeWidth="1">
        <line x1="120" y1="0" x2="120" y2="900" />
        <line x1="280" y1="0" x2="280" y2="900" />
        <line x1="440" y1="0" x2="440" y2="900" />
        <line x1="600" y1="0" x2="600" y2="900" />
        <line x1="0" y1="180" x2="800" y2="180" />
        <line x1="0" y1="360" x2="800" y2="360" />
        <line x1="0" y1="540" x2="800" y2="540" />
        <line x1="0" y1="720" x2="800" y2="720" />
      </g>

      {/* Concentric geometric outline arcs */}
      <g className="rahi-admin-geo-float">
        <circle cx="660" cy="170" r="210" stroke="white" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="660" cy="170" r="320" stroke="white" strokeOpacity="0.18" strokeWidth="1" />
        <circle cx="660" cy="170" r="440" stroke="white" strokeOpacity="0.1" strokeWidth="1" />
      </g>

      {/* Diagonal engineering vectors */}
      <g className="rahi-admin-geo-shift">
        <path d="M-80 780 L520 180" stroke="white" strokeOpacity="0.22" strokeWidth="1" />
        <path d="M40 940 L680 300" stroke="white" strokeOpacity="0.16" strokeWidth="1" />
        <rect
          x="440"
          y="540"
          width="160"
          height="180"
          stroke="white"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

function AdminAuthShell({
  children,
  eyebrow = 'ADMIN WORKSPACE',
  title,
  subtitle,
}: {
  children: React.ReactNode;
  eyebrow?: string;
  title: string;
  subtitle: string;
}) {
  const storedTheme = useAdminAuthStore((s) => s.adminTheme);
  const adminTheme = SHOW_ADMIN_THEME_TOGGLE ? storedTheme : 'light';
  const reducedMotion = useReducedMotion();

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div
      data-theme={adminTheme}
      className={cn(
        'admin-portal-root min-h-dvh w-full bg-white text-[#101828] dark:bg-slate-950 dark:text-slate-100',
        adminTheme === 'dark' && 'dark',
      )}
    >
      <div className="grid min-h-dvh w-full grid-cols-1 md:grid-cols-2 lg:grid-cols-2">
        {/* Left Branding Panel (50% Desktop/Tablet, Hidden Mobile) */}
        <aside
          style={{
            background:
              'linear-gradient(145deg, #091434 0%, #172B73 52%, #1E1B4B 100%)',
          }}
          className="relative hidden flex-col justify-between overflow-hidden px-10 py-10 text-white md:flex lg:px-14 lg:py-12"
        >
          <GeometricBackdrop />

          {/* Top Left Brand Header */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0.2, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease }}
            className="relative z-10 flex items-center gap-3.5"
          >
            <RahiLogoMark tone="dark" className="h-10" ariaHidden />
            <div>
              <p className="font-heading text-[22px] font-semibold leading-none tracking-[-0.02em] text-white">
                Raahi
              </p>
              <p className="mt-1 text-[12.5px] font-medium tracking-wide text-blue-200/85">
                Management System
              </p>
            </div>
          </motion.div>

          {/* Center Editorial Hero Content with Staggered Framer Motion Text Reveal */}
          <div className="relative z-10 max-w-[540px] space-y-5">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0.2, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.04, ease }}
              className="text-[12px] font-semibold uppercase tracking-[0.18em] text-blue-200/90"
            >
              ONE UNIFIED PLATFORM
            </motion.p>

            <h1 className="font-heading text-[42px] font-semibold leading-[1.08] tracking-[-0.03em] text-white lg:text-[52px]">
              <motion.div
                initial={reducedMotion ? false : { opacity: 0.2, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.08, ease }}
              >
                Manage better.
              </motion.div>
              <motion.div
                initial={reducedMotion ? false : { opacity: 0.2, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.14, ease }}
              >
                Operate smarter.
              </motion.div>
            </h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0.2, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.18, ease }}
              className="max-w-[460px] text-[15.5px] leading-[1.6] text-blue-100/90"
            >
              Manage Food, Ride &amp; Stay services, partners and operations from one centralised workspace.
            </motion.p>
          </div>

          {/* Footer Copyright */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0.25, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.22, ease }}
            className="relative z-10 text-[13px] text-blue-200/75"
          >
            © 2026 Raahi. All rights reserved.
          </motion.div>
        </aside>

        {/* Right Authentication Panel (45% Desktop, Pure White, No Floating Card) */}
        <main className="flex min-h-dvh w-full flex-col items-center justify-center bg-white px-6 py-10 sm:px-10 dark:bg-slate-950">
          <div className="rahi-admin-fade-up w-full max-w-[400px]">
            {/* Compact Brand Header on Mobile Only */}
            <div className="mb-8 flex items-center gap-2.5 md:hidden">
              <RahiLogoMark tone="light" className="h-8 dark:hidden" ariaHidden />
              <RahiLogoMark tone="dark" className="hidden h-8 dark:block" ariaHidden />
              <div>
                <p className="font-heading text-[19px] font-semibold leading-none tracking-[-0.02em] text-[#0F172A] dark:text-white">
                  Raahi
                </p>
                <p className="mt-0.5 text-[11.5px] font-medium text-[#64748B] dark:text-slate-400">
                  Management System
                </p>
              </div>
            </div>

            {/* Auth Header */}
            <div className="mb-7 space-y-2">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A] dark:text-blue-400">
                {eyebrow}
              </p>
              <h2 className="font-heading text-[32px] font-semibold leading-[1.18] tracking-[-0.025em] text-[#0F172A] dark:text-slate-50">
                {title}
              </h2>
              <p className="text-[14.5px] leading-[1.55] text-[#64748B] dark:text-slate-400">
                {subtitle}
              </p>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

const DEMO_ADMIN_ACCOUNTS = [
  { label: 'Super Admin (2FA)', email: 'admin@rahi.in', pw: 'RahiAdmin@2026' },
  { label: 'Operations', email: 'ops@rahi.in', pw: 'RahiOps@2026' },
  { label: 'Finance', email: 'finance@rahi.in', pw: 'RahiFinance@2026' },
  { label: 'Verification', email: 'verify@rahi.in', pw: 'RahiVerify@2026' },
  { label: 'Analyst', email: 'analyst@rahi.in', pw: 'RahiAnalyst@2026' },
];

const INPUT_CLASS =
  'h-[50px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] transition-[border-color,box-shadow] duration-150 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { setSession, setPendingTwoFactor } = useAdminAuthStore();

  const [email, setEmail] = useState('admin@rahi.in');
  const [password, setPassword] = useState('RahiAdmin@2026');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [demoOpen, setDemoOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your work email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminPortalService.loginAdmin({ email, password, rememberMe });
      if (res.status === 'two_factor_required') {
        setPendingTwoFactor({
          adminId: res.adminId,
          email: res.email,
          rememberMe,
          requestedAt: Date.now(),
        });
        navigate('/admin-portal/two-factor');
        return;
      }
      setSession(res.session);
      navigate('/admin-portal/dashboard', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.startsWith('ACCOUNT_LOCKED')) {
        navigate('/admin-portal/account-locked');
        return;
      }
      if (msg.startsWith('ACCESS_DENIED')) {
        navigate('/admin-portal/access-denied');
        return;
      }
      setError(msg.replace(/^[A-Z0-9_]+:\s*/, ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      eyebrow="ADMIN WORKSPACE"
      title="Welcome back."
      subtitle="Sign in to your management workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AdminErrorState message={error} />}

        <div>
          <label
            htmlFor="admin-email"
            className="mb-1.5 block text-[14px] font-medium text-[#0F172A] dark:text-slate-200"
          >
            Work email
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@rahi.in"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="admin-password"
              className="text-[14px] font-medium text-[#0F172A] dark:text-slate-200"
            >
              Password
            </label>
            <Link
              to="/admin-portal/forgot-password"
              className="text-[13.5px] font-medium text-[#1E3A8A] hover:underline dark:text-blue-400"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="admin-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={cn(INPUT_CLASS, 'pr-11')}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[6px] p-1.5 text-[#64748B] transition-colors hover:text-[#0F172A] cursor-pointer dark:text-slate-400 dark:hover:text-white"
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-[14px] text-[#475569] dark:text-slate-300">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded-[4px] border-[#CBD5E1] accent-[#1E3A8A]"
          />
          <span>Remember me</span>
        </label>

        <div className="pt-1">
          <Button
            type="submit"
            fullWidth
            loading={loading}
            className="h-[50px] min-h-[50px] rounded-[8px] bg-[#1E3A8A] text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#172E6E]"
          >
            Sign in
          </Button>
        </div>

        <p className="pt-1 text-center text-[13px] text-[#64748B] dark:text-slate-400">
          Restricted to authorised personnel.
        </p>

        {/* Collapsible Prototype Demo Access */}
        {IS_PROTOTYPE_ENV && (
          <div className="border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDemoOpen((v) => !v)}
              aria-expanded={demoOpen}
              className="flex w-full items-center justify-between text-[13px] font-medium text-[#64748B] transition-colors hover:text-[#0F172A] cursor-pointer dark:text-slate-400 dark:hover:text-slate-200"
            >
              <span>Demo access</span>
              <ChevronDown
                size={15}
                className={cn('transition-transform duration-150', demoOpen && 'rotate-180')}
              />
            </button>

            {demoOpen && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {DEMO_ADMIN_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pw);
                      setError(null);
                    }}
                    className={cn(
                      'rounded-[8px] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer',
                      email === acc.email
                        ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                    )}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </form>
    </AdminAuthShell>
  );
}

export function AdminForgotPasswordPage() {
  const navigate = useNavigate();
  const setPendingResetEmail = useAdminAuthStore((s) => s.setPendingResetEmail);
  const [email, setEmail] = useState('admin@rahi.in');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminPortalService.requestPasswordReset(email);
      setPendingResetEmail(email.trim());
      navigate('/admin-portal/reset-password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      eyebrow="PASSWORD RECOVERY"
      title="Forgot password"
      subtitle="Enter your administrator email to reset your password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AdminErrorState message={error} />}
        <div>
          <label htmlFor="reset-email" className="mb-1.5 block text-[14px] font-medium">
            Work email
          </label>
          <input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={INPUT_CLASS}
          />
        </div>
        <Button
          type="submit"
          fullWidth
          loading={loading}
          className="h-[50px] min-h-[50px] rounded-[8px] text-[15px] font-semibold"
        >
          Send Reset Link
        </Button>
        <Link
          to="/admin-portal/login"
          className="inline-flex items-center gap-1.5 pt-1 text-[14px] font-medium text-[#1E3A8A] hover:underline dark:text-blue-400"
        >
          <ArrowLeft size={15} />
          Back to sign in
        </Link>
      </form>
    </AdminAuthShell>
  );
}

export function AdminResetPasswordPage() {
  const navigate = useNavigate();
  const pendingResetEmail = useAdminAuthStore((s) => s.pendingResetEmail);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    await adminPortalService.resetAdminPassword({
      email: pendingResetEmail || 'admin@rahi.in',
      newPassword,
    });
    setDone(true);
  };

  return (
    <AdminAuthShell
      eyebrow="PASSWORD RECOVERY"
      title="Reset password"
      subtitle={`Create a new password for ${pendingResetEmail || 'your admin account'}.`}
    >
      {done ? (
        <div className="space-y-4">
          <CheckCircle2 size={40} className="text-[#16A34A]" />
          <p className="text-[15px] font-semibold">Password updated successfully</p>
          <Button
            fullWidth
            onClick={() => navigate('/admin-portal/login')}
            className="h-[50px] min-h-[50px] rounded-[8px]"
          >
            Return to Sign In
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <AdminErrorState message={error} />}
          <div>
            <label htmlFor="new-pw" className="mb-1.5 block text-[14px] font-medium">
              New password
            </label>
            <input
              id="new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="confirm-pw" className="mb-1.5 block text-[14px] font-medium">
              Confirm password
            </label>
            <input
              id="confirm-pw"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
              className={INPUT_CLASS}
            />
          </div>
          <Button
            type="submit"
            fullWidth
            className="h-[50px] min-h-[50px] rounded-[8px] text-[15px] font-semibold"
          >
            Update Password
          </Button>
        </form>
      )}
    </AdminAuthShell>
  );
}

export function AdminTwoFactorPage() {
  const navigate = useNavigate();
  const { pendingTwoFactor, setSession } = useAdminAuthStore();
  const [code, setCode] = useState('654321');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pendingTwoFactor) {
    return (
      <AdminAuthShell
        eyebrow="SECURITY CHECK"
        title="Two-factor authentication"
        subtitle="Start from administrator sign in to verify a 2FA challenge."
      >
        <Button
          fullWidth
          onClick={() => navigate('/admin-portal/login')}
          className="h-[50px] min-h-[50px] rounded-[8px]"
        >
          Go to Admin Login
        </Button>
      </AdminAuthShell>
    );
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await adminPortalService.verifyTwoFactor({
        adminId: pendingTwoFactor.adminId,
        code,
        rememberMe: pendingTwoFactor.rememberMe,
      });
      setSession(res.session);
      navigate('/admin-portal/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message.replace(/^[A-Z0-9_]+:\s*/, '') : 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      eyebrow="TWO-FACTOR AUTHENTICATION"
      title="Verify identity."
      subtitle={`Enter the 6-digit authenticator code for ${pendingTwoFactor.email}. Demo code: 654321`}
    >
      <form onSubmit={handleVerify} className="space-y-4">
        {error && <AdminErrorState message={error} />}
        <div>
          <label htmlFor="admin-2fa" className="mb-1.5 block text-[14px] font-medium">
            Authenticator code
          </label>
          <div className="relative">
            <KeyRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              id="admin-2fa"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={cn(INPUT_CLASS, 'pl-10 pr-4 font-mono text-[18px] font-bold tracking-[0.25em]')}
            />
          </div>
        </div>
        <Button
          type="submit"
          fullWidth
          loading={loading}
          className="h-[50px] min-h-[50px] rounded-[8px] text-[15px] font-semibold"
        >
          Verify &amp; Enter Portal
        </Button>
        <Link
          to="/admin-portal/login"
          className="inline-flex items-center gap-1.5 pt-1 text-[13.5px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-400"
        >
          <ArrowLeft size={14} />
          Use different account
        </Link>
      </form>
    </AdminAuthShell>
  );
}

export function AdminSessionExpiredPage() {
  const navigate = useNavigate();
  return (
    <AdminAuthShell
      eyebrow="SESSION TIMEOUT"
      title="Session expired"
      subtitle="For security, inactive administrator sessions expire automatically."
    >
      <div className="space-y-5">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
          <Clock size={22} />
        </span>
        <p className="text-[14.5px] text-[#64748B] dark:text-slate-400">
          Please sign in again to continue managing Raahi operations.
        </p>
        <Button
          fullWidth
          onClick={() => navigate('/admin-portal/login', { replace: true })}
          className="h-[50px] min-h-[50px] rounded-[8px]"
        >
          Sign In Again
        </Button>
      </div>
    </AdminAuthShell>
  );
}

export function AdminAccessDeniedPage() {
  const navigate = useNavigate();
  const { session, logoutAdmin } = useAdminAuthStore();
  return (
    <AdminAuthShell
      eyebrow="AUTHORISATION ERROR"
      title="Access Denied (403)"
      subtitle="Your current administrator role does not include permission for that resource."
    >
      <div className="space-y-5">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626]">
          <ShieldAlert size={22} />
        </span>
        <p className="text-[14.5px] text-[#64748B] dark:text-slate-400">
          Contact a Super Admin to review your RBAC module permissions or sign in with an authorised account.
        </p>
        <div className="flex gap-2.5">
          {session && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate('/admin-portal/dashboard')}
              className="h-[48px] min-h-[48px] rounded-[8px]"
            >
              Dashboard
            </Button>
          )}
          <Button
            fullWidth
            onClick={() => {
              logoutAdmin();
              navigate('/admin-portal/login', { replace: true });
            }}
            className="h-[48px] min-h-[48px] rounded-[8px]"
          >
            Switch Account
          </Button>
        </div>
      </div>
    </AdminAuthShell>
  );
}

export function AdminAccountLockedPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(false);

  return (
    <AdminAuthShell
      eyebrow="ACCOUNT PROTECTION"
      title="Account Locked"
      subtitle="Repeated failed sign-in attempts triggered automatic rate-limit protection."
    >
      <div className="space-y-5">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626]">
          <Lock size={22} />
        </span>
        <p className="text-[14.5px] text-[#64748B] dark:text-slate-400">
          Wait 5 minutes or reset via your Super Admin. In the prototype environment you can reset the demo lock below.
        </p>
        {unlocked ? (
          <Button
            fullWidth
            onClick={() => navigate('/admin-portal/login', { replace: true })}
            className="h-[50px] min-h-[50px] rounded-[8px]"
          >
            Return to Sign In
          </Button>
        ) : (
          <div className="space-y-2.5">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                adminPortalService.unlockDemoAdmin('admin@rahi.in');
                setUnlocked(true);
              }}
              className="h-[48px] min-h-[48px] rounded-[8px]"
            >
              Reset Demo Lockout
            </Button>
            <Button
              fullWidth
              onClick={() => navigate('/admin-portal/login')}
              className="h-[48px] min-h-[48px] rounded-[8px]"
            >
              Back to Login
            </Button>
          </div>
        )}
      </div>
    </AdminAuthShell>
  );
}
