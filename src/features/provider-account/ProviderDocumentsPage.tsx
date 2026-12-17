import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, FileText, Lock, ShieldCheck, XCircle } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { formatDateTime } from '@/utils/format';

export function ProviderDocumentsPage() {
  const currentUser = useAuthStore((s) => s.currentUser);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const reqQuery = useQuery({
    queryKey: ['provider-verification-requests', provider?.id],
    queryFn: () => (provider ? rahiService.getVerificationRequestsForProvider(provider.id) : []),
    enabled: Boolean(provider),
  });

  const requests = reqQuery.data ?? [];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader variant="internal" title="My Documents" backTo="/provider/account" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {provider?.maskedGovtIdNumber && (
          <div className="flex items-center justify-between gap-3 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#ECFDF5] text-[#15803D]">
                <ShieldCheck size={22} />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-[#111827]">Government ID on file</p>
                <p className="text-[14px] text-[#475569]">
                  {provider.govtIdType?.toUpperCase() || 'ID'} · {provider.maskedGovtIdNumber}
                </p>
              </div>
            </div>
            <Lock size={17} className="text-[#475569]" />
          </div>
        )}

        {reqQuery.isLoading || providerQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : requests.length === 0 ? (
          <div className="rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)] space-y-3">
            <FileText size={28} className="mx-auto text-[#475569]" />
            <p className="text-[16px] font-semibold text-[#111827]">No documents submitted yet</p>
            <p className="text-[14px] text-[#475569]">
              Capture your ID and category verification papers using your camera.
            </p>
            <Link to="/provider/verification/identity" className="inline-block">
              <Button>Upload via Camera</Button>
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {requests.map((req) => (
              <li
                key={req.id}
                className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-semibold capitalize text-[#111827]">
                      {req.category} Verification
                    </p>
                    <p className="text-[14px] text-[#475569]">
                      Submitted {formatDateTime(req.submittedAt, 'dd MMM yyyy')}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] px-3 py-1 text-[14px] font-semibold capitalize text-[#111827]">
                    {req.status === 'approved' ? (
                      <CheckCircle2 size={14} className="text-[#15803D]" />
                    ) : req.status === 'rejected' ? (
                      <XCircle size={14} className="text-[#B91C1C]" />
                    ) : (
                      <Clock size={14} className="text-[#B45309]" />
                    )}
                    {req.status.replace('_', ' ')}
                  </span>
                </div>

                <ul className="divide-y divide-[#E5E7EB]">
                  {req.documents.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between py-2.5 text-[14px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText size={16} className="shrink-0 text-[#475569]" />
                        <span className="truncate font-medium text-[#111827]">{doc.label}</span>
                      </div>
                      <span className="shrink-0 text-[14px] font-semibold capitalize text-[#475569]">
                        {doc.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}

        <Link to="/provider/verification/identity" className="block">
          <Button variant="secondary" fullWidth>
            Update / Add Category Documents
          </Button>
        </Link>
      </div>
    </div>
  );
}
