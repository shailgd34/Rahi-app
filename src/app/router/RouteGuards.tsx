import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { isProfileComplete } from '@/features/auth/profileCompleteness';

export function RequireAuth() {
  const { isAuthenticated, currentUser, intendedRole } = useAuthStore();
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;
  const inOnboardingRoute =
    location.pathname === '/complete-profile' || location.pathname === '/provider/register';

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/auth" state={{ from: fullPath }} replace />;
  }

  const isProviderFlow =
    currentUser.activeRole === 'provider' || intendedRole === 'provider';

  if (!isProfileComplete(currentUser) && !inOnboardingRoute) {
    return (
      <Navigate
        to={isProviderFlow ? '/provider/register' : '/complete-profile'}
        state={{ from: fullPath }}
        replace
      />
    );
  }

  if (
    currentUser.activeRole === 'provider' &&
    !currentUser.providerOnboardingCompleted &&
    !inOnboardingRoute &&
    !location.pathname.startsWith('/provider')
  ) {
    return <Navigate to="/provider/register" state={{ from: fullPath }} replace />;
  }

  return <Outlet />;
}

export function RequireRole({ role }: { role: 'customer' | 'provider' }) {
  const { isAuthenticated, currentUser, intendedRole } = useAuthStore();
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;
  const inOnboardingRoute =
    location.pathname === '/complete-profile' || location.pathname === '/provider/register';

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/auth" state={{ from: fullPath }} replace />;
  }

  const isProviderFlow =
    currentUser.activeRole === 'provider' || intendedRole === 'provider';

  if (!isProfileComplete(currentUser) && !inOnboardingRoute) {
    return (
      <Navigate
        to={isProviderFlow ? '/provider/register' : '/complete-profile'}
        state={{ from: fullPath }}
        replace
      />
    );
  }

  if (role === 'provider' && currentUser.activeRole !== 'provider') {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
