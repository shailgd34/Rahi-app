import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';

export function RequireAuth() {
  const { isAuthenticated, currentUser } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}

export function RequireRole({ role }: { role: 'customer' | 'provider' }) {
  const { currentUser } = useAuthStore();

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  if (role === 'provider' && currentUser.activeRole !== 'provider') {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
