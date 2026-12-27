import { beforeEach, describe, expect, it } from 'vitest';
import { adminDb, adminPortalService } from '@/features/admin-portal/adminPortalService';
import { DEFAULT_ADMIN_ROLES, hasAdminPermission } from '@/features/admin-portal/adminRbac';
import { mockDb } from '@/services/mock/mockDatabase';

describe('Raahi Admin Portal RBAC & Security Controls', () => {
  beforeEach(() => {
    adminDb.reset();
    mockDb.reset();
  });

  it('enforces 2FA challenge for Super Admin and issues valid session', async () => {
    const res = await adminPortalService.loginAdmin({
      email: 'admin@rahi.in',
      password: 'RahiAdmin@2026',
    });
    expect(res.status).toBe('two_factor_required');
    if (res.status !== 'two_factor_required') return;

    await expect(
      adminPortalService.verifyTwoFactor({
        adminId: res.adminId,
        code: '000000',
        rememberMe: false,
      }),
    ).rejects.toThrow(/INVALID_2FA/);

    const verified = await adminPortalService.verifyTwoFactor({
      adminId: res.adminId,
      code: '654321',
      rememberMe: true,
    });
    expect(verified.session.email).toBe('admin@rahi.in');
    expect(verified.role.name).toBe('Super Admin');
  });

  it('locks admin account after 5 consecutive failed sign-in attempts', async () => {
    for (let i = 0; i < 4; i++) {
      await expect(
        adminPortalService.loginAdmin({
          email: 'ops@rahi.in',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(/INVALID_CREDENTIALS/);
    }

    await expect(
      adminPortalService.loginAdmin({
        email: 'ops@rahi.in',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(/ACCOUNT_LOCKED/);

    // Even valid password fails while locked
    await expect(
      adminPortalService.loginAdmin({
        email: 'ops@rahi.in',
        password: 'RahiOps@2026',
      }),
    ).rejects.toThrow(/ACCOUNT_LOCKED/);

    adminPortalService.unlockDemoAdmin('ops@rahi.in');
    const unlocked = await adminPortalService.loginAdmin({
      email: 'ops@rahi.in',
      password: 'RahiOps@2026',
    });
    expect(unlocked.status).toBe('authenticated');
  });

  it('blocks unauthorized actions server-side and prevents last Super Admin removal', async () => {
    const analystLogin = await adminPortalService.loginAdmin({
      email: 'analyst@rahi.in',
      password: 'RahiAnalyst@2026',
    });
    expect(analystLogin.status).toBe('authenticated');
    if (analystLogin.status !== 'authenticated') return;

    const analystRole = DEFAULT_ADMIN_ROLES.find((r) => r.id === 'role-analyst');
    expect(hasAdminPermission(analystRole, 'analytics', 'view')).toBe(true);
    expect(hasAdminPermission(analystRole, 'wallets', 'view')).toBe(false);

    // Server-side permission enforcement rejects analyst trying to post wallet ledger
    expect(() =>
      adminPortalService.recordWalletAdjustmentLedger(analystLogin.session, {
        userId: 'usr-customer-1',
        amountRupees: 100,
        direction: 'credit',
        reason: 'Unauthorized test credit',
      }),
    ).toThrow(/FORBIDDEN/);

    // Super Admin cannot revoke or demote the sole remaining Super Admin
    const superStep1 = await adminPortalService.loginAdmin({
      email: 'admin@rahi.in',
      password: 'RahiAdmin@2026',
    });
    if (superStep1.status !== 'two_factor_required') return;
    const superVerified = await adminPortalService.verifyTwoFactor({
      adminId: superStep1.adminId,
      code: '654321',
      rememberMe: false,
    });

    expect(() =>
      adminPortalService.assignAdminRole(
        superVerified.session,
        'adm-1',
        'role-analyst',
      ),
    ).toThrow(/LAST_SUPER_ADMIN/);
  });

  it('records auditable wallet ledger adjustment and audit log entry', async () => {
    const finLogin = await adminPortalService.loginAdmin({
      email: 'finance@rahi.in',
      password: 'RahiFinance@2026',
    });
    expect(finLogin.status).toBe('authenticated');
    if (finLogin.status !== 'authenticated') return;

    const tx = adminPortalService.recordWalletAdjustmentLedger(finLogin.session, {
      userId: 'usr-customer-1',
      amountRupees: 150,
      direction: 'credit',
      reason: 'Compensation for delayed ride coordination',
    });
    expect(tx.amountMinor).toBe(15000);

    const logs = adminDb.read().auditLogs;
    expect(logs[0]?.action).toBe('WALLET_LEDGER_ENTRY');
    expect(logs[0]?.adminEmail).toBe('finance@rahi.in');
  });

  it('masks sensitive customer contact for Support Executive and enforces moderation audit trail', async () => {
    const supLogin = await adminPortalService.loginAdmin({
      email: 'ops@rahi.in',
      password: 'RahiOps@2026',
    });
    expect(supLogin.status).toBe('authenticated');
    if (supLogin.status !== 'authenticated') return;

    // Super Admin invites a Support Executive (users: ['view'] only, no edit/suspend)
    const saStep1 = await adminPortalService.loginAdmin({
      email: 'admin@rahi.in',
      password: 'RahiAdmin@2026',
    });
    if (saStep1.status !== 'two_factor_required') return;
    const saVerified = await adminPortalService.verifyTwoFactor({
      adminId: saStep1.adminId,
      code: '654321',
      rememberMe: false,
    });
    adminPortalService.inviteAdmin(saVerified.session, {
      name: 'Priya Nair',
      email: 'support@rahi.in',
      roleId: 'role-support-executive',
      tempPassword: 'RahiSupport@2026',
    });

    const supportExecLogin = await adminPortalService.loginAdmin({
      email: 'support@rahi.in',
      password: 'RahiSupport@2026',
    });
    expect(supportExecLogin.status).toBe('authenticated');
    if (supportExecLogin.status === 'authenticated') {
      const restrictedDetail = adminPortalService.getCustomerDetail(
        supportExecLogin.session,
        'usr-customer-1',
      );
      expect(restrictedDetail.canRevealContact).toBe(false);
      expect(restrictedDetail.customer.displayPhone).toContain('••••');
      expect(() =>
        adminPortalService.logCustomerContactAction(
          supportExecLogin.session,
          'usr-customer-1',
          'copy_phone',
        ),
      ).toThrow(/FORBIDDEN/);
    }

    // Operations Admin can suspend & reactivate while preserving transactions
    const beforeTxCount = adminPortalService.getCustomerDetail(
      supLogin.session,
      'usr-customer-1',
    ).walletSummary.transactions.length;

    adminPortalService.moderateCustomerAccount(supLogin.session, {
      userId: 'usr-customer-1',
      action: 'suspend',
      reason: 'Verifying duplicate phone activity',
      reviewDate: '2026-12-31',
    });
    const suspended = adminPortalService.getCustomerDetail(supLogin.session, 'usr-customer-1');
    expect(suspended.customer.status).toBe('suspended');
    expect(suspended.walletSummary.transactions.length).toBe(beforeTxCount);

    adminPortalService.moderateCustomerAccount(supLogin.session, {
      userId: 'usr-customer-1',
      action: 'reactivate',
      reason: 'Verification review cleared',
    });
    expect(
      adminPortalService.getCustomerDetail(supLogin.session, 'usr-customer-1').customer.status,
    ).toBe('active');
  });

  it('requires individual mandatory KYC docs verified before final KYC approval and separates listing unlock revenue', async () => {
    const opsLogin = await adminPortalService.loginAdmin({
      email: 'ops@rahi.in',
      password: 'RahiOps@2026',
    });
    expect(opsLogin.status).toBe('authenticated');
    if (opsLogin.status !== 'authenticated') return;

    // Cannot mark pending KYC request approved before reviewing each mandatory document
    expect(() =>
      adminPortalService.decideVerification(
        opsLogin.session,
        'ver-req-pending-1',
        'approved',
        'Premature approval attempt',
      ),
    ).toThrow(/INCOMPLETE_REQUIREMENTS/);

    adminPortalService.reviewVerificationDocument(opsLogin.session, {
      requestId: 'ver-req-pending-1',
      documentId: 'doc-p1',
      status: 'verified',
    });
    adminPortalService.reviewVerificationDocument(opsLogin.session, {
      requestId: 'ver-req-pending-1',
      documentId: 'doc-p2',
      status: 'verified',
    });
    adminPortalService.decideVerification(
      opsLogin.session,
      'ver-req-pending-1',
      'approved',
      'All food kitchen documents verified',
    );
    expect(
      adminPortalService.getVerificationDetail(opsLogin.session, 'ver-req-pending-1').request
        .status,
    ).toBe('approved');

    // Service listing metrics strictly track commission & listing plan revenue (lst-food-1 ₹110 * 10% = 1100)
    const listingDetail = adminPortalService.getListingDetail(opsLogin.session, 'lst-food-1');
    expect(listingDetail.metrics.getDetailsFeeMinor).toBe(1100);
    expect(listingDetail.metrics.platformEarningsMinor).toBeGreaterThan(0);

    // Super Admin can configure commission rates and release settlements
    const superStep1 = await adminPortalService.loginAdmin({
      email: 'admin@rahi.in',
      password: 'RahiAdmin@2026',
    });
    if (superStep1.status === 'two_factor_required') {
      const sv = await adminPortalService.verifyTwoFactor({
        adminId: superStep1.adminId,
        code: '654321',
        rememberMe: false,
      });
      adminPortalService.updateCommissionRuleAdmin(sv.session, 'food', {
        percentage: 14,
        activationDate: '2026-01-01',
        status: 'active',
      });
      expect(mockDb.read().appSettings.commissionConfig.food.percentage).toBe(14);
      adminPortalService.releaseSettlementAdmin(sv.session, 'bkg-food-1');
      expect(() => adminPortalService.releaseSettlementAdmin(sv.session, 'bkg-food-1')).toThrow(
        /ALREADY_SETTLED/i,
      );
    }

    adminPortalService.moderateProviderListing(
      opsLogin.session,
      'lst-food-1',
      'paused',
      'Temporary kitchen inventory pause',
    );
    expect(
      adminPortalService.getListingDetail(opsLogin.session, 'lst-food-1').listing.effectiveStatus,
    ).toBe('paused');
  });
});
