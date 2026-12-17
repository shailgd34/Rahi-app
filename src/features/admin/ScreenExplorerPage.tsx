import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Desktop, DeviceMobile, Eye } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { FilterChip } from '@/components/ui/Controls';

export interface ScreenInventoryEntry {
  id: string;
  name: string;
  role: 'Public' | 'Customer' | 'Provider' | 'Admin' | 'System';
  module: string;
  route: string;
  kind: 'Primary Screen' | 'Reusable Overlay' | 'Architecture';
  states: string[];
  status: 'Implemented';
}

const SCREEN_INVENTORY: ScreenInventoryEntry[] = [
  { id: 'SCR-01', name: 'Animated Brand Splash', role: 'Public', module: 'Launch', route: '/splash', kind: 'Primary Screen', states: ['1.7s reveal', 'Reduced motion', 'Smart redirect'], status: 'Implemented' },
  { id: 'SCR-02', name: 'Language Selection', role: 'Public', module: 'Onboarding', route: '/language', kind: 'Primary Screen', states: ['English', 'Hindi', 'Search', 'Planned languages'], status: 'Implemented' },
  { id: 'SCR-03', name: 'Animated Onboarding (Food / Ride / Stay)', role: 'Public', module: 'Onboarding', route: '/onboarding', kind: 'Primary Screen', states: ['3 slides', 'Swipe', 'Keyboard nav', 'Skip'], status: 'Implemented' },
  { id: 'SCR-04', name: 'Authentication & OTP Suite', role: 'Public', module: 'Auth', route: '/auth', kind: 'Primary Screen', states: ['Welcome', 'Phone', 'Email', 'Register', 'OTP valid/invalid/expired', 'Forgot/Reset password', 'Demo quick login'], status: 'Implemented' },
  { id: 'SCR-05', name: 'Account & Role Setup Wizard', role: 'Public', module: 'Auth', route: '/setup', kind: 'Primary Screen', states: ['Profile', 'Role choice', 'Location GPS/manual', 'Accessibility'], status: 'Implemented' },
  { id: 'SCR-06', name: 'Customer Home & Nearby Feed', role: 'Customer', module: 'Discovery', route: '/app', kind: 'Primary Screen', states: ['Carousel + list', 'Radius chips', 'Map view', 'Empty', 'Offline', 'Loading'], status: 'Implemented' },
  { id: 'SCR-07', name: 'Food Discovery Home & Filters', role: 'Customer', module: 'Food', route: '/app/food', kind: 'Primary Screen', states: ['Dietary chips', 'Delivery/Pickup', 'Map view', 'Empty'], status: 'Implemented' },
  { id: 'SCR-08', name: 'Ride Discovery Home & Route Search', role: 'Customer', module: 'Ride', route: '/app/ride', kind: 'Primary Screen', states: ['Destination filter', 'Seats filter', 'Map view'], status: 'Implemented' },
  { id: 'SCR-09', name: 'Stay Discovery Home & Property Filters', role: 'Customer', module: 'Stay', route: '/app/stay', kind: 'Primary Screen', states: ['Furnishing', 'Amenities', 'Budget filter', 'Map view'], status: 'Implemented' },
  { id: 'SCR-10', name: 'Unified Search & Saved Alerts', role: 'Customer', module: 'Discovery', route: '/app/search', kind: 'Primary Screen', states: ['Sorting', 'Filter bottom sheet', 'Save search alert'], status: 'Implemented' },
  { id: 'SCR-11', name: 'Saved Listings & Search Alerts', role: 'Customer', module: 'Discovery', route: '/app/saved', kind: 'Primary Screen', states: ['Saved grid', 'Empty state', 'Alert shortcuts'], status: 'Implemented' },
  { id: 'SCR-12', name: 'Listing Detail & ₹9 Contact Unlock', role: 'Customer', module: 'Listings', route: '/app/listings/:id', kind: 'Primary Screen', states: ['Locked', 'Unlocked', 'Unavailable', 'Payment sheet', 'Simulated call', 'Report'], status: 'Implemented' },
  { id: 'SCR-13', name: 'Messages & In-App Chat', role: 'Customer', module: 'Messaging', route: '/app/messages', kind: 'Primary Screen', states: ['Active/Archived', 'Drafts', 'Failed + Retry', 'Blocked', 'Report'], status: 'Implemented' },
  { id: 'SCR-14', name: 'Payments, Receipts & Refunds', role: 'Customer', module: 'Payments', route: '/app/payments', kind: 'Primary Screen', states: ['Receipt modal', 'Refund request', 'Empty'], status: 'Implemented' },
  { id: 'SCR-15', name: 'Notifications Centre', role: 'Customer', module: 'Notifications', route: '/app/notifications', kind: 'Primary Screen', states: ['Unread filter', 'Mark read', 'Mark all read'], status: 'Implemented' },
  { id: 'SCR-16', name: 'Profile & Role Switcher', role: 'Customer', module: 'Profile', route: '/app/profile', kind: 'Primary Screen', states: ['Edit profile', 'Role switch', 'Logout confirm'], status: 'Implemented' },
  { id: 'SCR-17', name: 'Settings, Support & QA Simulator', role: 'Customer', module: 'Settings', route: '/app/settings', kind: 'Primary Screen', states: ['Language', 'Theme', 'Support ticket', 'Offline/Slow/Error simulation'], status: 'Implemented' },
  { id: 'SCR-18', name: 'Accessibility & Read-Aloud Settings', role: 'Customer', module: 'Accessibility', route: '/app/accessibility', kind: 'Primary Screen', states: ['Text scale', 'Speech rate', 'High contrast', 'Reduced motion'], status: 'Implemented' },
  { id: 'SCR-19', name: 'Provider Dashboard', role: 'Provider', module: 'Provider', route: '/provider', kind: 'Primary Screen', states: ['Minimal first-time empty state', 'Add using your voice', 'Verification reminder', 'Wallet & real metrics'], status: 'Implemented' },
  { id: 'SCR-20', name: 'Provider Onboarding & Verification', role: 'Provider', module: 'Verification', route: '/provider/verification', kind: 'Primary Screen', states: ['Personal Info', 'Authorised Aadhaar / Govt ID', 'Live Camera Photo', 'Pending/Approved/Rejected'], status: 'Implemented' },
  { id: 'SCR-21', name: 'My Services & Management', role: 'Provider', module: 'Services', route: '/provider/services', kind: 'Primary Screen', states: ['Status tabs', 'Free Availability Update', 'Edit / Renew / Pause / Delete', 'Listing Performance'], status: 'Implemented' },
  { id: 'SCR-22', name: '4-Step Service Forms & AI Assistant', role: 'Provider', module: 'Services', route: '/provider/services/new', kind: 'Primary Screen', states: ['4 steps (Details/Features/Photos/Preview)', 'Hindi/English AI helper', 'Camera-only capture', '₹50 Food checkout'], status: 'Implemented' },
  { id: 'SCR-23', name: 'Provider Chats, Notifications, Wallet & Account', role: 'Provider', module: 'Account', route: '/provider/account', kind: 'Primary Screen', states: ['Floating BottomNav', 'Reviews Reply/Report', 'My Documents', 'My Vehicles', 'Switch to Customer'], status: 'Implemented' },
  { id: 'SCR-24', name: 'Admin Operations Console', role: 'Admin', module: 'Admin', route: '/admin', kind: 'Primary Screen', states: ['Passcode gate', 'Verification queue', 'Listing moderation', 'Refunds', 'Reports', 'Fee config'], status: 'Implemented' },
  { id: 'OVL-01', name: 'AI Voice Assistant Bottom Sheet', role: 'System', module: 'Voice', route: '/app', kind: 'Reusable Overlay', states: ['Listening waveform', 'Deterministic EN/HI parser', 'Mic denied fallback', 'History'], status: 'Implemented' },
  { id: 'OVL-02', name: 'Location & Radius Picker Modal', role: 'System', module: 'Location', route: '/app', kind: 'Reusable Overlay', states: ['GPS consent', 'Denied fallback', 'Preset areas', 'Radius chips'], status: 'Implemented' },
  { id: 'ARC-01', name: 'Design System & Component Playground', role: 'System', module: 'Architecture', route: '/design-system', kind: 'Architecture', states: ['Tokens', 'Light/Dark', 'All component states'], status: 'Implemented' },
  { id: 'ARC-02', name: 'Screen Explorer & Responsive Preview', role: 'System', module: 'Architecture', route: '/screen-explorer', kind: 'Architecture', states: ['Mobile 390px frame', 'Desktop link', 'Search & role filter'], status: 'Implemented' },
];

