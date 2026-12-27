export type AdminModuleId =
  | 'dashboard'
  | 'analytics'
  | 'users'
  | 'providers'
  | 'verifications'
  | 'listings'
  | 'bookings'
  | 'reviews'
  | 'transactions'
  | 'wallets'
  | 'referrals'
  | 'support'
  | 'notifications'
  | 'reports'
  | 'roles'
  | 'audit_logs'
  | 'settings';

export type AdminAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'approve'
  | 'suspend'
  | 'refund'
  | 'export'
  | 'manage_roles';

export type PermissionMatrix = Record<AdminModuleId, AdminAction[]>;

export interface AdminRoleDefinition {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: PermissionMatrix;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  roleId: string;
  status: 'active' | 'locked' | 'invited' | 'revoked';
  twoFactorEnabled: boolean;
  lastActiveAt: string;
  createdAt: string;
  /** Demo credential password stored strictly for local prototype login verification */
  demoPassword: string;
}

export const ALL_ADMIN_MODULES: Array<{ id: AdminModuleId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'users', label: 'Users' },
  { id: 'providers', label: 'Service Providers' },
  { id: 'verifications', label: 'Verifications' },
  { id: 'listings', label: 'Service Listings' },
  { id: 'bookings', label: 'Bookings & Settlements' },
  { id: 'reviews', label: 'Reviews & Ratings' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'wallets', label: 'Wallets & Payouts' },
  { id: 'referrals', label: 'Referrals & Rewards' },
  { id: 'support', label: 'Support & Disputes' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'reports', label: 'Reports & Moderation' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'audit_logs', label: 'Activity Logs' },
  { id: 'settings', label: 'Settings' },
];

export const ALL_ADMIN_ACTIONS: AdminAction[] = [
  'view',
  'create',
  'edit',
  'approve',
  'suspend',
  'refund',
  'export',
  'manage_roles',
];

function buildEmptyPermissions(): PermissionMatrix {
  return {
    dashboard: [],
    analytics: [],
    users: [],
    providers: [],
    verifications: [],
    listings: [],
    bookings: [],
    reviews: [],
    transactions: [],
    wallets: [],
    referrals: [],
    support: [],
    notifications: [],
    reports: [],
    roles: [],
    audit_logs: [],
    settings: [],
  };
}

function fullModuleActions(): AdminAction[] {
  return [...ALL_ADMIN_ACTIONS];
}

export const DEFAULT_ADMIN_ROLES: AdminRoleDefinition[] = [
  {
    id: 'role-super-admin',
    name: 'Super Admin',
    description: 'Full unrestricted authority across all marketplace, finance, security, and team settings.',
    isSystem: true,
    permissions: {
      dashboard: fullModuleActions(),
      analytics: fullModuleActions(),
      users: fullModuleActions(),
      providers: fullModuleActions(),
      verifications: fullModuleActions(),
      listings: fullModuleActions(),
      bookings: fullModuleActions(),
      reviews: fullModuleActions(),
      transactions: fullModuleActions(),
      wallets: fullModuleActions(),
      referrals: fullModuleActions(),
      support: fullModuleActions(),
      notifications: fullModuleActions(),
      reports: fullModuleActions(),
      roles: fullModuleActions(),
      audit_logs: ['view', 'export'],
      settings: fullModuleActions(),
    },
  },
  {
    id: 'role-operations-admin',
    name: 'Operations Admin',
    description: 'Manages users, providers, verifications, listings, bookings, notifications, and support.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view', 'export'],
      analytics: ['view', 'export'],
      users: ['view', 'edit', 'suspend', 'export'],
      providers: ['view', 'edit', 'approve', 'suspend', 'export'],
      verifications: ['view', 'approve', 'edit', 'export'],
      listings: ['view', 'edit', 'approve', 'suspend', 'export'],
      bookings: ['view', 'edit', 'export'],
      reviews: ['view', 'edit', 'suspend'],
      support: ['view', 'create', 'edit'],
      notifications: ['view', 'create'],
      reports: ['view', 'approve', 'edit'],
      audit_logs: ['view'],
    },
  },
  {
    id: 'role-finance-admin',
    name: 'Finance Admin',
    description: 'Oversees transactions, payouts, refunds, referral rewards, and financial reports.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view', 'export'],
      analytics: ['view', 'export'],
      bookings: ['view', 'refund', 'export'],
      transactions: ['view', 'refund', 'export'],
      wallets: ['view', 'approve', 'refund', 'export'],
      referrals: ['view', 'edit', 'approve', 'export'],
      audit_logs: ['view', 'export'],
    },
  },
  {
    id: 'role-verification-officer',
    name: 'Verification Officer',
    description: 'Reviews identity documents, licences, and vehicle registrations for partner onboarding.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view'],
      providers: ['view', 'approve'],
      verifications: ['view', 'approve', 'edit'],
      listings: ['view', 'approve'],
      audit_logs: ['view'],
    },
  },
  {
    id: 'role-support-executive',
    name: 'Support Executive',
    description: 'Handles user support tickets, disputes, booking inquiries, and targeted alerts.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view'],
      users: ['view'],
      providers: ['view'],
      bookings: ['view', 'edit'],
      support: ['view', 'create', 'edit'],
      notifications: ['view', 'create'],
      reports: ['view', 'edit'],
    },
  },
  {
    id: 'role-content-moderator',
    name: 'Content Moderator',
    description: 'Moderates Food, Ride, and Stay listings, reviews, and flagged safety reports.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view'],
      listings: ['view', 'approve', 'suspend'],
      reviews: ['view', 'edit', 'suspend'],
      reports: ['view', 'approve', 'edit'],
    },
  },
  {
    id: 'role-analyst',
    name: 'Analyst',
    description: 'Read-only analytics, KPI reporting, and CSV export permissions across modules.',
    isSystem: true,
    permissions: {
      ...buildEmptyPermissions(),
      dashboard: ['view', 'export'],
      analytics: ['view', 'export'],
      transactions: ['view', 'export'],
      bookings: ['view', 'export'],
      referrals: ['view', 'export'],
    },
  },
];

