import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  ShieldBan,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import {
  adminPortalService,
  type AdminAuditLog,
} from './adminPortalService';
import {
  ALL_ADMIN_ACTIONS,
  ALL_ADMIN_MODULES,
  hasAdminPermission,
  type AdminAction,
  type AdminModuleId,
  type AdminRoleDefinition,
  type PermissionMatrix,
} from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import {
  AdminDataTable,
  AdminDetailDrawer,
  AdminErrorState,
  AdminStatusPill,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminModerationDialog,
  AdminSectionCard,
  AdminTabPanelContainer,
  AdminThreeDotMenu,
  formatDateTime,
  useAdminRole,
} from './AdminSharedComponents';

// -----------------------------------------------------------------------------
// 13. ROLES & PERMISSIONS (TEAM MEMBERS, ROLES, PERMISSION MATRIX)
// -----------------------------------------------------------------------------

const MODULE_GROUPS: Array<{ title: string; ids: AdminModuleId[] }> = [
  { title: 'Overview', ids: ['dashboard', 'analytics'] },
  {
    title: 'Marketplace Management',
    ids: ['users', 'providers', 'verifications', 'listings', 'bookings', 'reviews'],
  },
  { title: 'Finance', ids: ['transactions', 'wallets', 'referrals'] },
  {
    title: 'Operations & System',
    ids: ['support', 'notifications', 'reports', 'roles', 'audit_logs', 'settings'],
  },
];

