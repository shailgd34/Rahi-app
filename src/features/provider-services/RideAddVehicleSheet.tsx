import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Briefcase,
  Camera,
  Car,
  Check,
  FileText,
  ImagePlus,
  Music,
  Snowflake,
} from 'lucide-react';
import type { VehicleInfo } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { StepperField } from './StepperField';
import { cn } from '@/utils/cn';

export interface RideVehicleDraft {
  id: string;
  makeModel: string;
  vehicleType: VehicleInfo['vehicleType'];
  registrationNumber: string;
  plateLastFour: string;
  seatsCapacity: number;
  facilities: string[];
  photos: string[];
  rcDocAttached: boolean;
}

const VEHICLE_CATEGORIES: Array<{ value: VehicleInfo['vehicleType']; label: string }> = [
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV / MUV' },
  { value: 'two_wheeler', label: 'Auto / Two-wheeler' },
];

const FACILITY_ITEMS = [
  { id: 'AC', label: 'AC', icon: Snowflake },
  { id: 'Luggage space', label: 'Luggage space', icon: Briefcase },
  { id: 'Charging port', label: 'Charging port', icon: BatteryCharging },
  { id: 'Music system', label: 'Music system', icon: Music },
];

const DEMO_VEHICLE_PHOTOS = [
  '/assets/rides/indore-bhopal-sedan.webp',
  '/assets/rides/taxi-innova-suv.webp',
  '/assets/rides/electric-cab.webp',
];

export function RideAddVehicleSheet({
  open,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (vehicle: RideVehicleDraft) => void;
}) {
  const [makeModel, setMakeModel] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleInfo['vehicleType']>('sedan');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [seatsCapacity, setSeatsCapacity] = useState('4');
  const [facilities, setFacilities] = useState<string[]>(['AC', 'Luggage space']);
  const [photos, setPhotos] = useState<string[]>(['/assets/rides/indore-bhopal-sedan.webp']);
  const [rcDocAttached, setRcDocAttached] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setMakeModel('');
    setVehicleType('sedan');
    setRegistrationNumber('');
    setSeatsCapacity('4');
    setFacilities(['AC', 'Luggage space']);
    setPhotos(['/assets/rides/indore-bhopal-sedan.webp']);
    setRcDocAttached(true);
    setFieldErrors({});
  }, [open]);

  const toggleFacility = (id: string) => {
    setFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files)
      .slice(0, 3)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setPhotos((prev) => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const cleanModel = makeModel.trim() || 'Maruti Dzire Sedan';
    const cleanReg = (registrationNumber.trim() || 'MP09 TA 4821').toUpperCase();
    const digitsOnly = cleanReg.replace(/\D/g, '');
    const last4 = (digitsOnly.slice(-4) || cleanReg.slice(-4) || '4821').padStart(4, '0');
    onSave({
      id: `veh-tmp-${Date.now()}`,
      makeModel: cleanModel,
      vehicleType,
      registrationNumber: cleanReg,
      plateLastFour: last4,
      seatsCapacity: Math.max(1, Number(seatsCapacity) || 4),
      facilities,
      photos,
      rcDocAttached,
    });
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullHeightOnMobile
      title="Add Vehicle"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4 pb-2">
        <TextField
          label="Vehicle name"
          placeholder="e.g., Maruti Dzire, Innova Crysta"
          value={makeModel}
          error={fieldErrors.makeModel}
          onChange={(e) => {
            setMakeModel(e.target.value);
            if (fieldErrors.makeModel) setFieldErrors((p) => ({ ...p, makeModel: '' }));
          }}
        />

        <SelectField
          label="Vehicle category"
          value={vehicleType}
          onValueChange={(val) => setVehicleType(val as VehicleInfo['vehicleType'])}
          options={VEHICLE_CATEGORIES}
        />

        <TextField
          label="Registration number"
          placeholder="e.g., MP09 TA 4821"
          value={registrationNumber}
          error={fieldErrors.reg}
          onChange={(e) => {
            setRegistrationNumber(e.target.value.toUpperCase());
            if (fieldErrors.reg) setFieldErrors((p) => ({ ...p, reg: '' }));
          }}
        />

        <StepperField
          accent="ride"
          label="Seating capacity"
          value={seatsCapacity}
          onChange={setSeatsCapacity}
          min={1}
          max={12}
          step={1}
          unitLabel="seats"
        />

        {/* Vehicle Facilities */}
        <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
            <Car size={17} strokeWidth={1.9} className="text-[#4C1D95]" />
            Vehicle facilities
          </span>
          <div className="grid grid-cols-2 gap-2">
            {FACILITY_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = facilities.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={active}
                  onClick={() => toggleFacility(item.id)}
                  className={cn(
                    'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13px] font-semibold cursor-pointer',
                    active
                      ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon size={16} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                      active ? 'border-[#4C1D95] bg-[#4C1D95] text-white' : 'border-[#CBD5E1] bg-white',
                    )}
                  >
                    {active && <Check size={11} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Photos */}
        <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
              <Camera size={17} strokeWidth={1.9} className="text-[#4C1D95]" />
              Photos ({photos.length})
            </span>
            <label className="inline-flex min-h-[36px] items-center gap-1 text-[13px] font-semibold text-[#4C1D95] cursor-pointer">
              <ImagePlus size={14} /> Upload
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleUpload(e.target.files)}
                className="sr-only"
              />
            </label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {DEMO_VEHICLE_PHOTOS.map((src) => {
              const selected = photos.includes(src);
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() =>
                    setPhotos((prev) =>
                      prev.includes(src) ? (prev.length > 1 ? prev.filter((x) => x !== src) : prev) : [...prev, src],
                    )
                  }
                  className={cn(
                    'relative h-14 w-20 shrink-0 overflow-hidden rounded-[10px] border-2 cursor-pointer',
                    selected ? 'border-[#4C1D95]' : 'border-transparent opacity-75',
                  )}
                >
                  <img src={src} alt="Vehicle option" className="h-full w-full object-cover" />
                  {selected && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#4C1D95] text-white">
                      <Check size={10} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Applicable documents */}
        <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#111827] dark:text-slate-100">
            <FileText size={16} strokeWidth={1.9} className="text-[#4C1D95]" />
            RC &amp; commercial permit attached
          </span>
          <button
            type="button"
            role="switch"
            aria-label="RC and commercial permit attached"
            aria-checked={rcDocAttached}
            onClick={() => setRcDocAttached((v) => !v)}
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer',
              rcDocAttached ? 'bg-[#4C1D95]' : 'bg-[#CBD5E1]',
            )}
          >
            <span
              className={cn(
                'block h-5.5 w-5.5 translate-y-[3px] rounded-full bg-white transition-transform',
                rcDocAttached ? 'translate-x-6' : 'translate-x-1',
              )}
            />
          </button>
        </div>

        <div className="sticky -bottom-2 -mx-5 border-t border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] px-5 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] dark:border-slate-800">
          <Button
            type="submit"
            fullWidth
            size="lg"
            style={{
              backgroundColor: SERVICE_THEMES.ride.primaryHex,
              backgroundImage: SERVICE_THEMES.ride.gradientCss,
            }}
            className="min-h-[48px] text-[16px]"
          >
            Save Vehicle
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