export interface SidebarNavItem {
  moduleId: AdminModuleId;
  label: string;
  path: string;
}

export interface SidebarSectionGroup {
  section: 'Overview' | 'Management' | 'Finance' | 'Operations' | 'Administration';
  items: SidebarNavItem[];
}

export const ADMIN_SIDEBAR_GROUPS: SidebarSectionGroup[] = [
  {
    section: 'Overview',
    items: [
      { moduleId: 'dashboard', label: 'Dashboard', path: '/admin-portal/dashboard' },
      { moduleId: 'analytics', label: 'Analytics', path: '/admin-portal/analytics' },
    ],
  },
  {
    section: 'Management',
    items: [
      { moduleId: 'users', label: 'Customers', path: '/admin-portal/users' },
      { moduleId: 'providers', label: 'Service providers', path: '/admin-portal/providers' },
      { moduleId: 'verifications', label: 'Verifications', path: '/admin-portal/verifications' },
      { moduleId: 'listings', label: 'Service listings', path: '/admin-portal/listings' },
      { moduleId: 'bookings', label: 'Bookings & Settlements', path: '/admin-portal/bookings' },
      { moduleId: 'reviews', label: 'Reviews & Ratings', path: '/admin-portal/reviews' },
    ],
  },
  {
    section: 'Finance',
    items: [
      { moduleId: 'transactions', label: 'Transactions', path: '/admin-portal/transactions' },
      { moduleId: 'wallets', label: 'Wallets & Payouts', path: '/admin-portal/wallets' },
      { moduleId: 'referrals', label: 'Referrals & Rewards', path: '/admin-portal/referrals' },
    ],
  },
  {
    section: 'Operations',
    items: [
      { moduleId: 'support', label: 'Support & Disputes', path: '/admin-portal/support' },
      { moduleId: 'notifications', label: 'Notifications', path: '/admin-portal/notifications' },
      { moduleId: 'reports', label: 'Reports & Moderation', path: '/admin-portal/reports' },
    ],
  },
  {
    section: 'Administration',
    items: [
      { moduleId: 'roles', label: 'Roles & Permissions', path: '/admin-portal/roles' },
      { moduleId: 'audit_logs', label: 'Activity Logs', path: '/admin-portal/audit-logs' },
      { moduleId: 'settings', label: 'Settings', path: '/admin-portal/settings' },
    ],
  },
];

export function hasAdminPermission(
  role: AdminRoleDefinition | undefined,
  moduleId: AdminModuleId,
  action: AdminAction = 'view',
): boolean {
  if (!role) return false;
  const actions = role.permissions[moduleId];
  return Array.isArray(actions) && actions.includes(action);
}

/** Ensures an administrator cannot create/modify a role with permissions they do not hold */
export function isWithinCallerAuthority(
  callerRole: AdminRoleDefinition,
  targetPermissions: PermissionMatrix,
): boolean {
  for (const mod of ALL_ADMIN_MODULES) {
    const requested = targetPermissions[mod.id] ?? [];
    const allowed = callerRole.permissions[mod.id] ?? [];
    for (const act of requested) {
      if (!allowed.includes(act)) return false;
    }
  }
  return true;
}
