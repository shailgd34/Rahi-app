import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import type { ListingStatus } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextField } from '@/components/ui/Input';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

export function ServiceAvailabilityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);

  const query = useQuery({
    queryKey: ['provider-avail-service', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  const [status, setStatus] = useState<ListingStatus>('active');
  const [servings, setServings] = useState('10');
  const [fromTime, setFromTime] = useState('11:30 AM');
  const [untilTime, setUntilTime] = useState('2:30 PM');
  const [seats, setSeats] = useState('3');
  const [departureDate, setDepartureDate] = useState(
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [departureTime, setDepartureTime] = useState('08:00');
  const [stayDate, setStayDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const item = query.data?.listing;
    if (!item) return;
    setStatus(item.status);
    if (item.category === 'food') {
      setServings(String(item.availableServings));
      setFromTime(item.availableFrom);
      setUntilTime(item.availableUntil);
    } else if (item.category === 'ride') {
      setSeats(String(item.availableSeats));
      setDepartureDate(item.departureAt.slice(0, 10));
      setDepartureTime(item.departureAt.slice(11, 16) || '08:00');
    } else if (item.category === 'stay') {
      setStayDate(item.availableFrom);
    }
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Update Availability" backTo={`/provider/services/${id}`} />
        <div className="mx-auto max-w-2xl px-4 pt-5">
          <SkeletonLoader className="h-60 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Update Availability" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState description="Unable to load service." onRetry={() => void query.refetch()} />
        </div>
      </div>
    );
  }

  const { listing } = query.data;
  const theme = SERVICE_THEMES[listing.category];

  const handleSave = async () => {
    setSaving(true);
    try {
      await rahiService.updateListingOperationalDetails(listing.id, {
        status,
        ...(listing.category === 'food'
          ? {
              availableServings: Math.max(0, Number(servings) || 0),
              availableFrom: fromTime,
              availableUntil: untilTime,
            }
          : listing.category === 'ride'
            ? {
                availableSeats: Math.max(0, Number(seats) || 0),
                departureAt: new Date(`${departureDate}T${departureTime || '08:00'}:00`).toISOString(),
              }
            : {
                availableFrom: stayDate,
              }),
      });
      await queryClient.invalidateQueries();
      addToast({ title: 'Availability updated (free)', variant: 'success' });
      navigate(`/provider/services/${listing.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-28">
      <AppHeader variant="internal" title="Update Availability" backTo={`/provider/services/${listing.id}`} />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        <div className="flex items-start gap-2.5 rounded-[14px] bg-[#DCFCE7] p-3.5 text-[14px] font-medium text-[#15803D]">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>
            Updating remaining quantity, timing, or availability status is completely free with your
            active listing plan.
          </span>
        </div>

        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4">
          <h2 className="text-[17px] font-bold text-[#111827]">{listing.title}</h2>

          <div className="space-y-2">
            <p className="text-[14px] font-semibold text-[#374151]">Listing Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'active', label: 'Available' },
                  { id: 'sold_out', label: 'Sold out' },
                  { id: 'paused', label: 'Paused' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatus(opt.id)}
                  className={cn(
                    'min-h-[42px] rounded-[10px] text-[14px] font-semibold cursor-pointer',
                    status === opt.id
                      ? 'text-white'
                      : 'bg-[#F5F6F8] text-[#475569] hover:text-[#111827]',
                  )}
                  style={status === opt.id ? { backgroundColor: theme.primaryHex } : undefined}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {listing.category === 'food' && (
            <>
              <TextField
                label="Portions / Plates Left"
                type="number"
                min={0}
                value={servings}
                onChange={(e) => setServings(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Available From"
                  value={fromTime}
                  onChange={(e) => setFromTime(e.target.value)}
                />
                <TextField
                  label="Available Until"
                  value={untilTime}
                  onChange={(e) => setUntilTime(e.target.value)}
                />
              </div>
            </>
          )}

          {listing.category === 'ride' && (
            <>
              <TextField
                label="Seats Left"
                type="number"
                min={0}
                max={listing.totalSeats}
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
              <DatePicker
                label="Departure Date"
                value={departureDate}
                onChange={setDepartureDate}
                category="ride"
              />
              <TextField
                label="Departure Time"
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
              />
            </>
          )}

          {listing.category === 'stay' && (
            <DatePicker
              label="Available / Move-in Date"
              value={stayDate}
              onChange={setStayDate}
              category="stay"
            />
          )}
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white px-4 py-3 safe-bottom">
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            size="lg"
            loading={saving}
            onClick={() => void handleSave()}
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
          >
            Save Availability (Free)
          </Button>
        </div>
      </div>
    </div>
  );
}