export function AdminRolesPage() {
  const session = useAdminAuthStore((s) => s.session);
  const [refreshTick, setRefreshTick] = useState(0);
  const [tab, setTab] = usePersistedAdminTab<'team' | 'roles' | 'permissions'>('roles', 'team');
  const [selectedRole, setSelectedRole] = useState<AdminRoleDefinition | null>(null);
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<{
    id: string;
    name: string;
    nextStatus: 'active' | 'revoked';
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('role-operations-admin');
  const [invitePassword, setInvitePassword] = useState('RahiTeam@2026');

  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftPerms, setDraftPerms] = useState<PermissionMatrix | null>(null);
  const [matrixRoleId, setMatrixRoleId] = useState('role-operations-admin');

  const { roles, admins } = adminPortalService.listRolesAndAdmins(session);
  void refreshTick;

  const matrixRole = roles.find((r) => r.id === matrixRoleId) ?? roles[0]!;

  const openRoleEditor = (role: AdminRoleDefinition | null) => {
    setErrorMsg(null);
    setSelectedRole(role);
    if (role) {
      setDraftName(role.name);
      setDraftDesc(role.description);
      setDraftPerms(JSON.parse(JSON.stringify(role.permissions)) as PermissionMatrix);
    } else {
      setDraftName('');
      setDraftDesc('');
      const empty = {} as PermissionMatrix;
      for (const m of ALL_ADMIN_MODULES) empty[m.id] = [];
      empty.dashboard = ['view'];
      setDraftPerms(empty);
    }
    setRoleDrawerOpen(true);
  };

  const toggleMatrixPermission = (moduleId: AdminModuleId, action: AdminAction) => {
    if (!draftPerms) return;
    const current = draftPerms[moduleId] ?? [];
    const next = current.includes(action)
      ? current.filter((a) => a !== action)
      : [...current, action];
    setDraftPerms({ ...draftPerms, [moduleId]: next });
  };

  const commitRoleSave = () => {
    if (!draftPerms) return;
    setErrorMsg(null);
    try {
      adminPortalService.saveCustomRole(session, {
        id: selectedRole?.id,
        name: draftName || 'Custom Role',
        description: draftDesc || 'Custom delegated admin role',
        permissions: draftPerms,
      });
      setRoleDrawerOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save role.');
    }
  };

  const handleInviteAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      adminPortalService.inviteAdmin(session, {
        name: inviteName,
        email: inviteEmail,
        roleId: inviteRoleId,
        tempPassword: invitePassword,
      });
      setInviteName('');
      setInviteEmail('');
      setInviteOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to invite admin.');
    }
  };

  const handleAssignRole = (adminId: string, nextRoleId: string) => {
    setErrorMsg(null);
    try {
      adminPortalService.assignAdminRole(session, adminId, nextRoleId);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Role update blocked.');
    }
  };

  const handleToggleAdmin = (adminId: string, nextStatus: 'active' | 'revoked') => {
    setErrorMsg(null);
    try {
      adminPortalService.toggleAdminStatus(session, adminId, nextStatus);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Status change blocked.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-50">
            Roles &amp; Permissions
          </h1>
          <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
            Server-enforced access control for team members, roles, and module permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => openRoleEditor(null)}>
            <Plus size={15} className="mr-1.5" /> Create role
          </Button>
          <Button size="sm" onClick={() => { setErrorMsg(null); setInviteOpen(true); }}>
            <UserPlus size={15} className="mr-1.5" /> Invite admin
          </Button>
        </div>
      </div>

      {errorMsg && <AdminErrorState message={errorMsg} />}

      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => setTab(next as 'team' | 'roles' | 'permissions')}
        tabs={[
          { id: 'team', label: 'Team members' },
          { id: 'roles', label: 'Roles' },
          { id: 'permissions', label: 'Permissions' },
        ]}
      >

      {tab === 'team' && (
        <section className="adm-section-card">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="h-[40px] border-b border-[#EAECF0] text-[13px] font-medium text-[#667085] dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3 font-medium">Administrator</th>
                  <th className="px-3 py-2.5 font-medium">Role</th>
                  <th className="px-3 py-2.5 font-medium">2FA</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0] dark:divide-slate-800">
                {admins.map((adm) => (
                  <tr key={adm.id} className="h-[62px] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pl-4 pr-3">
                      <p className="font-medium text-[#101828] dark:text-slate-100">{adm.name}</p>
                      <p className="text-[12px] text-[#667085]">{adm.email}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        aria-label={`Role for ${adm.name}`}
                        value={adm.roleId}
                        onChange={(e) => handleAssignRole(adm.id, e.target.value)}
                        className="h-9 rounded-[8px] border border-[#EAECF0] bg-[#F6F7F9] px-2.5 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-800"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 text-[13px]">
                        <ShieldCheck
                          size={14}
                          className={adm.twoFactorEnabled ? 'text-[#15803D]' : 'text-[#94A3B8]'}
                        />
                        {adm.twoFactorEnabled ? 'Enabled' : 'Optional'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <AdminStatusPill status={adm.status} />
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right">
                      <AdminThreeDotMenu
                        label={`Actions for ${adm.name}`}
                        items={[
                          {
                            id: 'toggle',
                            label: adm.status === 'active' ? 'Revoke access' : 'Restore access',
                            icon: adm.status === 'active' ? ShieldBan : ShieldCheck,
                            destructive: adm.status === 'active',
                            onSelect: () =>
                              setToggleTarget({
                                id: adm.id,
                                name: adm.name,
                                nextStatus: adm.status === 'active' ? 'revoked' : 'active',
                              }),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'roles' && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => {
            const enabledModulesCount = ALL_ADMIN_MODULES.filter(
              (m) => (role.permissions[m.id]?.length ?? 0) > 0,
            ).length;
            const memberCount = admins.filter((a) => a.roleId === role.id).length;
            return (
              <div
                key={role.id}
                className="flex flex-col justify-between rounded-[12px] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#101828] dark:text-slate-100">
                      <KeyRound size={15} className="text-[#1E3A8A] dark:text-blue-400" />
                      {role.name}
                    </span>
                    <span className="text-[12px] text-[#667085]">
                      {memberCount} admins · {enabledModulesCount} modules
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#667085] dark:text-slate-400">
                    {role.description}
                  </p>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => openRoleEditor(role)}
                    className="text-[13px] font-medium text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                  >
                    Edit permission matrix →
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'permissions' && (
        <AdminSectionCard
          title="Permission matrix"
          subtitle="Grouped by operational area. Server-side guards enforce every action."
          action={
            <select
              aria-label="Inspect role matrix"
              value={matrixRole.id}
              onChange={(e) => setMatrixRoleId(e.target.value)}
              className="h-9 rounded-[8px] border border-[#EAECF0] bg-[#F6F7F9] px-3 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          }
        >
          <div className="space-y-5">
            {MODULE_GROUPS.map((grp) => (
              <div key={grp.title}>
                <p className="mb-2 text-[12px] font-medium uppercase tracking-wider text-[#667085]">
                  {grp.title}
                </p>
                <div className="overflow-x-auto rounded-[10px] border border-[#EAECF0] dark:border-slate-800">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="h-9 border-b border-[#EAECF0] bg-[#F6F7F9] text-[12px] font-medium text-[#667085] dark:border-slate-800 dark:bg-slate-800">
                        <th className="px-3 py-2 font-medium">Module</th>
                        {ALL_ADMIN_ACTIONS.map((a) => (
                          <th key={a} className="px-2 py-2 text-center font-medium capitalize">
                            {a.replace('_', ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0] dark:divide-slate-800">
                      {grp.ids.map((modId) => {
                        const mod = ALL_ADMIN_MODULES.find((m) => m.id === modId)!;
                        return (
                          <tr key={modId} className="h-10">
                            <td className="px-3 py-2 font-medium">{mod.label}</td>
                            {ALL_ADMIN_ACTIONS.map((act) => {
                              const allowed = matrixRole.permissions[modId]?.includes(act);
                              return (
                                <td key={act} className="px-2 py-2 text-center">
                                  <span
                                    className={cn(
                                      'inline-block h-2.5 w-2.5 rounded-full',
                                      allowed ? 'bg-[#15803D]' : 'bg-slate-200 dark:bg-slate-700',
                                    )}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </AdminSectionCard>
      )}
      </AdminTabPanelContainer>

      {/* Role Editor Drawer */}
      <AdminDetailDrawer
        open={roleDrawerOpen}
        onOpenChange={setRoleDrawerOpen}
        title={selectedRole ? `Edit Role — ${selectedRole.name}` : 'Create Custom Role'}
        subtitle="Changes require confirmation and are enforced server-side."
      >
        {draftPerms && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-[13px] font-medium">Role Name</label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                disabled={selectedRole?.isSystem}
                className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">Description</label>
              <input
                type="text"
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="overflow-x-auto rounded-[10px] border border-[#EAECF0] dark:border-slate-800">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-[#EAECF0] bg-[#F6F7F9] dark:border-slate-800 dark:bg-slate-800">
                  <tr>
                    <th className="p-2 font-medium">Module</th>
                    {ALL_ADMIN_ACTIONS.map((a) => (
                      <th key={a} className="p-1.5 text-center font-medium capitalize">
                        {a.slice(0, 4)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] dark:divide-slate-800">
                  {ALL_ADMIN_MODULES.map((mod) => (
                    <tr key={mod.id}>
                      <td className="p-2 font-medium">{mod.label}</td>
                      {ALL_ADMIN_ACTIONS.map((act) => (
                        <td key={act} className="p-1.5 text-center">
                          <input
                            type="checkbox"
                            checked={(draftPerms[mod.id] ?? []).includes(act)}
                            onChange={() => toggleMatrixPermission(mod.id, act)}
                            className="accent-[#1E3A8A]"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button variant="primary" size="md" fullWidth onClick={() => setConfirmSensitive(true)}>
              Review &amp; save permissions
            </Button>
          </div>
        )}
      </AdminDetailDrawer>

      <AdminModerationDialog
        open={confirmSensitive}
        onOpenChange={setConfirmSensitive}
        title="Confirm role permission update?"
        description="Permission updates alter administrator authority immediately and are audited."
        affectedEntity={draftName || selectedRole?.name}
        confirmLabel="Save permissions"
        showReasonInput={false}
        requireReason={false}
        onConfirm={async () => commitRoleSave()}
      />

      {toggleTarget && (
        <AdminModerationDialog
          open={Boolean(toggleTarget)}
          onOpenChange={(o) => !o && setToggleTarget(null)}
          title={
            toggleTarget.nextStatus === 'revoked'
              ? 'Revoke administrator access?'
              : 'Restore administrator access?'
          }
          description={
            toggleTarget.nextStatus === 'revoked'
              ? 'This operator will immediately lose access to all management routes.'
              : 'Restores workspace sign-in access under their assigned role.'
          }
          affectedEntity={toggleTarget.name}
          confirmLabel={
            toggleTarget.nextStatus === 'revoked' ? 'Revoke access' : 'Restore access'
          }
          tone={toggleTarget.nextStatus === 'revoked' ? 'destructive' : 'primary'}
          icon={toggleTarget.nextStatus === 'revoked' ? ShieldBan : ShieldCheck}
          requireReason={false}
          showReasonInput={false}
          onConfirm={async () => {
            handleToggleAdmin(toggleTarget.id, toggleTarget.nextStatus);
            setToggleTarget(null);
          }}
        />
      )}

      {/* Invite Admin Drawer */}
      <AdminDetailDrawer
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Invite Administrator"
        subtitle="Creates a role-scoped operator account."
      >
        <form onSubmit={handleInviteAdmin} className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] font-medium">Full Name</label>
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g., Priya Nair"
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium">Work Email</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="priya@rahi.in"
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium">Assigned Role</label>
            <select
              value={inviteRoleId}
              onChange={(e) => setInviteRoleId(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium">Temporary Password</label>
            <input
              type="text"
              required
              value={invitePassword}
              onChange={(e) => setInvitePassword(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 font-mono text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <Button type="submit" variant="primary" size="md" fullWidth>
            Create Admin Account
          </Button>
        </form>
      </AdminDetailDrawer>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 14. ACTIVITY LOGS WORKSPACE
// -----------------------------------------------------------------------------

export function AdminAuditLogsPage() {
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canExport = hasAdminPermission(role, 'audit_logs', 'export');

  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);
  const logs = useMemo(() => adminPortalService.listAuditLogs(session), [session]);

  const columns: AdminColumn<AdminAuditLog>[] = [
    {
      id: 'actor',
      header: 'Administrator',
      sortValue: (l) => l.adminName,
      cell: (l) => (
        <div>
          <p className="font-medium text-[#101828] dark:text-slate-100">{l.adminName}</p>
          <p className="text-[12px] text-[#667085]">{l.roleName}</p>
        </div>
      ),
    },
    {
      id: 'action',
      header: 'Event',
      sortValue: (l) => l.action,
      cell: (l) => {
        const clean = l.action.replace(/_/g, ' ').trim().toLowerCase();
        const formatted = clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : clean;
        return (
          <span className="text-[14px] font-medium text-[#101828] dark:text-slate-100">
            {formatted}
          </span>
        );
      },
    },
    {
      id: 'entity',
      header: 'Affected entity',
      sortValue: (l) => l.resourceLabel,
      cell: (l) => (
        <span title={l.resourceLabel} className="block max-w-[200px] truncate text-[13.5px]">
          {l.resourceLabel}
        </span>
      ),
    },
    {
      id: 'module',
      header: 'Module',
      sortValue: (l) => l.moduleId,
      cell: (l) => <span className="capitalize text-[#475569]">{l.moduleId.replace('_', ' ')}</span>,
    },
    {
      id: 'time',
      header: 'Date & time',
      sortValue: (l) => new Date(l.createdAt).getTime(),
      csvValue: (l) => formatDateTime(l.createdAt),
      cell: (l) => <span className="text-[13px] text-[#667085]">{formatDateTime(l.createdAt)}</span>,
    },
    {
      id: 'result',
      header: 'Result',
      sortValue: (l) => l.result,
      cell: (l) => <AdminStatusPill status={l.result} />,
    },
    {
      id: 'inspect',
      header: 'Actions',
      align: 'right',
      cell: (l) => (
        <AdminThreeDotMenu
          label={`Inspect log ${l.id}`}
          items={[
            {
              id: 'view',
              label: 'Inspect event diff',
              icon: Eye,
              onSelect: () => setSelectedLog(l),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
          Activity Logs
        </h1>
        <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
          Immutable chronological audit record with sensitive fields masked.
        </p>
      </div>

      <AdminDataTable
        rows={logs}
        columns={columns}
        searchPlaceholder="Search logs..."
        defaultSortColId="time"
        defaultSortDir="desc"
        exportFilename="rahi-audit-logs.csv"
        canExport={canExport}
        onRowClick={(l) => setSelectedLog(l)}
      />

      <AdminDetailDrawer
        open={Boolean(selectedLog)}
        onOpenChange={(o) => !o && setSelectedLog(null)}
        title={selectedLog?.action ?? 'Activity Details'}
        subtitle={selectedLog ? `${selectedLog.adminName} · ${formatDateTime(selectedLog.createdAt)}` : ''}
      >
        {selectedLog && (
          <div className="space-y-4 text-[13.5px]">
            <div className="rounded-[10px] bg-[#F6F7F9] p-4 space-y-2 dark:bg-slate-800/70">
              <div className="flex justify-between">
                <span className="text-[#667085]">Module</span>
                <span className="capitalize font-medium">{selectedLog.moduleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Entity</span>
                <span className="font-medium">{selectedLog.resourceLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Outcome</span>
                <AdminStatusPill status={selectedLog.result} />
              </div>
            </div>

            {selectedLog.previousValue && (
              <div>
                <p className="mb-1 text-[12px] font-medium text-[#667085]">Before</p>
                <div className="rounded-[8px] bg-[#FEF2F2] p-3 font-mono text-[12.5px] text-[#991B1B] dark:bg-rose-950/30 dark:text-rose-300">
                  {selectedLog.previousValue}
                </div>
              </div>
            )}

            {selectedLog.updatedValue && (
              <div>
                <p className="mb-1 text-[12px] font-medium text-[#667085]">After</p>
                <div className="rounded-[8px] bg-[#F0FDF4] p-3 font-mono text-[12.5px] text-[#15803D] dark:bg-emerald-950/30 dark:text-emerald-300">
                  {selectedLog.updatedValue}
                </div>
              </div>
            )}
          </div>
        )}
      </AdminDetailDrawer>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 15. CATEGORISED PLATFORM SETTINGS
// -----------------------------------------------------------------------------

type SettingsSectionId =
  | 'general'
  | 'platform'
  | 'pricing'
  | 'referrals'
  | 'verification'
  | 'notifications'
  | 'security'
  | 'integrations';

const SETTINGS_NAV: Array<{ id: SettingsSectionId; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'platform', label: 'Platform configuration' },
  { id: 'pricing', label: 'Commission management' },
  { id: 'referrals', label: 'Referral rules' },
  { id: 'verification', label: 'Verification requirements' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'security', label: 'Security' },
  { id: 'integrations', label: 'Integrations' },
];

export function AdminSettingsPage() {
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canEdit = hasAdminPermission(role, 'settings', 'edit');
  const initial = useMemo(() => adminPortalService.getSettings(session), [session]);
  const refInitial = useMemo(
    () => adminPortalService.getReferralsAdminData(session).config,
    [session],
  );

  const [section, setSection] = usePersistedAdminTab<SettingsSectionId>('settings', 'general');
  const [foodCommissionPct, setFoodCommissionPct] = useState(
    String(initial.commissionConfig?.food?.percentage ?? 10),
  );
  const [rideCommissionPct, setRideCommissionPct] = useState(
    String(initial.commissionConfig?.ride?.percentage ?? 12),
  );
  const [stayCommissionPct, setStayCommissionPct] = useState(
    String(initial.commissionConfig?.stay?.percentage ?? 8),
  );
  const [foodStatus, setFoodStatus] = useState<'active' | 'paused'>(
    initial.commissionConfig?.food?.status ?? 'active',
  );
  const [rideStatus, setRideStatus] = useState<'active' | 'paused'>(
    initial.commissionConfig?.ride?.status ?? 'active',
  );
  const [stayStatus, setStayStatus] = useState<'active' | 'paused'>(
    initial.commissionConfig?.stay?.status ?? 'active',
  );
  const [foodActivationDate, setFoodActivationDate] = useState(
    (initial.commissionConfig?.food?.activationDate ?? '2026-01-01').slice(0, 10),
  );
  const [rideActivationDate, setRideActivationDate] = useState(
    (initial.commissionConfig?.ride?.activationDate ?? '2026-01-01').slice(0, 10),
  );
  const [stayActivationDate, setStayActivationDate] = useState(
    (initial.commissionConfig?.stay?.activationDate ?? '2026-01-01').slice(0, 10),
  );
  const [policy, setPolicy] = useState(initial.cancellationPolicy);
  const [maintenance, setMaintenance] = useState(initial.maintenanceMode);
  const [rewardRupees, setRewardRupees] = useState(
    String(Math.round(refInitial.rewardAmountMinor / 100)),
  );
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pendingSection, setPendingSection] = useState<SettingsSectionId | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    adminPortalService.updateCommissionRuleAdmin(session, 'food', {
      percentage: Number(foodCommissionPct),
      activationDate: foodActivationDate,
      status: foodStatus,
    });
    adminPortalService.updateCommissionRuleAdmin(session, 'ride', {
      percentage: Number(rideCommissionPct),
      activationDate: rideActivationDate,
      status: rideStatus,
    });
    adminPortalService.updateCommissionRuleAdmin(session, 'stay', {
      percentage: Number(stayCommissionPct),
      activationDate: stayActivationDate,
      status: stayStatus,
    });
    adminPortalService.updateSettings(session, {
      foodCommissionPct: Number(foodCommissionPct),
      rideCommissionPct: Number(rideCommissionPct),
      stayCommissionPct: Number(stayCommissionPct),
      cancellationPolicy: policy,
      maintenanceMode: maintenance,
    });
    if (canEdit && Number(rewardRupees) > 0) {
      adminPortalService.updateReferralConfig(session, {
        ...refInitial,
        rewardAmountMinor: Number(rewardRupees) * 100,
      });
    }
    setDirty(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const switchSection = (next: SettingsSectionId) => {
    if (dirty && next !== section) {
      setPendingSection(next);
    } else {
      setSection(next);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
            Settings
          </h1>
          <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
            Organised workspace for marketplace pricing, rules, security, and integrations.
          </p>
        </div>
        {dirty && (
          <span className="text-[13px] font-medium text-[#B45309]">Unsaved changes</span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <nav aria-label="Settings sections" className="space-y-1 lg:col-span-3">
          {SETTINGS_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchSection(item.id)}
              className={cn(
                'flex h-9 w-full items-center rounded-[8px] px-3 text-left text-[13px] font-medium transition-colors cursor-pointer',
                section === item.id
                  ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300'
                  : 'text-[#475569] hover:bg-white hover:text-[#101828] dark:text-slate-300 dark:hover:bg-slate-900',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <form onSubmit={handleSave} className="lg:col-span-9">
          <AdminSectionCard>
            {section === 'general' && (
              <div className="space-y-4">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  General marketplace identity
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[14px]">
                  <div>
                    <p className="text-[12.5px] text-[#667085]">Platform</p>
                    <p className="mt-1 font-medium">Raahi — Share. Connect. Care.</p>
                  </div>
                  <div>
                    <p className="text-[12.5px] text-[#667085]">Currency &amp; region</p>
                    <p className="mt-1 font-medium">
                      {initial.appSettings.currency} ({initial.appSettings.defaultCountryCode})
                    </p>
                  </div>
                </div>
              </div>
            )}

            {section === 'platform' && (
              <div className="space-y-4">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  Platform configuration
                </h2>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">
                    Refund &amp; unlock policy notice
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canEdit}
                    value={policy}
                    onChange={(e) => {
                      setPolicy(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full rounded-[8px] border border-[#EAECF0] p-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <label className="flex items-center justify-between rounded-[10px] bg-[#F6F7F9] p-3.5 dark:bg-slate-800/70">
                  <div>
                    <p className="text-[14px] font-medium">Maintenance mode banner</p>
                    <p className="text-[12.5px] text-[#667085]">
                      Displays non-blocking maintenance banner across apps.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={maintenance}
                    onChange={(e) => {
                      setMaintenance(e.target.checked);
                      setDirty(true);
                    }}
                    className="h-4 w-4 accent-[#1E3A8A]"
                  />
                </label>
              </div>
            )}

            {section === 'pricing' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#101828] dark:text-slate-100">
                    Commission Management (Food, Ride &amp; Stay)
                  </h2>
                  <p className="mt-1 text-[13px] text-[#667085]">
                    Configure category commission percentages applied on top of service provider base prices. Changes affect new bookings only; existing bookings preserve their original pricing snapshot.
                  </p>
                </div>

                <div className="space-y-3">
                  {(
                    [
                      {
                        cat: 'food',
                        label: 'Food',
                        sampleBase: 70,
                        pct: foodCommissionPct,
                        setPct: setFoodCommissionPct,
                        date: foodActivationDate,
                        setDate: setFoodActivationDate,
                        status: foodStatus,
                        setStatus: setFoodStatus,
                      },
                      {
                        cat: 'ride',
                        label: 'Ride',
                        sampleBase: 300,
                        pct: rideCommissionPct,
                        setPct: setRideCommissionPct,
                        date: rideActivationDate,
                        setDate: setRideActivationDate,
                        status: rideStatus,
                        setStatus: setRideStatus,
                      },
                      {
                        cat: 'stay',
                        label: 'Stay',
                        sampleBase: 1000,
                        pct: stayCommissionPct,
                        setPct: setStayCommissionPct,
                        date: stayActivationDate,
                        setDate: setStayActivationDate,
                        status: stayStatus,
                        setStatus: setStayStatus,
                      },
                    ] as const
                  ).map((row) => {
                    const effectivePct = row.status === 'active' ? Math.max(0, Number(row.pct) || 0) : 0;
                    const feePreview = Math.round((row.sampleBase * effectivePct) / 100);
                    const totalPreview = row.sampleBase + feePreview;
                    return (
                      <div
                        key={row.cat}
                        className="rounded-[10px] border border-[#EAECF0] bg-[#F8FAFC] p-3.5 space-y-3 dark:border-slate-700 dark:bg-slate-800/60"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[#101828] dark:text-slate-100">
                            {row.label} Commission
                          </span>
                          <span className="text-[12.5px] text-[#475467] tabular-nums dark:text-slate-300">
                            Example: ₹{row.sampleBase} base + {effectivePct}% (₹{feePreview}) = ₹{totalPreview} customer price
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-[#475467]">
                              Commission %
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={50}
                              step={0.5}
                              disabled={!canEdit}
                              value={row.pct}
                              onChange={(e) => {
                                row.setPct(e.target.value);
                                setDirty(true);
                              }}
                              className="h-9 w-full rounded-[8px] border border-[#EAECF0] bg-white px-3 text-[14px] tabular-nums dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-[#475467]">
                              Activation date
                            </label>
                            <input
                              type="date"
                              disabled={!canEdit}
                              value={row.date}
                              onChange={(e) => {
                                row.setDate(e.target.value);
                                setDirty(true);
                              }}
                              className="h-9 w-full rounded-[8px] border border-[#EAECF0] bg-white px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-[#475467]">
                              Status
                            </label>
                            <select
                              disabled={!canEdit}
                              value={row.status}
                              onChange={(e) => {
                                row.setStatus(e.target.value as 'active' | 'paused');
                                setDirty(true);
                              }}
                              className="h-9 w-full rounded-[8px] border border-[#EAECF0] bg-white px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-900"
                            >
                              <option value="active">Active</option>
                              <option value="paused">Paused (0%)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {section === 'referrals' && (
              <div className="space-y-4">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  Referral reward defaults
                </h2>
                <div className="max-w-xs">
                  <label className="mb-1.5 block text-[13px] font-medium">
                    Referral reward amount (₹)
                  </label>
                  <input
                    type="number"
                    disabled={!canEdit}
                    value={rewardRupees}
                    onChange={(e) => {
                      setRewardRupees(e.target.value);
                      setDirty(true);
                    }}
                    className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            )}

            {section === 'verification' && (
              <div className="space-y-3">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  Verification requirements by category
                </h2>
                {(['food', 'ride', 'stay'] as const).map((cat) => (
                  <div key={cat} className="rounded-[10px] bg-[#F6F7F9] p-3.5 text-[13.5px] dark:bg-slate-800/70">
                    <p className="font-medium capitalize">{cat}</p>
                    <p className="mt-1 text-[#667085]">
                      {initial.appSettings.verificationRequirementsByCategory[cat].requiredDocTypes
                        .map((d) => d.replace(/_/g, ' '))
                        .join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {section === 'notifications' && (
              <div className="space-y-3">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  Notification channels
                </h2>
                <p className="text-[13.5px] text-[#667085]">
                  In-app alerts are active in the prototype. External SMS &amp; Firebase Cloud Messaging push require production credentials.
                </p>
              </div>
            )}

            {section === 'security' && (
              <div className="space-y-3">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  Security controls
                </h2>
                <p className="text-[13.5px] text-[#667085]">
                  Super Admin 2FA challenge and 5-attempt lockout rate-limiting are enforced by `adminPortalService`.
                </p>
              </div>
            )}

            {section === 'integrations' && (
              <div className="space-y-3">
                <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
                  External integrations status
                </h2>
                <div className="space-y-2.5 text-[13.5px]">
                  {[
                    'Aadhaar OTP / DigiLocker KYC API — Not connected (Prototype manual review)',
                    'Razorpay / UPI Payment Gateway — Simulated mock ledger only',
                    'WhatsApp Business & SMS Alerts — Not connected in preview',
                  ].map((line) => (
                    <div key={line} className="flex items-center gap-2 rounded-[8px] bg-[#F6F7F9] px-3.5 py-2.5 dark:bg-slate-800/70">
                      <Lock size={14} className="text-[#667085]" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {canEdit && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  {dirty && (
                    <>
                      <Button type="submit" variant="primary" size="sm">
                        Save changes
                      </Button>
                      <Button
                        type="button"
                        variant="tertiary"
                        size="sm"
                        onClick={() => setDirty(false)}
                      >
                        Discard
                      </Button>
                    </>
                  )}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setResetConfirmOpen(true)}
                >
                  <RotateCcw size={14} strokeWidth={1.65} className="mr-1.5" />
                  Reset configuration
                </Button>
              </div>
            )}
            {saved && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#15803D]">
                <CheckCircle2 size={15} /> Configuration saved
              </p>
            )}
          </AdminSectionCard>
        </form>
      </div>

      <AdminModerationDialog
        open={Boolean(pendingSection)}
        onOpenChange={(o) => !o && setPendingSection(null)}
        title="Discard unsaved settings?"
        description="You have unsaved configuration changes in this section."
        confirmLabel="Discard changes"
        tone="warning"
        requireReason={false}
        showReasonInput={false}
        onConfirm={async () => {
          setDirty(false);
          if (pendingSection) setSection(pendingSection);
          setPendingSection(null);
        }}
      />

      <AdminModerationDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset configuration?"
        description="Restores default commission rates (Food 10%, Ride 12%, Stay 8%), Referral reward (₹100), and policy defaults."
        confirmLabel="Reset configuration"
        tone="warning"
        icon={RotateCcw}
        requireReason={false}
        showReasonInput={false}
        onConfirm={async () => {
          setFoodCommissionPct('10');
          setRideCommissionPct('12');
          setStayCommissionPct('8');
          setFoodStatus('active');
          setRideStatus('active');
          setStayStatus('active');
          setRewardRupees('100');
          setMaintenance(false);
          adminPortalService.updateCommissionRuleAdmin(session, 'food', {
            percentage: 10,
            activationDate: '2026-01-01',
            status: 'active',
          });
          adminPortalService.updateCommissionRuleAdmin(session, 'ride', {
            percentage: 12,
            activationDate: '2026-01-01',
            status: 'active',
          });
          adminPortalService.updateCommissionRuleAdmin(session, 'stay', {
            percentage: 8,
            activationDate: '2026-01-01',
            status: 'active',
          });
          adminPortalService.updateSettings(session, {
            foodCommissionPct: 10,
            rideCommissionPct: 12,
            stayCommissionPct: 8,
            maintenanceMode: false,
          });
          setDirty(false);
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
        }}
      />
    </div>
  );
}

void useAdminRole;
