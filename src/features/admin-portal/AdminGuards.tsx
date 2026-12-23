import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { adminDb, adminPortalService } from './adminPortalService';
import { hasAdminPermission, type AdminAction, type AdminModuleId } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';

export function AdminRequireAuth() {
  const location = useLocation();
  const { session, logoutAdmin } = useAdminAuthStore();

  if (!session) {
    return <Navigate to="/admin-portal/login" state={{ from: location.pathname }} replace />;
  }

  if (Date.now() > session.expiresAt) {
    logoutAdmin('expired');
    return <Navigate to="/admin-portal/session-expired" replace />;
  }

  const db = adminDb.read();
  const admin = db.admins.find((a) => a.id === session.adminId);
  if (!admin || admin.status === 'locked') {
    return <Navigate to="/admin-portal/account-locked" replace />;
  }
  if (admin.status === 'revoked') {
    return <Navigate to="/admin-portal/access-denied" replace />;
  }

  return <Outlet />;
}

export function AdminRequirePermission({
  moduleId,
  action = 'view',
  children,
}: {
  moduleId: AdminModuleId;
  action?: AdminAction;
  children: ReactNode;
}) {
  const session = useAdminAuthStore((s) => s.session);
  const role = session ? adminPortalService.getRoleDefinition(session.roleId) : undefined;

  if (!hasAdminPermission(role, moduleId, action)) {
    return <Navigate to="/admin-portal/access-denied" replace />;
  }

  return <>{children}</>;
}
