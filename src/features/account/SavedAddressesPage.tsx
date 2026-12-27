import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, Home, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import type { SavedAddress } from '@/types/domain';
import { AccountPageHeader } from './AccountPageHeader';
import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/Controls';
import { TextField } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/Overlay';
import { cn } from '@/utils/cn';

function AddressIcon({ tag }: { tag: SavedAddress['tag'] }) {
  if (tag === 'home') return <Home size={20} strokeWidth={1.75} />;
  if (tag === 'work') return <Briefcase size={20} strokeWidth={1.75} />;
  return <MapPin size={20} strokeWidth={1.75} />;
}

export function SavedAddressesPage({ exportDeleteOpen = false }: { exportDeleteOpen?: boolean } = {}) {
  const { currentUser, updateUser } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);
  const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(() =>
    exportDeleteOpen ? (currentUser?.savedAddresses[0] ?? null) : null,
  );

  const addresses = currentUser?.savedAddresses ?? [];

  const handleConfirmDelete = async () => {
    if (!currentUser || !deleteTarget) return;
    const next = addresses.filter((a) => a.id !== deleteTarget.id);
    const updated = await rahiService.updateUserProfile(currentUser.id, {
      savedAddresses: next,
    });
    updateUser(updated);
    setDeleteTarget(null);
    addToast({ title: 'Address removed', variant: 'default' });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader
        title="Saved Addresses"
        rightSlot={
          <Link
            to="/app/account/addresses/new"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] px-3 text-[14px] font-semibold text-[#1E3A8A] hover:bg-[#F5F6F8]"
          >
            <Plus size={16} />
            Add
          </Link>
        }
      />

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-4">
        {addresses.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)] space-y-3">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F8] text-[#475569]">
              <MapPin size={22} strokeWidth={1.75} />
            </span>
            <p className="text-[16px] font-semibold text-[#111827]">No saved addresses</p>
            <p className="text-[14px] text-[#475569]">
              Save your Home or Work area to speed up search and pickups.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            {addresses.map((addr) => (
              <li key={addr.id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#111827]">
                    <AddressIcon tag={addr.tag} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold capitalize text-[#111827]">
                      {addr.customLabel || addr.tag}
                    </p>
                    <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569]">
                      {addr.location.label}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Link
                    to={`/app/account/addresses/${addr.id}`}
                    aria-label="Edit address"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#475569] hover:bg-[#F5F6F8] hover:text-[#111827]"
                  >
                    <Pencil size={18} strokeWidth={1.75} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(addr)}
                    aria-label="Delete address"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#475569] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Link
          to="/app/account/addresses/new"
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-4 text-[15px] font-semibold text-white hover:opacity-95"
        >
          <Plus size={18} />
          Add New Address
        </Link>
      </div>

      <ModalDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove address?"
        description="You can add this location again anytime."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => void handleConfirmDelete()}>
            Remove
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}

export function AddressFormPage() {
  const { addressId } = useParams<{ addressId?: string }>();
  const navigate = useNavigate();
  const { currentUser, updateUser } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);

  const addresses = currentUser?.savedAddresses ?? [];
  const editing = addressId ? addresses.find((a) => a.id === addressId) : undefined;

  const [tag, setTag] = useState<SavedAddress['tag']>(editing?.tag ?? 'home');
  const [customLabel, setCustomLabel] = useState(editing?.customLabel ?? '');
  const [presetId, setPresetId] = useState(
    PRESET_INDIAN_LOCATIONS.find((l) => l.area === editing?.location.area)?.id ??
      PRESET_INDIAN_LOCATIONS[0]!.id,
  );
  const [streetNote, setStreetNote] = useState(editing?.location.area ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const baseLoc =
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === presetId) ?? PRESET_INDIAN_LOCATIONS[0]!;
    const areaText = streetNote.trim() || baseLoc.area;

    const entry: SavedAddress = {
      id: editing?.id ?? `addr-${Date.now()}`,
      tag,
      customLabel: tag === 'other' && customLabel.trim() ? customLabel.trim() : undefined,
      location: {
        ...baseLoc,
        area: areaText,
        label: `${areaText}, ${baseLoc.city}`,
      },
    };

    const next = editing
      ? addresses.map((a) => (a.id === editing.id ? entry : a))
      : [...addresses, entry];

    setSaving(true);
    try {
      const updated = await rahiService.updateUserProfile(currentUser.id, {
        savedAddresses: next,
      });
      updateUser(updated);
      addToast({ title: 'Address saved', variant: 'success' });
      navigate('/app/account/addresses', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title={editing ? 'Edit Address' : 'Add Address'} />

      <form onSubmit={(e) => void handleSave(e)} className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4">
          <div>
            <p className="mb-2 text-[14px] font-medium text-[#111827]">Address label</p>
            <div className="grid grid-cols-3 gap-2">
              {(['home', 'work', 'other'] as const).map((t) => {
                const selected = tag === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className={cn(
                      'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] text-[14px] font-semibold capitalize transition-colors cursor-pointer',
                      selected
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-[#F5F6F8] text-[#111827] hover:bg-[#E5E7EB]',
                    )}
                  >
                    <AddressIcon tag={t} />
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {tag === 'other' && (
            <TextField
              label="Custom Label"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="e.g. Hostel, Parents Home"
            />
          )}

          <SelectField
            label="Area & City"
            value={presetId}
            onValueChange={setPresetId}
            options={PRESET_INDIAN_LOCATIONS.map((l) => ({ value: l.id, label: l.label }))}
          />

          <TextField
            label="House / Landmark Details"
            value={streetNote}
            onChange={(e) => setStreetNote(e.target.value)}
            placeholder="e.g. Scheme 54 PU4, Vijay Nagar"
          />
        </section>

        <Button type="submit" fullWidth size="lg" loading={saving} className="min-h-[52px]">
          Save Address
        </Button>
      </form>
    </div>
  );
}
