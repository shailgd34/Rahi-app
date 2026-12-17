import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Car,
  ChatCircleText,
  CheckCircle,
  Clock,
  Compass,
  ForkKnife,
  House,
  LockKey,
  MapPin,
  Microphone,
  PhoneCall,
  PlusCircle,
  ShieldCheck,
  Sparkle,
  UserCircle,
  WifiSlash,
} from '@phosphor-icons/react';
import type { BoardScreenItem } from './boardCatalog';
import { INITIAL_MOCK_DATABASE } from '@/services/mock/seedData';
import { IPhone16Mockup } from '@/components/device/IPhone16Mockup';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { SplashPage } from '@/features/splash/SplashPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { Button } from '@/components/ui/Button';
import { OtpInput, PhoneField, SearchInput, TextField } from '@/components/ui/Input';
import { FilterChip, SwitchField } from '@/components/ui/Controls';
import { EmptyState, ProgressStepper, StatusIndicator, VerificationBadge } from '@/components/ui/Feedback';
import { PaymentSummaryCard } from '@/components/shared/PaymentSummaryCard';
import { formatCurrencyMinor } from '@/utils/format';

function StaticBottomBar({ mode }: { mode: 'customer' | 'provider' }) {
  const items =
    mode === 'customer'
      ? [
          { label: 'Explore', icon: Compass, active: true },
          { label: 'Saved', icon: Sparkle, active: false },
          { label: 'Messages', icon: ChatCircleText, active: false },
          { label: 'Profile', icon: UserCircle, active: false },
        ]
      : [
          { label: 'Home', icon: Compass, active: true },
          { label: 'Services', icon: ForkKnife, active: false },
          { label: 'Add', icon: PlusCircle, active: false },
          { label: 'Chats', icon: ChatCircleText, active: false },
          { label: 'Account', icon: UserCircle, active: false },
        ];

  return (
    <div className="mt-auto border-t border-[var(--rahi-border)] bg-[var(--rahi-canvas)] px-2 py-1.5">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${
                item.active ? 'text-[var(--rahi-action-primary)]' : 'text-[var(--rahi-fg-muted)]'
              }`}
            >
              <Icon className="h-4.5 w-4.5" weight={item.active ? 'fill' : 'regular'} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StaticHeader({ title, mode = 'customer' }: { title?: string; mode?: 'customer' | 'provider' }) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--rahi-border)] bg-[var(--rahi-canvas)] px-4">
      <div className="flex items-center gap-2">
        <BrandLogo variant="icon-only" size="sm" />
        {mode === 'customer' ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-2.5 py-1 text-[11px] font-semibold">
            <MapPin className="h-3 w-3 text-[var(--rahi-action-primary)]" weight="fill" />
            {title || 'Vijay Nagar'}
          </span>
        ) : (
          <span className="rounded-lg bg-[var(--rahi-amber-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--rahi-amber-fg)]">
            Provider
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--rahi-cyan-tint)] text-[var(--rahi-cyan-fg)]">
          <Microphone className="h-4 w-4" weight="fill" />
        </span>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--rahi-fg)]">
          <Bell className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function StaticFixtureListingCard({ idx }: { idx: number }) {
  const listing = INITIAL_MOCK_DATABASE.listings[idx] ?? INITIAL_MOCK_DATABASE.listings[0]!;
  return (
    <div className="overflow-hidden rounded-[14px] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="relative h-[104px] bg-[var(--rahi-surface)]">
        <img src={listing.images[0]} alt={listing.title} className="h-full w-full object-cover" />
      </div>
      <div className="p-3 space-y-1">
        <p className="text-[14px] font-semibold leading-[20px] text-[var(--rahi-fg)] line-clamp-2">
          {listing.title}
        </p>
        <p className="text-[12px] text-[var(--rahi-fg-muted)]">
          {listing.publicLocation.area} · {listing.publicLocation.city}
        </p>
        <p className="pt-0.5 text-[15px] font-bold text-[var(--rahi-fg)]">
          {formatCurrencyMinor(listing.priceMinor, 'INR', 'en')}
        </p>
      </div>
    </div>
  );
}

function renderScreenPreset(item: BoardScreenItem) {
  const db = INITIAL_MOCK_DATABASE;

  switch (item.preset) {
    case 'splash':
      return <SplashPage staticFrame />;

    case 'language':
      return (
        <div className="flex min-h-full flex-col justify-between px-5 py-6">
          <div className="space-y-4">
            <BrandLogo variant="horizontal" size="sm" />
            <div>
              <h1 className="type-h2">Choose your language</h1>
              <p className="type-caption text-[var(--rahi-fg-muted)] mt-1">
                Change anytime in Settings.
              </p>
            </div>
            <SearchInput placeholder="Search language…" value="" readOnly />
            <div className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
              {[
                { native: 'English', en: 'English', active: true, ready: true },
                { native: 'हिन्दी', en: 'Hindi', active: false, ready: true },
                { native: 'मराठी', en: 'Marathi', active: false, ready: false },
              ].map((l) => (
                <div key={l.en} className="flex items-center justify-between px-3.5 py-3">
                  <div>
                    <p className="type-body font-semibold">{l.native}</p>
                    <p className="type-caption text-[var(--rahi-fg-muted)]">{l.en}</p>
                  </div>
                  <span className="type-caption font-semibold text-[var(--rahi-action-primary)]">
                    {l.ready ? (l.active ? 'Selected' : 'Ready') : 'Planned'}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <Button fullWidth>Continue</Button>
        </div>
      );

    case 'onboarding_food':
      return <OnboardingPage initialSlide={0} staticFrame />;
    case 'onboarding_ride':
      return <OnboardingPage initialSlide={1} staticFrame />;
    case 'onboarding_stay':
      return <OnboardingPage initialSlide={2} staticFrame />;

    case 'auth_welcome':
      return (
        <div className="flex min-h-full flex-col justify-between px-5 py-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <BrandLogo variant="horizontal" showTagline size="md" />
              <span className="rounded-full border border-[var(--rahi-border)] px-2.5 py-1 type-caption font-semibold">
                EN / हिन्दी
              </span>
            </div>
            <div>
              <h1 className="type-h1">Sign in to Rahi</h1>
              <p className="type-body text-[var(--rahi-fg-muted)] mt-1">
                Use your mobile number or email to continue.
              </p>
            </div>
            <div className="grid grid-cols-2 rounded-[var(--rahi-radius-badge)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-1">
              <div className="rounded-lg bg-[var(--rahi-canvas)] py-1.5 text-center type-caption font-semibold text-[var(--rahi-action-primary)]">
                Mobile OTP
              </div>
              <div className="py-1.5 text-center type-caption font-semibold text-[var(--rahi-fg-muted)]">
                Email
              </div>
            </div>
            <PhoneField
              label="Mobile Number"
              countryCode="IN"
              onCountryCodeChange={() => {}}
              value="9826011223"
              readOnly
            />
            <Button fullWidth>Send 6-digit OTP</Button>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="rounded-lg border border-[var(--rahi-border)] py-2 text-center type-caption font-semibold">Google</div>
              <div className="rounded-lg border border-[var(--rahi-border)] py-2 text-center type-caption font-semibold">Apple</div>
              <div className="rounded-lg border border-[var(--rahi-border)] py-2 text-center type-caption font-semibold">Facebook</div>
            </div>
          </div>
          <p className="text-center type-caption text-[var(--rahi-fg-muted)]">New to Rahi? Create account</p>
        </div>
      );

    case 'auth_phone':
      return (
        <div className="px-5 py-6 space-y-5">
          <BrandLogo variant="compact" size="sm" />
          <div>
            <h1 className="type-h1">Sign in to Rahi</h1>
            <p className="type-body text-[var(--rahi-fg-muted)] mt-1">Demo OTP is 123456</p>
          </div>
          <PhoneField
            label="Mobile Number"
            countryCode="IN"
            onCountryCodeChange={() => {}}
            value="9826011223"
            readOnly
          />
          <Button fullWidth size="lg">Send 6-digit OTP</Button>
        </div>
      );

    case 'auth_otp':
    case 'auth_otp_error':
      return (
        <div className="px-5 py-6 space-y-5">
          <BrandLogo variant="compact" size="sm" />
          <div>
            <h1 className="type-h1">Enter verification code</h1>
            <p className="type-body text-[var(--rahi-fg-muted)] mt-1">Sent to +91 9826011223</p>
          </div>
          <OtpInput
            value={item.preset === 'auth_otp_error' ? '999999' : '123456'}
            onChange={() => {}}
            error={
              item.preset === 'auth_otp_error'
                ? "That code didn't match. Enter 123456 for demo verification."
                : undefined
            }
          />
          <Button fullWidth size="lg">Continue</Button>
        </div>
      );

    case 'account_setup':
      return (
        <div className="flex min-h-full flex-col justify-between px-5 py-6">
          <div className="space-y-5">
            <BrandLogo variant="icon-only" size="sm" />
            <div>
              <h1 className="type-h1">What are you looking for?</h1>
              <p className="type-body text-[var(--rahi-fg-muted)] mt-1">
                Choose one to start with nearby.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { title: 'Food', sub: 'Homemade meals & tiffins near you', img: '/assets/2148734740.jpg', border: 'border-[#1E3A8A] bg-[#EFF6FF]', selected: true },
                { title: 'Stay', sub: 'Rooms & homes near you', img: '/assets/10836.jpg', border: 'border-transparent', selected: false },
                { title: 'Vehicle', sub: 'Shared rides heading your way', img: '/assets/onboarding/onboarding-ride.jpg', border: 'border-transparent', selected: false },
              ].map((c) => (
                <div
                  key={c.title}
                  className={`h-[132px] rounded-[22px] border-2 ${
                    c.selected ? `p-2 ${c.border}` : 'p-0 border-transparent'
                  }`}
                >
                  <div
                    className={`relative flex h-full w-full items-end overflow-hidden ${
                      c.selected ? 'rounded-[14px]' : 'rounded-[20px]'
                    }`}
                  >
                    <img src={c.img} alt={c.title} className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/85 via-[#0F172A]/40 to-transparent" />
                    <div className="relative z-10 p-3.5 text-white">
                      <p className="text-[17px] font-bold leading-tight">{c.title}</p>
                      <p className="text-[12px] text-white/85">{c.sub}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-center type-caption font-semibold text-[var(--rahi-fg-muted)]">
            Want to offer a service? Become a Provider
          </p>
        </div>
      );

    case 'customer_home':
    case 'dark_mode_home':
    case 'hindi_home': {
      const isHi = item.langOverride === 'hi';
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader title={isHi ? 'विजय नगर' : 'Vijay Nagar'} />
          <div className="flex-1 space-y-4 px-4 py-4">
            <div>
              <p className="type-caption font-semibold text-[var(--rahi-action-primary)]">
                {isHi ? 'विजय नगर, इंदौर · 10 किमी' : 'Vijay Nagar, Indore · Within 10 km'}
              </p>
              <h1 className="type-h2 mt-0.5">{isHi ? 'नमस्ते, आरव' : 'Hello, Aarav'}</h1>
            </div>
            <SearchInput placeholder={isHi ? 'भोजन, सवारी या कमरे खोजें…' : 'Search meals, routes, or rooms…'} value="" readOnly />
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { l: isHi ? 'सभी' : 'All', active: true },
                { l: isHi ? 'भोजन' : 'Food', active: false },
                { l: isHi ? 'सवारी' : 'Ride', active: false },
                { l: isHi ? 'ठहराव' : 'Stay', active: false },
              ].map((c) => (
                <div
                  key={c.l}
                  className={`rounded-xl border py-2 text-center type-caption font-semibold ${
                    c.active
                      ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]'
                      : 'border-[var(--rahi-border)] text-[var(--rahi-fg-muted)]'
                  }`}
                >
                  {c.l}
                </div>
              ))}
            </div>
            <h2 className="type-title">{isHi ? 'अभी आपके पास' : 'Nearby right now'}</h2>
            <StaticFixtureListingCard idx={0} />
            <StaticFixtureListingCard idx={3} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );
    }

    case 'food_discovery':
    case 'ride_discovery':
    case 'stay_discovery': {
      const idx = item.preset === 'food_discovery' ? 0 : item.preset === 'ride_discovery' ? 3 : 5;
      const heading =
        item.preset === 'food_discovery'
          ? 'Homemade food near you'
          : item.preset === 'ride_discovery'
            ? 'Available rides nearby'
            : 'Rooms & stays nearby';
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3.5 px-4 py-4">
            <h1 className="type-h2">{heading}</h1>
            <SearchInput placeholder="Search…" value="" readOnly />
            <div className="flex gap-1.5 overflow-hidden">
              <FilterChip label="Verified" selected onClick={() => {}} />
              <FilterChip
                label={item.preset === 'food_discovery' ? 'Vegetarian' : item.preset === 'ride_discovery' ? 'To Bhopal' : 'Furnished'}
                selected
                onClick={() => {}}
              />
            </div>
            <StaticFixtureListingCard idx={idx} />
            <StaticFixtureListingCard idx={idx + 1} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );
    }

    case 'map_view':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3 px-4 py-4">
            <div className="flex items-center justify-between">
              <h1 className="type-title">Map Discovery</h1>
              <span className="type-caption font-semibold text-[var(--rahi-action-primary)]">10 km radius</span>
            </div>
            <div className="relative h-[360px] overflow-hidden rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[#EFF6FF]">
              <svg viewBox="0 0 360 360" className="h-full w-full" aria-hidden="true">
                <path d="M0 90 H360 M0 190 H360 M0 280 H360 M85 0 V360 M205 0 V360 M295 0 V360" stroke="#CBD5E1" strokeWidth="2" />
                <circle cx="180" cy="180" r="110" fill="#06B6D4" fillOpacity="0.1" stroke="#1E3A8A" strokeWidth="1.5" />
                <circle cx="145" cy="140" r="14" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="220" cy="175" r="14" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="170" cy="235" r="16" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="3" />
              </svg>
              <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold shadow-sm text-slate-900">
                Search this area
              </span>
            </div>
            <StaticFixtureListingCard idx={5} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'empty_search':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-4 px-4 py-4">
            <SearchInput value="Jain biryani 1km" readOnly />
            <EmptyState
              icon={<Compass className="h-8 w-8" />}
              title="No matching listings found"
              description="Try widening your search radius to 25 km or clearing filters."
              actionLabel="Reset Filters"
              onAction={() => {}}
            />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'saved_listings':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3.5 px-4 py-4">
            <h1 className="type-h2">Saved & Alerts</h1>
            <StaticFixtureListingCard idx={0} />
            <StaticFixtureListingCard idx={5} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'listing_locked':
    case 'listing_unlocked': {
      const stay = db.listings[5]!;
      const unlocked = item.preset === 'listing_unlocked';
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3.5 px-4 py-4">
            <img src={stay.images[0]} alt={stay.title} className="aspect-[16/10] w-full rounded-[var(--rahi-radius-card)] object-cover" />
            <div className="flex items-center gap-2">
              <VerificationBadge status="approved" />
              {unlocked && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--rahi-success-tint)] px-2.5 py-0.5 type-caption font-semibold text-[var(--rahi-success-fg)]">
                  <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                  Unlocked
                </span>
              )}
            </div>
            <h1 className="type-title">{stay.title}</h1>
            <p className="type-h2 font-bold">₹4,800 <span className="type-caption font-normal text-[var(--rahi-fg-muted)]">/ month</span></p>
            <p className="type-caption text-[var(--rahi-fg-muted)]">{stay.publicLocation.label} · 2.1 km away</p>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface-alt)] p-3.5 space-y-2.5">
              {unlocked ? (
                <>
                  <p className="type-body font-semibold">Sunita Deshmukh · +91 9755099882</p>
                  <p className="type-caption">{stay.privateAddress}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm">Message</Button>
                    <Button size="sm" variant="secondary"><PhoneCall className="h-3.5 w-3.5" /> Call</Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="type-body font-semibold flex items-center gap-1.5">
                    <LockKey className="h-4 w-4 text-[var(--rahi-action-primary)]" />
                    Unlock contact details for ₹9
                  </p>
                  <p className="type-caption text-[var(--rahi-fg-muted)]">
                    Reveals phone number, chat, and exact address. Never charged twice.
                  </p>
                  <Button fullWidth size="sm">Unlock Contact for ₹9</Button>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    case 'payment_unlock_sheet':
    case 'payment_failed':
      return (
        <div className="px-4 py-4">
          <PaymentSummaryCard
            purpose="contact_unlock"
            listingTitle="Single Room"
            amountMinor={900}
            isSubmitting={false}
            resultTx={null}
            errorMessage={
              item.preset === 'payment_failed'
                ? 'Simulated bank authorisation declined. No amount was deducted.'
                : null
            }
            onConfirm={() => {}}
            onClose={() => {}}
          />
        </div>
      );

    case 'payments_history':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3 px-4 py-4">
            <h1 className="type-h2">Payments & Receipts</h1>
            <div className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
              {db.transactions.map((tx) => (
                <div key={tx.id} className="p-3.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="type-caption font-semibold text-[var(--rahi-action-primary)]">{tx.receiptNumber}</span>
                    <span className="type-body font-bold">{formatCurrencyMinor(tx.amountMinor)}</span>
                  </div>
                  <p className="type-body font-medium line-clamp-1">{tx.listingTitle}</p>
                </div>
              ))}
            </div>
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'messages_chat':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 flex flex-col justify-between p-4">
            <div className="space-y-3">
              <div className="border-b border-[var(--rahi-border)] pb-2.5">
                <p className="type-title">Meera Joshi</p>
                <p className="type-caption text-[var(--rahi-fg-muted)]">Homemade Dal-Roti Thali</p>
              </div>
              <div className="ml-auto max-w-[82%] rounded-[var(--rahi-radius-card)] bg-[var(--rahi-action-primary)] p-3 type-body text-white">
                Hello Meera ji, is lunch thali available around 12:30 PM?
              </div>
              <div className="max-w-[82%] rounded-[var(--rahi-radius-card)] bg-[var(--rahi-surface)] p-3 type-body">
                Namaste! Yes, today’s thali is ready at 12:15 PM.
              </div>
            </div>
            <div className="flex gap-2 pt-3 border-t border-[var(--rahi-border)]">
              <TextField placeholder="Write a message…" readOnly />
              <Button size="sm">Send</Button>
            </div>
          </div>
        </div>
      );

    case 'provider_dashboard':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader mode="provider" />
          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="type-h2">Meera Ghar Ki Rasoi</h1>
                <VerificationBadge status="approved" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Active Listings', val: '3' },
                { label: 'Pending Review', val: '0' },
                { label: 'Contact Unlocks', val: '42' },
                { label: 'Drafts', val: '1' },
              ].map((s) => (
                <div key={s.label} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-3">
                  <p className="type-caption text-[var(--rahi-fg-muted)]">{s.label}</p>
                  <p className="type-h2 mt-0.5">{s.val}</p>
                </div>
              ))}
            </div>
            <Button fullWidth>Create New Listing</Button>
          </div>
          <StaticBottomBar mode="provider" />
        </div>
      );

    case 'provider_verification_pending':
    case 'provider_verification_approved':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader mode="provider" />
          <div className="flex-1 space-y-4 px-4 py-4">
            <h1 className="type-h2">Provider Verification</h1>
            <VerificationBadge
              status={item.preset === 'provider_verification_approved' ? 'approved' : 'pending'}
            />
            {item.preset === 'provider_verification_pending' ? (
              <div className="rounded-[var(--rahi-radius-card)] bg-[var(--rahi-amber-tint)] p-4 text-[var(--rahi-amber-fg)] space-y-1.5">
                <p className="type-title flex items-center gap-1.5">
                  <Clock className="h-5 w-5" weight="fill" />
                  Verification Under Review
                </p>
                <p className="type-body">
                  Your mock Food documents are queued for review in the Admin console.
                </p>
              </div>
            ) : (
              <div className="rounded-[var(--rahi-radius-card)] bg-[var(--rahi-success-tint)] p-4 text-[var(--rahi-success-fg)] space-y-2">
                <p className="type-title flex items-center gap-1.5">
                  <ShieldCheck className="h-5 w-5" weight="fill" />
                  Verified for Food Listings
                </p>
                <p className="type-body">You can create and publish verified food listings now.</p>
                <Button size="sm">Create Food Listing</Button>
              </div>
            )}
          </div>
          <StaticBottomBar mode="provider" />
        </div>
      );

    case 'create_food':
    case 'create_ride':
    case 'create_stay': {
      const cat =
        item.preset === 'create_food'
          ? 'Food'
          : item.preset === 'create_ride'
            ? 'Ride'
            : 'Stay';
      const Icon = cat === 'Food' ? ForkKnife : cat === 'Ride' ? Car : House;
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader mode="provider" />
          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-[var(--rahi-action-primary)]" weight="fill" />
              <h1 className="type-h2">Create {cat} Listing</h1>
            </div>
            <ProgressStepper steps={['Details', 'Photos', 'Publish']} currentStep={0} />
            <TextField
              label="Listing Title"
              value={
                cat === 'Food'
                  ? 'Homemade Dal-Roti Thali'
                  : cat === 'Ride'
                    ? 'Indore → Bhopal Morning Ride'
                    : 'Sunlit Private Room near Bhawarkua'
              }
              readOnly
            />
            <TextField
              label={cat === 'Stay' ? 'Monthly Rent (₹)' : 'Price (₹)'}
              value={cat === 'Food' ? '110' : cat === 'Ride' ? '380' : '4800'}
              readOnly
            />
            <Button fullWidth>Continue</Button>
          </div>
          <StaticBottomBar mode="provider" />
        </div>
      );
    }

    case 'publish_payment':
      return (
        <div className="px-4 py-4">
          <PaymentSummaryCard
            purpose="listing_publish"
            listingTitle="Rajma Chawal"
            amountMinor={5000}
            isSubmitting={false}
            resultTx={null}
            errorMessage={null}
            onConfirm={() => {}}
            onClose={() => {}}
          />
        </div>
      );

    case 'listing_management':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader mode="provider" />
          <div className="flex-1 space-y-3 px-4 py-4">
            <h1 className="type-h2">Your Listings</h1>
            <div className="space-y-2.5">
              {db.listings.slice(0, 3).map((l) => (
                <div key={l.id} className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">{l.category}</span>
                    <StatusIndicator status={l.status} />
                  </div>
                  <p className="type-body font-semibold line-clamp-1">{l.title}</p>
                  <p className="type-caption text-[var(--rahi-fg-muted)]">{l.viewCount} views · {l.unlockCount} unlocks</p>
                </div>
              ))}
            </div>
          </div>
          <StaticBottomBar mode="provider" />
        </div>
      );

    case 'notifications':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3 px-4 py-4">
            <h1 className="type-h2">Notifications</h1>
            <div className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
              {db.notifications.map((n) => (
                <div key={n.id} className="p-3.5 space-y-1">
                  <p className="type-body font-semibold">{n.title}</p>
                  <p className="type-caption text-[var(--rahi-fg-muted)]">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'voice_assistant':
      return (
        <div className="flex min-h-full flex-col justify-end bg-slate-950/35">
          <div className="rounded-t-[var(--rahi-radius-sheet)] bg-[var(--rahi-surface-elevated)] p-5 space-y-4">
            <h1 className="type-title">Rahi Voice Assistant</h1>
            <div className="rounded-[var(--rahi-radius-card)] bg-[var(--rahi-surface)] p-4 text-center space-y-2">
              <Button variant="cyan">
                <Microphone className="h-4 w-4" weight="fill" />
                Tap to speak
              </Button>
              <p className="type-caption text-[var(--rahi-fg-muted)]">
                Ask in English or Hindi, or type below.
              </p>
            </div>
            <TextField value="Find vegetarian food near me" readOnly />
            <div className="rounded-xl bg-[var(--rahi-surface-alt)] p-3 type-caption font-semibold text-[var(--rahi-action-primary)]">
              Showing vegetarian homemade meals near you.
            </div>
          </div>
        </div>
      );

    case 'accessibility_settings':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-4 px-4 py-4">
            <h1 className="type-h2">Accessibility</h1>
            <div className="grid grid-cols-3 gap-2">
              <Button size="sm" variant="primary">100%</Button>
              <Button size="sm" variant="secondary">115%</Button>
              <Button size="sm" variant="secondary">130%</Button>
            </div>
            <SwitchField label="Read-Aloud Controls" checked onCheckedChange={() => {}} />
            <SwitchField label="Reduce Motion" checked={false} onCheckedChange={() => {}} />
            <SwitchField label="High Contrast" checked={false} onCheckedChange={() => {}} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'profile':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="rounded-[var(--rahi-radius-card)] bg-[var(--rahi-surface)] p-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--rahi-action-primary)] font-bold text-white">
                AS
              </div>
              <div>
                <p className="type-title">Aarav Sharma</p>
                <p className="type-caption text-[var(--rahi-fg-muted)]">+91 9826011223 · Customer</p>
              </div>
            </div>
            <div className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
              {['Payments & Receipts', 'Notifications', 'Settings & Language', 'Accessibility', 'Become a Provider'].map((row) => (
                <div key={row} className="px-4 py-3 type-body font-medium flex justify-between">
                  <span>{row}</span>
                  <span>→</span>
                </div>
              ))}
            </div>
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'settings':
      return (
        <div className="flex min-h-full flex-col">
          <StaticHeader />
          <div className="flex-1 space-y-3.5 px-4 py-4">
            <h1 className="type-h2">Settings & Support</h1>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-3.5 space-y-2">
              <p className="type-caption font-semibold">Language: English</p>
              <p className="type-caption font-semibold">Theme: Light Mode</p>
            </div>
            <SwitchField label="Nearby food alerts" checked onCheckedChange={() => {}} />
            <SwitchField label="Matching ride alerts" checked onCheckedChange={() => {}} />
            <Button variant="secondary" fullWidth>Contact Support</Button>
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );

    case 'offline_state':
      return (
        <div className="flex min-h-full flex-col">
          <div className="flex items-center gap-2 bg-[var(--rahi-warning-tint)] px-3 py-2 text-[var(--rahi-warning-fg)]">
            <WifiSlash className="h-4 w-4 shrink-0" />
            <span className="type-caption font-semibold">Offline mode — showing saved local data.</span>
          </div>
          <StaticHeader />
          <div className="flex-1 space-y-4 px-4 py-4">
            <StaticFixtureListingCard idx={0} />
          </div>
          <StaticBottomBar mode="customer" />
        </div>
      );
  }
}

export function ScreenPreview({
  item,
  showHardwareFrame,
  showStatusBar,
  boardTheme,
  showLabel,
  onCopyRoute,
}: {
  item: BoardScreenItem;
  showHardwareFrame: boolean;
  showStatusBar: boolean;
  boardTheme: 'light' | 'dark';
  showLabel: boolean;
  onCopyRoute: (route: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { rootMargin: '420px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const effectiveTheme = item.themeOverride ?? boardTheme;
  const isFullBleedTop =
    item.preset === 'splash' || item.preset.startsWith('onboarding_');
  const statusTone: 'light' | 'dark' =
    isFullBleedTop || effectiveTheme === 'dark' ? 'light' : 'dark';

  const renderedContent = useMemo(
    () => (hasEntered ? renderScreenPreset(item) : null),
    [hasEntered, item],
  );

  return (
    <div ref={hostRef} className="flex shrink-0 flex-col gap-3">
      {showLabel && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-bold text-[#1E3A8A] dark:text-cyan-300">
                {item.id}
              </span>
              {item.stateLabel && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                  {item.stateLabel}
                </span>
              )}
            </div>
            <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[260px]">
              {item.name}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onCopyRoute(item.route)}
              className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Copy
            </button>
            <a
              href={`/preview?route=${encodeURIComponent(item.route)}`}
              className="rounded bg-[#1E3A8A] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-[#172E6E]"
            >
              Open
            </a>
          </div>
        </div>
      )}

      <div
        data-theme={effectiveTheme}
        lang={item.langOverride ?? 'en'}
      >
        <IPhone16Mockup
          showHardwareFrame={showHardwareFrame}
          showStatusBar={showStatusBar}
          showHomeIndicator={showStatusBar}
          statusBarTone={statusTone}
          overlayChrome={isFullBleedTop}
        >
          {hasEntered ? (
            renderedContent
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)] type-caption">
              Loading {item.id}…
            </div>
          )}
        </IPhone16Mockup>
      </div>
    </div>
  );
}
