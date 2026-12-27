import { useEffect, useState } from 'react';
import { Camera, ImagePlus, ShieldCheck } from 'lucide-react';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';

export interface RideDriverDraft {
  id: string;
  name: string;
  phone: string;
  licenceNumber: string;
  photoUrl: string;
}

export function RideAddDriverSheet({
  open,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (driver: RideDriverDraft) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenceNumber, setLicenceNumber] = useState('');
  const [photoUrl, setPhotoUrl] = useState('/assets/avatars/driver-rohan.jpg');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName('');
    setPhone('');
    setLicenceNumber('');
    setPhotoUrl('/assets/avatars/driver-rohan.jpg');
    setFieldErrors({});
  }, [open]);

  const handleUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    onSave({
      id: `drv-tmp-${Date.now()}`,
      name: name.trim() || 'Suresh Patidar',
      phone: phone.trim() || '9826055410',
      licenceNumber: (licenceNumber.trim() || 'MP09 20190045123').toUpperCase(),
      photoUrl,
    });
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullHeightOnMobile
      title="Add Driver"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4 pb-2">
        <div className="flex items-center gap-3">
          <img
            src={photoUrl}
            alt={name || 'Driver photo'}
            className="h-14 w-14 shrink-0 rounded-full border border-[#DDD6FE] object-cover"
          />
          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E5E7EB] px-3 text-[13.5px] font-semibold text-[#4C1D95] hover:bg-[#F5F3FF]">
            <Camera size={16} />
            <span>Driver photo</span>
            <ImagePlus size={14} />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleUpload(e.target.files?.[0])}
              className="sr-only"
            />
          </label>
        </div>

        <TextField
          label="Driver name"
          placeholder="e.g., Suresh Patidar"
          value={name}
          error={fieldErrors.name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
          }}
        />

        <TextField
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          placeholder="e.g., 9826055410"
          value={phone}
          error={fieldErrors.phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: '' }));
          }}
        />

        <TextField
          label="Driving licence details"
          placeholder="e.g., MP09 20190045123"
          value={licenceNumber}
          error={fieldErrors.licence}
          onChange={(e) => {
            setLicenceNumber(e.target.value.toUpperCase());
            if (fieldErrors.licence) setFieldErrors((p) => ({ ...p, licence: '' }));
          }}
        />

        <p className="flex items-center gap-1.5 text-[12.5px] text-[#475569]">
          <ShieldCheck size={15} className="text-[#4C1D95]" />
          Driver identity &amp; licence stay private until confirmed rides.
        </p>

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
            Save Driver
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