export function ScreenExplorerPage() {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [previewRoute, setPreviewRoute] = useState('/app');
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCREEN_INVENTORY.filter((item) => {
      if (roleFilter !== 'All' && item.role !== roleFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q) ||
        item.route.toLowerCase().includes(q)
      );
    });
  }, [query, roleFilter]);

  return (
    <div className="min-h-dvh bg-[var(--rahi-surface)] text-[var(--rahi-fg)] pb-12">
      <header className="sticky top-0 z-20 border-b border-[var(--rahi-border)] bg-[var(--rahi-canvas)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/app"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rahi-border)] hover:bg-[var(--rahi-surface)]"
              aria-label="Back to app"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="type-title">Rahi Screen Explorer & Figma Inventory</h1>
              <p className="type-caption text-[var(--rahi-fg-muted)]">
                {SCREEN_INVENTORY.length} primary templates, overlays & architecture views
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/screen-board">
              <Button size="sm">Screen Board</Button>
            </Link>
            <Link to="/design-system">
              <Button size="sm" variant="secondary">
                Design System
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 grid gap-6 lg:grid-cols-[1fr_440px]">
        <div className="space-y-4">
          <SearchInput
            placeholder="Filter by Screen ID, name, module, or route…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery('')}
          />

          <div className="flex flex-wrap gap-2">
            {['All', 'Public', 'Customer', 'Provider', 'Admin', 'System'].map((role) => (
              <FilterChip
                key={role}
                label={role}
                selected={roleFilter === role}
                onClick={() => setRoleFilter(role)}
              />
            ))}
          </div>

          <ul className="space-y-2.5">
            {filtered.map((scr) => (
              <li
                key={scr.id}
                className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--rahi-action-primary)]">
                      {scr.id}
                    </span>
                    <span className="rounded bg-[var(--rahi-surface)] px-2 py-0.5 text-[13px] font-semibold">
                      {scr.role} · {scr.module}
                    </span>
                    <span className="rounded bg-[var(--rahi-success-tint)] px-2 py-0.5 text-[13px] font-semibold text-[var(--rahi-success-fg)]">
                      {scr.kind}
                    </span>
                  </div>
                  <h2 className="type-body font-bold text-[var(--rahi-fg)]">{scr.name}</h2>
                  <p className="type-caption text-[var(--rahi-fg-muted)]">
                    Route: <code>{scr.route}</code> · States: {scr.states.join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewRoute(scr.route.replace(':id', 'lst-food-1'))}
                  >
                    <Eye className="h-4 w-4" />
                    Preview
                  </Button>
                  <Link to={scr.route.replace(':id', 'lst-food-1')}>
                    <Button size="sm">Open</Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Live Responsive Preview Panel */}
        <aside className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] p-4 self-start sticky top-20 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">
                Live Preview
              </p>
              <p className="type-caption text-[var(--rahi-fg-muted)] font-mono">{previewRoute}</p>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={previewViewport === 'mobile' ? 'primary' : 'secondary'}
                onClick={() => setPreviewViewport('mobile')}
              >
                <DeviceMobile className="h-4 w-4" />
                393×852
              </Button>
              <Button
                size="sm"
                variant={previewViewport === 'desktop' ? 'primary' : 'secondary'}
                onClick={() => setPreviewViewport('desktop')}
              >
                <Desktop className="h-4 w-4" />
                Wide
              </Button>
            </div>
          </div>

          <div className="flex justify-center overflow-hidden rounded-[var(--rahi-radius-badge)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-2">
            <iframe
              title="Rahi screen preview"
              src={previewRoute}
              style={{
                width: previewViewport === 'mobile' ? '393px' : '100%',
                height: '852px',
              }}
              className="rounded-lg border border-[var(--rahi-border)] bg-white"
            />
          </div>
        </aside>
      </main>
    </div>
  );
}
