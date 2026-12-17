import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { AccountPageHeader } from './AccountPageHeader';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';

const DEMO_AVATARS = [
  '/assets/avatars/user-aarav.jpg',
  '/assets/providers/provider-meera.jpg',
  '/assets/providers/provider-rohan.jpg',
  '/assets/providers/provider-sunita.jpg',
];

export function EditProfilePage() {
  const navigate = useNavigate();
  const { currentUser, updateUser } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [avatarUrl, setAvatarUrl] = useState(
    currentUser?.avatarUrl || '/assets/avatars/user-aarav.jpg',
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone && cleanPhone.length !== 10) {
      setErrorMsg('Enter a valid 10-digit mobile number.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const updated = await rahiService.updateUserProfile(currentUser.id, {
        name: name.trim(),
        phone: cleanPhone || currentUser.phone,
        email: email.trim() || undefined,
        avatarUrl,
      });
      updateUser(updated);
      addToast({ title: 'Profile saved', variant: 'success' });
      navigate(-1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Edit Profile" />

      <form onSubmit={(e) => void handleSave(e)} className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* Profile Photo Card */}
        <section className="flex flex-col items-center rounded-[16px] bg-white p-5 shadow-[var(--rahi-shadow-card)]">
          <div className="relative">
            <img
              src={avatarUrl}
              alt={name || 'Profile'}
              className="h-24 w-24 rounded-full object-cover object-top"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute right-0 bottom-0 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1E3A8A] text-white shadow-sm hover:bg-[#172554] cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.75} />
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          <p className="mt-3 text-[14px] font-medium text-[#475569]">Choose photo</p>
          <div className="mt-2 flex items-center gap-2.5">
            {DEMO_AVATARS.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setAvatarUrl(src)}
                aria-label="Select avatar option"
                className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-offset-2 transition-all cursor-pointer"
                style={{
                  '--tw-ring-color': avatarUrl === src ? '#1E3A8A' : 'transparent',
                } as React.CSSProperties}
              >
                <img src={src} alt="" className="h-full w-full object-cover object-top" />
              </button>
            ))}
          </div>
        </section>

        {/* Personal Details */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4">
          <TextField
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter full name"
            required
          />
          <TextField
            label="Mobile Number"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
          />
          <TextField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.in"
          />

          {errorMsg && (
            <p role="alert" className="text-[14px] font-medium text-[#B91C1C]">
              {errorMsg}
            </p>
          )}
        </section>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={saving}
          className="min-h-[52px]"
        >
          Save Changes
        </Button>
      </form>
    </div>
  );
}
