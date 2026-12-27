import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Plus, Trash2 } from 'lucide-react';
import type { VehicleInfo } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Overlay';
import { TextField } from '@/components/ui/Input';
import { CheckboxField, SelectField } from '@/components/ui/Controls';
import { EmptyState, SkeletonLoader } from '@/components/ui/Feedback';

export function ProviderVehiclesPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;
  const vehicles = provider?.savedVehicles ?? [];

  const [addOpen, setAddOpen] = useState(false);
  const [makeModel, setMakeModel] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleInfo['vehicleType']>('sedan');
  const [color, setColor] = useState('');
  const [plateLastFour, setPlateLastFour] = useState('');
  const [seatsCapacity, setSeatsCapacity] = useState('4');
  const [acAvailable, setAcAvailable] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider || makeModel.trim().length < 2 || !/^\d{4}$/.test(plateLastFour)) return;
    setSaving(true);
    try {
      await rahiService.saveProviderVehicle(provider.id, {
        makeModel: makeModel.trim(),
        vehicleType,
        color: color.trim() || 'White',
        plateLastFour,
        seatsCapacity: Math.max(1, Number(seatsCapacity) || 4),
        acAvailable,
      });
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
      addToast({ title: 'Vehicle saved', variant: 'success' });
      setAddOpen(false);
      setMakeModel('');
      setColor('');
      setPlateLastFour('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (vehicleId: string) => {
    if (!provider) return;
    await rahiService.deleteProviderVehicle(provider.id, vehicleId);
    await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
    addToast({ title: 'Vehicle removed', variant: 'default' });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader
        variant="internal"
        title="My Vehicles"
        backTo="/provider/account"
        rightSlot={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-[#1E3A8A] px-3 text-[14px] font-semibold text-white cursor-pointer"
          >
            <Plus size={15} />
            Add
          </button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {providerQuery.isLoading ? (
          <SkeletonLoader className="h-36 rounded-[16px]" />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={28} />}
            title="No saved vehicles"
            description="Save your car or bike details once to quickly reuse them when creating Shared Rides."
            actionLabel="Add Vehicle"
            onAction={() => setAddOpen(true)}
          />
        ) : (
          <ul className="space-y-3">
            {vehicles.map((veh) => (
              <li
                key={veh.id}
                className="flex items-center justify-between gap-3 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#F5F3FF] text-[#4C1D95] dark:bg-[#4C1D95]/30 dark:text-[#DDD6FE]">
                    <Car size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#111827]">
                      {veh.makeModel}
                    </p>
                    <p className="text-[14px] text-[#475569]">
                      {veh.color} · **** {veh.plateLastFour} · {veh.seatsCapacity} seats ·{' '}
                      {veh.acAvailable ? 'AC' : 'Non-AC'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(veh.id)}
                  aria-label={`Remove ${veh.makeModel}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ModalDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Vehicle"
        description="Your plate last 4 digits help riders recognise your vehicle at pickup."
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-3.5 pt-2">
          <TextField
            label="Make & Model"
            value={makeModel}
            onChange={(e) => setMakeModel(e.target.value)}
            placeholder="e.g., Maruti Suzuki Swift"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Type"
              value={vehicleType}
              onValueChange={(val) => setVehicleType(val as VehicleInfo['vehicleType'])}
              options={[
                { value: 'hatchback', label: 'Hatchback' },
                { value: 'sedan', label: 'Sedan' },
                { value: 'suv', label: 'SUV' },
                { value: 'mpv', label: 'MPV' },
                { value: 'two_wheeler', label: 'Two-Wheeler' },
              ]}
            />
            <TextField
              label="Colour"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Silver"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Plate Last 4 Digits"
              value={plateLastFour}
              onChange={(e) => setPlateLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4821"
              maxLength={4}
              required
            />
            <TextField
              label="Total Seats"
              type="number"
              min={1}
              max={8}
              value={seatsCapacity}
              onChange={(e) => setSeatsCapacity(e.target.value)}
            />
          </div>
          <CheckboxField checked={acAvailable} onCheckedChange={setAcAvailable} label="Air conditioned (AC)" />
          <Button type="submit" fullWidth loading={saving}>
            Save Vehicle
          </Button>
        </form>
      </ModalDialog>
    </div>
  );
}
