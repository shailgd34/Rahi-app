import { useState } from 'react';
import { KeyRound, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { adminPortalService } from './adminPortalService';
import {
  ALL_ADMIN_ACTIONS,
  ALL_ADMIN_MODULES,
  type AdminAction,
  type AdminModuleId,
  type AdminRoleDefinition,
  type PermissionMatrix,
} from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import {
  AdminDetailDrawer,
  AdminErrorState,
  AdminStatusPill,
} from './AdminPrimitives';

export function AdminRolesPage() {
  const session = useAdminAuthStore((s) => s.session);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedRole, setSelectedRole] = useState<AdminRoleDefinition | null>(null);
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Invite form
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('role-operations-admin');
  const [invitePassword, setInvitePassword] = useState('RahiTeam@2026');

  // Role edit form
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftPerms, setDraftPerms] = useState<PermissionMatrix | null>(null);

  const { roles, admins } = adminPortalService.listRolesAndAdmins(session);
  void refreshTick;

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

  const handleSaveRole = () => {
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
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-[24px] font-semibold text-[#0F172A] dark:text-slate-50">
            Roles &amp; Permissions (RBAC)
          </h1>
          <p className="text-[14px] font-normal text-[#64748B] dark:text-slate-400">
            Server-enforced permissions, invite-only team accounts, and Super Admin protection.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => openRoleEditor(null)}>
            <Plus size={15} />
            Create Custom Role
          </Button>
          <Button size="sm" onClick={() => { setErrorMsg(null); setInviteOpen(true); }}>
            <UserPlus size={15} />
            Invite Administrator
          </Button>
        </div>
      </div>

      {errorMsg && <AdminErrorState message={errorMsg} />}

      {/* Admin Team Table */}
      <section className="rounded-[12px] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        <div className="border-b border-[#F1F5F9] px-4 py-3.5 dark:border-slate-800">
          <h2 className="text-[16px] font-medium text-[#0F172A] dark:text-slate-100">
            Authorised Administrators
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="h-[40px] border-b border-[#F1F5F9] text-[13px] font-medium text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-2.5 font-medium">Administrator</th>
                <th className="px-4 py-2.5 font-medium">Role</th>
                <th className="px-4 py-2.5 font-medium">2FA</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {admins.map((adm) => (
                <tr key={adm.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0F172A] dark:text-slate-100">{adm.name}</p>
                    <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">{adm.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${adm.name}`}
                      value={adm.roleId}
                      onChange={(e) => handleAssignRole(adm.id, e.target.value)}
                      className="h-9 rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-2.5 text-[13px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium">
                      <ShieldCheck
                        size={14}
                        className={adm.twoFactorEnabled ? 'text-[#16A34A]' : 'text-[#94A3B8]'}
                      />
                      {adm.twoFactorEnabled ? 'Enabled' : 'Optional'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <AdminStatusPill status={adm.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {adm.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleAdmin(adm.id, 'revoked')}
                        className="rounded-[7px] border border-[#FECACA] px-2.5 py-1 text-[12px] font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer dark:border-rose-900 dark:hover:bg-rose-950/40"
                      >
                        Revoke Access
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleAdmin(adm.id, 'active')}
                        className="rounded-[7px] border border-[#BBF7D0] px-2.5 py-1 text-[12px] font-semibold text-[#15803D] hover:bg-emerald-50 cursor-pointer"
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Default & Custom Role Directory */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => {
          const enabledModulesCount = ALL_ADMIN_MODULES.filter(
            (m) => (role.permissions[m.id]?.length ?? 0) > 0,
          ).length;
          return (
            <div
              key={role.id}
              className="flex flex-col justify-between rounded-[12px] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)] dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#0F172A] dark:text-slate-100">
                    <KeyRound size={15} strokeWidth={1.6} className="text-[#1E3A8A] dark:text-blue-400" />
                    {role.name}
                  </span>
                  <span className="text-[12px] font-normal text-[#64748B] dark:text-slate-400">
                    {enabledModulesCount} modules
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-[19px] text-[#64748B] dark:text-slate-400">
                  {role.description}
                </p>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => openRoleEditor(role)}
                  className="text-[13px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                >
                  Inspect / Edit Permission Matrix →
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Permission Matrix Drawer */}
      <AdminDetailDrawer
        open={roleDrawerOpen}
        onOpenChange={setRoleDrawerOpen}
        title={selectedRole ? `Permissions: ${selectedRole.name}` : 'Create Custom Role'}
        subtitle="Configure module-level action matrix (protected against escalation)"
      >
        <div className="space-y-4">
          {errorMsg && <AdminErrorState message={errorMsg} />}

          <div>
            <label className="mb-1 block text-[13px] font-semibold">Role name</label>
            <input
              value={draftName}
              disabled={selectedRole?.id === 'role-super-admin'}
              onChange={(e) => setDraftName(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold">Description</label>
            <input
              value={draftDesc}
              disabled={selectedRole?.id === 'role-super-admin'}
              onChange={(e) => setDraftDesc(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {draftPerms && (
            <div className="overflow-x-auto rounded-[10px] border border-[#E2E8F0] dark:border-slate-700">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800">
                    <th className="px-3 py-2 font-semibold">Module</th>
                    {ALL_ADMIN_ACTIONS.map((act) => (
                      <th key={act} className="px-2 py-2 text-center font-semibold capitalize">
                        {act.replace('_', ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {ALL_ADMIN_MODULES.map((mod) => (
                    <tr key={mod.id}>
                      <td className="px-3 py-2 font-medium whitespace-nowrap">{mod.label}</td>
                      {ALL_ADMIN_ACTIONS.map((act) => {
                        const checked = draftPerms[mod.id]?.includes(act) ?? false;
                        return (
                          <td key={act} className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              disabled={selectedRole?.id === 'role-super-admin'}
                              checked={checked}
                              onChange={() => toggleMatrixPermission(mod.id, act)}
                              className={cn(
                                'h-4 w-4 accent-[#1E3A8A]',
                                selectedRole?.id !== 'role-super-admin' && 'cursor-pointer',
                              )}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedRole?.id !== 'role-super-admin' && (
            <Button fullWidth onClick={handleSaveRole}>
              Save Permission Matrix
            </Button>
          )}
        </div>
      </AdminDetailDrawer>

      {/* Invite Administrator Drawer */}
      <AdminDetailDrawer
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Invite Administrator"
        subtitle="Create an authorised team credential bound to an RBAC role."
      >
        <form onSubmit={handleInviteAdmin} className="space-y-4">
          {errorMsg && <AdminErrorState message={errorMsg} />}
          <div>
            <label className="mb-1 block text-[13px] font-semibold">Full Name</label>
            <input
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Ananya Iyer"
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold">Work Email</label>
            <input
              required
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="ananya@rahi.in"
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold">Assigned Role</label>
            <select
              value={inviteRoleId}
              onChange={(e) => setInviteRoleId(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold">Temporary Password (Prototype)</label>
            <input
              required
              minLength={8}
              value={invitePassword}
              onChange={(e) => setInvitePassword(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <Button type="submit" fullWidth>
            Create Authorised Account
          </Button>
        </form>
      </AdminDetailDrawer>
    </div>
  );
}
