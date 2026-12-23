import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import { AccountPageHeader } from './AccountPageHeader';
import { BrandLogo } from '@/components/shared/BrandLogo';

export function TermsPrivacyPage() {
  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Terms & Privacy" />

      <div className="mx-auto max-w-2xl px-4 pt-5">
        <article className="rounded-[16px] bg-white p-5 shadow-[var(--rahi-shadow-card)] space-y-5 text-[14px] leading-[22px] text-[#374151]">
          <section className="space-y-1.5">
            <h2 className="text-[17px] font-bold text-[#111827]">Terms of Use</h2>
            <p>
              Rahi connects local community members across Food, Travel, and Stay listings. Listings are shared directly by neighbours and independent hosts.
            </p>
          </section>

          <section className="space-y-1.5 border-t border-[#E5E7EB] pt-4">
            <h2 className="text-[17px] font-bold text-[#111827]">Privacy Policy</h2>
            <p>
              Approximate neighbourhood details help you discover nearby options. Private addresses and provider phone numbers remain protected until a user completes the ₹9 contact unlock.
            </p>
          </section>

          <section className="space-y-1.5 border-t border-[#E5E7EB] pt-4">
            <h2 className="text-[17px] font-bold text-[#111827]">Prototype Payment Notice</h2>
            <p>
              This application runs in interactive demo mode. Wallet balances, UPI apps, cards, calls, and chats are simulated locally without charging real money.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}

export function AboutRahiPage() {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="About Rahi" />

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-5">
        <section className="flex flex-col items-center rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)]">
          <BrandLogo variant="full" showTagline />
          <p className="mt-4 text-[14px] font-medium text-[#475569]">Version 1.0.0</p>
          <p className="mt-2 max-w-sm text-[14px] leading-[21px] text-[#374151]">
            Raahi — Har Kadam, Aapke Saath. Connects neighbours for trusted home meals, shared intercity rides, and local stays.
          </p>
        </section>

        <section>
          <Link
            to={`${basePrefix}/account/terms`}
            className="flex min-h-[54px] items-center justify-between gap-3 rounded-[16px] bg-white px-4 py-3 shadow-[var(--rahi-shadow-card)] hover:bg-[#F8FAFC] transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <FileText size={20} strokeWidth={1.75} className="shrink-0 text-[#111827]" />
              <span className="text-[15px] font-medium text-[#111827]">Terms & Privacy</span>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#475569]" />
          </Link>
        </section>
      </div>
    </div>
  );
}
