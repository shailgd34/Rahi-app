import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Car,
  ForkKnife,
  House,
  Microphone,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
} from '@phosphor-icons/react';
import {
  BRAND_COLORS,
  DARK_TOKENS,
  FONT_FAMILIES,
  LIGHT_TOKENS,
  MOTION_TOKENS,
  RADII_TOKENS,
  SEMANTIC_STATUS,
  SPACING_SCALE,
  TYPOGRAPHY_SCALE,
} from './tokens/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button, FloatingActionButton } from '@/components/ui/Button';
import {
  OtpInput,
  PasswordField,
  PhoneField,
  SearchInput,
  TextField,
} from '@/components/ui/Input';
import {
  CheckboxField,
  FilterChip,
  RadioCards,
  SelectField,
  SliderField,
  SwitchField,
} from '@/components/ui/Controls';
import {
  EmptyState,
  ErrorState,
  ProgressStepper,
  SkeletonLoader,
  StatusIndicator,
  VerificationBadge,
} from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { FileUploadControl, type UploadedMockFile } from '@/components/shared/FileUploadControl';
import { PaymentSummaryCard } from '@/components/shared/PaymentSummaryCard';

export function DesignSystemPage() {
  const { theme, setTheme } = usePreferencesStore();
  const addToast = useUIStore((s) => s.addToast);

  const [phoneCode, setPhoneCode] = useState('IN');
  const [phone, setPhone] = useState('9826011223');
  const [otp, setOtp] = useState('123456');
  const [search, setSearch] = useState('');
  const [selectVal, setSelectVal] = useState('food');
  const [radioVal, setRadioVal] = useState('customer');
  const [checked, setChecked] = useState(true);
  const [switchOn, setSwitchOn] = useState(true);
  const [sliderVal, setSliderVal] = useState(10);
  const [chipSelected, setChipSelected] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [files, setFiles] = useState<UploadedMockFile[]>([]);

  return (
    <div className="min-h-screen bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] pb-20">
      <header className="sticky top-0 z-20 border-b border-[var(--rahi-border)] bg-[var(--rahi-canvas)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/app"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rahi-border)] hover:bg-[var(--rahi-surface)]"
              aria-label="Back to app"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="type-title">Rahi Design System</h1>
              <p className="type-caption text-[var(--rahi-fg-muted)]">
                Tokens, WCAG AA foundations & interactive components
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/screen-explorer">
              <Button variant="secondary" size="sm">
                Screen Explorer
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl space-y-12 px-4 py-8">
        {/* 1. Brand Identity */}
        <section className="space-y-4">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            01. Brand Identity & Logo Variants
          </h2>
          <p className="type-body text-[var(--rahi-fg-muted)]">
            <code>BrandLogo</code> uses the official assets from <code>/logo</code> (<code>favicon big.png</code>, <code>transparent version.png</code>, and <code>white logo.png</code>) while preserving their natural aspect ratios.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-white p-5 flex flex-col items-center justify-center">
              <p className="type-caption text-slate-600 mb-3 self-start">Full Lockup (Light)</p>
              <BrandLogo variant="full" tone="light" size="md" />
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-royal-sapphire)] p-5 flex flex-col items-center justify-center">
              <p className="type-caption text-white/75 mb-3 self-start">Dark / Brand Surface</p>
              <BrandLogo variant="full" tone="dark" size="md" />
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-5">
              <p className="type-caption text-[var(--rahi-fg-muted)] mb-3">Compact & Icon-Only</p>
              <div className="flex items-center gap-4">
                <BrandLogo variant="compact" showTagline size="md" />
                <BrandLogo variant="icon-only" size="md" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Color Primitives & Semantic Tokens */}
        <section className="space-y-4">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            02. Color Primitives & Accessible Pairings
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(BRAND_COLORS).map(([name, hex]) => (
              <div
                key={name}
                className="flex items-center gap-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-3"
              >
                <span className="h-12 w-12 rounded-xl border border-black/10 shrink-0" style={{ backgroundColor: hex }} />
                <div>
                  <p className="type-body font-semibold">{name}</p>
                  <p className="type-caption text-[var(--rahi-fg-muted)] font-mono">{hex}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(SEMANTIC_STATUS).map(([name, hex]) => (
              <div key={name} className="flex items-center gap-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-3">
                <span className="h-10 w-10 rounded-lg shrink-0" style={{ backgroundColor: hex }} />
                <div>
                  <p className="type-body font-semibold capitalize">{name}</p>
                  <p className="type-caption font-mono text-[var(--rahi-fg-muted)]">{hex}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-4">
              <h3 className="type-title mb-2">Light Surfaces & Text</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(LIGHT_TOKENS).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2 type-caption">
                    <span className="h-5 w-5 rounded border border-slate-300 shrink-0" style={{ backgroundColor: v }} />
                    <span className="truncate">{k}: {v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-4">
              <h3 className="type-title mb-2">Dark Surfaces & Text</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(DARK_TOKENS).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2 type-caption">
                    <span className="h-5 w-5 rounded border border-slate-600 shrink-0" style={{ backgroundColor: v }} />
                    <span className="truncate">{k}: {v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Typography, Spacing, Radii, Motion */}
        <section className="space-y-4">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            03. Typography, 4px Spacing, Radii & Motion
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-white p-4">
              <p className="type-caption text-[var(--rahi-fg-muted)]">{FONT_FAMILIES.heading.role}</p>
              <p className="mt-1 font-heading text-[22px] font-bold text-[var(--rahi-fg)]">
                {FONT_FAMILIES.heading.name}
              </p>
              <p className="type-caption mt-1 font-mono text-[var(--rahi-fg-muted)]">
                {FONT_FAMILIES.heading.weights}
              </p>
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-white p-4">
              <p className="type-caption text-[var(--rahi-fg-muted)]">{FONT_FAMILIES.body.role}</p>
              <p className="mt-1 text-[22px] font-semibold text-[var(--rahi-fg)]">
                {FONT_FAMILIES.body.name}
              </p>
              <p className="type-caption mt-1 font-mono text-[var(--rahi-fg-muted)]">
                {FONT_FAMILIES.body.weights}
              </p>
            </div>
          </div>
          <div className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)]">
            {TYPOGRAPHY_SCALE.map((t) => (
              <div key={t.name} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 px-4 py-3">
                <span className={t.className}>
                  {t.name} — Rahi · राही
                </span>
                <span className="type-caption font-mono text-[var(--rahi-fg-muted)] shrink-0">
                  {t.font} · {t.size} / {t.lineHeight} · w{t.weight}
                </span>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-4">
              <h3 className="type-title mb-2">4px Spacing Tokens</h3>
              <div className="space-y-1.5">
                {SPACING_SCALE.map((px) => (
                  <div key={px} className="flex items-center gap-2 type-caption">
                    <span className="w-10 font-mono">{px}px</span>
                    <span className="h-2.5 rounded bg-[var(--rahi-action-primary)]" style={{ width: `${px * 3}px` }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-4">
              <h3 className="type-title mb-2">Border Radii</h3>
              <div className="space-y-2 type-caption">
                {Object.entries(RADII_TOKENS).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between border border-[var(--rahi-border)] px-3 py-2" style={{ borderRadius: v }}>
                    <span className="capitalize font-semibold">{k}</span>
                    <span className="font-mono text-[var(--rahi-fg-muted)]">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-4">
              <h3 className="type-title mb-2">Motion Durations</h3>
              <ul className="space-y-2 type-caption">
                {Object.entries(MOTION_TOKENS).map(([k, v]) => (
                  <li key={k} className="flex justify-between">
                    <span>{v.label}</span>
                    <span className="font-mono font-semibold">{v.ms}ms</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 4. Buttons & Actions */}
        <section className="space-y-4">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            04. Buttons, Badges & Status Indicators
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="tertiary">Tertiary</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="cyan">
              <Microphone className="h-4 w-4" weight="fill" />
              Voice Highlight
            </Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <Button variant="secondary" size="icon" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </Button>
            <FloatingActionButton>
              <Plus className="h-4 w-4" weight="bold" />
              Quick Create
            </FloatingActionButton>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <VerificationBadge status="approved" />
            <VerificationBadge status="pending" />
            <VerificationBadge status="rejected" />
            <VerificationBadge status="expired" />
            <VerificationBadge status="unverified" />
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusIndicator status="active" />
            <StatusIndicator status="draft" />
            <StatusIndicator status="pending_review" />
            <StatusIndicator status="paused" />
            <StatusIndicator status="rejected" />
            <StatusIndicator status="expired" />
          </div>
        </section>

        {/* 5. Form Controls & States */}
        <section className="space-y-5">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            05. Input Fields (54px, 1.5px #475569 Border) & All States
          </h2>
          <p className="type-body text-[var(--rahi-fg-muted)]">
            Interactive input borders use <code>#475569</code> (7.6:1 contrast on white) with <code>1.5px</code> width, <code>12px</code> radius, <code>16px</code> input text, and Royal Sapphire <code>#1E3A8A</code> focus rings. Autofill styles are normalised in CSS.
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Default Input"
              placeholder="Enter meal or location"
              helperText="14px label, 8px gap, 54px input height"
            />
            <TextField
              label="Filled Input"
              defaultValue="New Palasia, Indore"
              helperText="16px medium text value for high readability"
            />
            <TextField
              label="Error Validation State"
              defaultValue="ab"
              error="Please enter at least 4 characters"
            />
            <TextField
              label="Success Validation State"
              defaultValue="Vijay Nagar, Indore"
              success="Neighbourhood verified"
            />
            <TextField
              label="Disabled Input"
              defaultValue="Locked account ID"
              disabled
              helperText="Disabled control state"
            />
            <TextField
              label="Read-Only Input"
              defaultValue="RHI-2026-1041"
              readOnly
              helperText="Read-only reference value"
            />
            <PasswordField
              label="Password Field"
              defaultValue="secret123"
              helperText="44px accessible visibility toggle"
            />
            <PhoneField
              label="Phone Field with Country Code"
              countryCode={phoneCode}
              onCountryCodeChange={setPhoneCode}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div className="flex flex-col gap-2">
              <span className="type-label text-[var(--rahi-fg)]">6-Digit OTP Input</span>
              <OtpInput value={otp} onChange={setOtp} />
            </div>
          </div>

          <SearchInput
            placeholder="Search meals, rides, or rooms…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-5">
              <SelectField
                label="Category Select (54px)"
                value={selectVal}
                onValueChange={setSelectVal}
                options={[
                  { value: 'food', label: 'Food — Home Meals' },
                  { value: 'ride', label: 'Ride — Shared Travel' },
                  { value: 'stay', label: 'Stay — Rooms & Rentals' },
                ]}
              />
              <SliderField
                label="Discovery Radius"
                value={sliderVal}
                onValueChange={setSliderVal}
                min={1}
                max={25}
                unitLabel="km"
              />
              <div className="flex flex-wrap gap-2">
                <FilterChip label="Vegetarian" selected={chipSelected} onClick={() => setChipSelected(!chipSelected)} icon={<ForkKnife className="h-4 w-4" />} />
                <FilterChip label="Shared Ride" selected={false} onClick={() => {}} icon={<Car className="h-4 w-4" />} />
                <FilterChip label="Furnished Stay" selected={false} onClick={() => {}} icon={<House className="h-4 w-4" />} />
              </div>
            </div>
            <div className="space-y-4">
              <RadioCards
                ariaLabel="Role selector demo"
                value={radioVal}
                onValueChange={setRadioVal}
                options={[
                  { value: 'customer', label: 'Customer', description: 'Discover nearby food, rides, and stays' },
                  { value: 'provider', label: 'Provider', description: 'Publish verified listings and manage enquiries' },
                ]}
              />
              <CheckboxField label="Accept Rahi safety and hygiene guidelines" checked={checked} onCheckedChange={setChecked} />
              <SwitchField id="ds-switch" label="Nearby listing alerts" description="Notify when matching listings appear" checked={switchOn} onCheckedChange={setSwitchOn} />
            </div>
          </div>
        </section>

        {/* 6. Stepper, Upload, Overlays, Feedback */}
        <section className="space-y-4">
          <h2 className="type-h2 border-b border-[var(--rahi-border)] pb-2">
            06. Steppers, Uploads, Overlays & States
          </h2>
          <ProgressStepper steps={['Details', 'Documents', 'Declaration', 'Review']} currentStep={2} />

          <div className="grid gap-6 md:grid-cols-2">
            <FileUploadControl
              label="Verification Document Upload"
              helperText="Supports JPG, PNG, WEBP, PDF up to 5MB"
              files={files}
              onAddFile={(f) => setFiles((prev) => [...prev, f])}
              onRemoveFile={(id) => setFiles((prev) => prev.filter((x) => x.id !== id))}
            />
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                  Open Dialog
                </Button>
                <Button variant="secondary" onClick={() => setSheetOpen(true)}>
                  Open Bottom Sheet
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    addToast({
                      title: 'Saved to your list',
                      description: 'You can access saved items anytime.',
                      variant: 'success',
                    })
                  }
                >
                  Trigger Toast
                </Button>
              </div>
              <SkeletonLoader className="h-14 w-full" />
              <ErrorState
                title="Simulated Connection Error"
                description="We could not reach the service. Your local draft is safe."
                onRetry={() => addToast({ title: 'Retried successfully', variant: 'success' })}
              />
              <EmptyState
                icon={<ShieldCheck className="h-8 w-8" />}
                title="No pending alerts"
                description="Everything looks up to date in your neighbourhood."
              />
            </div>
          </div>

          <div className="max-w-md">
            <PaymentSummaryCard
              purpose="contact_unlock"
              listingTitle="Homemade Dal-Roti Thali (Design System Preview)"
              amountMinor={900}
              isSubmitting={false}
              resultTx={null}
              errorMessage={null}
              onConfirm={() => addToast({ title: 'Simulated payment preview clicked', variant: 'default' })}
              onClose={() => {}}
            />
          </div>
        </section>
      </main>

      <ModalDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Accessible Radix Dialog"
        description="Keyboard trapped, ESC to close, and focus-restored."
      >
        <p className="type-body text-[var(--rahi-fg-muted)]">
          Dialogs are used for confirmations, location permissions, and payment summaries.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Close
          </Button>
        </div>
      </ModalDialog>

      <BottomSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Mobile-First Bottom Sheet"
        description="Used for filters, quick actions, and voice assistant."
      >
        <p className="type-body text-[var(--rahi-fg-muted)]">
          Thumb-friendly drawer anchored to the bottom of the viewport with safe-area padding.
        </p>
        <Button fullWidth className="mt-4" onClick={() => setSheetOpen(false)}>
          Done
        </Button>
      </BottomSheet>
    </div>
  );
}
