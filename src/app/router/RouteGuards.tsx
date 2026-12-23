import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { isProfileComplete } from '@/features/auth/profileCompleteness';

export function RequireAuth() {
  const { isAuthenticated, currentUser } = useAuthStore();
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/auth" state={{ from: fullPath }} replace />;
  }

  if (!isProfileComplete(currentUser) && location.pathname !== '/complete-profile') {
    return <Navigate to="/complete-profile" state={{ from: fullPath }} replace />;
  }

  return <Outlet />;
}

export function RequireRole({ role }: { role: 'customer' | 'provider' }) {
  const { isAuthenticated, currentUser } = useAuthStore();
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/auth" state={{ from: fullPath }} replace />;
  }

  if (!isProfileComplete(currentUser) && location.pathname !== '/complete-profile') {
    return <Navigate to="/complete-profile" state={{ from: fullPath }} replace />;
  }

  if (role === 'provider' && currentUser.activeRole !== 'provider') {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
