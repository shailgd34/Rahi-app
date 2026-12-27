import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  Calendar,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  Sparkles,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import {
  useBusinessOpsStore,
  type HotelRoomStatus,
  type HotelRoomUnit,
} from '@/stores/useBusinessOpsStore';
import { useUIStore } from '@/stores/useUIStore';
import { cn } from '@/utils/cn';

const ROOM_STATUS_META: Record<
  HotelRoomStatus,
  {
    label: string;
    cardClass: string;
    badgeClass: string;
    dotColor: string;
  }
> = {
  vacant: {
    label: 'Vacant',
    cardClass:
      'border-emerald-200 bg-emerald-50/75 hover:border-emerald-400 dark:border-emerald-800/60 dark:bg-emerald-950/35',
    badgeClass:
      'bg-emerald-100 text-[#15803D] border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700',
    dotColor: '#15803D',
  },
  occupied: {
    label: 'Occupied',
    cardClass:
      'border-blue-200 bg-blue-50/80 hover:border-blue-400 dark:border-blue-800/60 dark:bg-blue-950/35',
    badgeClass:
      'bg-blue-100 text-[#1D4ED8] border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700',
    dotColor: '#1D4ED8',
  },
  reserved: {
    label: 'Reserved',
    cardClass:
      'border-amber-200 bg-amber-50/80 hover:border-amber-400 dark:border-amber-800/60 dark:bg-amber-950/35',
    badgeClass:
      'bg-amber-100 text-[#B45309] border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700',
    dotColor: '#B45309',
  },
  cleaning: {
    label: 'Cleaning',
    cardClass:
      'border-violet-200 bg-violet-50/80 hover:border-violet-400 dark:border-violet-800/60 dark:bg-violet-950/35',
    badgeClass:
      'bg-violet-100 text-[#7C3AED] border-violet-200 dark:bg-violet-900/50 dark:text-violet-300 dark:border-violet-700',
    dotColor: '#7C3AED',
  },
  maintenance: {
    label: 'Maintenance',
    cardClass:
      'border-rose-200 bg-rose-50/80 hover:border-rose-400 dark:border-rose-800/60 dark:bg-rose-950/35',
    badgeClass:
      'bg-rose-100 text-[#DC2626] border-rose-200 dark:bg-rose-900/50 dark:text-rose-300 dark:border-rose-700',
    dotColor: '#DC2626',
  },
};

const UPCOMING_CALENDAR_DAYS = [
  { iso: '2026-12-27', short: '27 Dec', weekday: 'Sun' },
  { iso: '2026-12-28', short: '28 Dec', weekday: 'Mon' },
  { iso: '2026-12-29', short: '29 Dec', weekday: 'Tue' },
  { iso: '2026-12-30', short: '30 Dec', weekday: 'Wed' },
  { iso: '2026-12-31', short: '31 Dec', weekday: 'Thu' },
  { iso: '2027-01-01', short: '01 Jan', weekday: 'Fri' },
  { iso: '2027-01-02', short: '02 Jan', weekday: 'Sat' },
];

const HOMESTAY_14_DAYS = [
  ...UPCOMING_CALENDAR_DAYS,
  { iso: '2027-01-03', short: '03 Jan', weekday: 'Sun' },
  { iso: '2027-01-04', short: '04 Jan', weekday: 'Mon' },
  { iso: '2027-01-05', short: '05 Jan', weekday: 'Tue' },
  { iso: '2027-01-06', short: '06 Jan', weekday: 'Wed' },
  { iso: '2027-01-07', short: '07 Jan', weekday: 'Thu' },
  { iso: '2027-01-08', short: '08 Jan', weekday: 'Fri' },
  { iso: '2027-01-09', short: '09 Jan', weekday: 'Sat' },
];

export function StayHotelGridAndCalendar({
  variant = 'desktop',
  selectedPropertyId = 'all',
  selectedRoomType = 'all',
  strictPropertyMatch = false,
  showCalendar = false,
  allowCalendarToggle = false,
  isSingleRoomHomestay = false,
  fallbackRooms = [],
}: {
  variant?: 'mobile' | 'desktop';
  selectedPropertyId?: string | 'all';
  selectedRoomType?: string | 'all';
  strictPropertyMatch?: boolean;
  showCalendar?: boolean;
  allowCalendarToggle?: boolean;
  isSingleRoomHomestay?: boolean;
  fallbackRooms?: HotelRoomUnit[];
}) {
  const {
    hotelRooms,
    homestayBlockedDates,
    setRoomStatus,
    assignRoomReservation,
    checkInRoom,
    checkOutRoom,
    toggleHomestayBlockedDate,
  } = useBusinessOpsStore();
  const addToast = useUIStore((s) => s.addToast);

  const [statusFilter, setStatusFilter] = useState<HotelRoomStatus | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>(selectedRoomType);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(showCalendar);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  // Reservation assignment form inside room detail modal
  const [guestName, setGuestName] = useState('');
  const [checkInDate, setCheckInDate] = useState('2026-12-27');
  const [checkOutDate, setCheckOutDate] = useState('2026-12-29');
  const [conflictError, setConflictError] = useState<string | null>(null);

  const effectiveShowCalendar = showCalendar || calendarOpen;

  const scopedRooms = useMemo(() => {
    if (selectedPropertyId === 'all' || selectedPropertyId === 'homestay-single') {
      return hotelRooms;
    }
    const matching = hotelRooms.filter((r) => r.propertyId === selectedPropertyId);
    if (matching.length > 0) return matching;
    if (fallbackRooms.length > 0) return fallbackRooms;
    return strictPropertyMatch ? [] : hotelRooms;
  }, [hotelRooms, selectedPropertyId, fallbackRooms, strictPropertyMatch]);

  const floors = useMemo(
    () => Array.from(new Set(scopedRooms.map((r) => r.floor))).sort((a, b) => a - b),
    [scopedRooms],
  );

  const roomTypes = useMemo(
    () => Array.from(new Set(scopedRooms.map((r) => r.roomType))),
    [scopedRooms],
  );

  const effectiveTypeFilter =
    selectedRoomType !== 'all'
      ? roomTypes.includes(selectedRoomType)
        ? selectedRoomType
        : typeFilter
      : typeFilter;

  const filteredRooms = useMemo(
    () =>
      scopedRooms.filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (floorFilter !== 'all' && r.floor !== floorFilter) return false;
        if (effectiveTypeFilter !== 'all' && r.roomType !== effectiveTypeFilter) return false;
        return true;
      }),
    [scopedRooms, statusFilter, floorFilter, effectiveTypeFilter],
  );

  const roomsByFloor = useMemo(() => {
    const map = new Map<number, HotelRoomUnit[]>();
    for (const r of filteredRooms) {
      const list = map.get(r.floor) ?? [];
      list.push(r);
      map.set(r.floor, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredRooms]);

  const stats = useMemo(() => {
    const total = scopedRooms.length;
    const vacant = scopedRooms.filter((r) => r.status === 'vacant').length;
    const occupied = scopedRooms.filter((r) => r.status === 'occupied').length;
    const reserved = scopedRooms.filter((r) => r.status === 'reserved').length;
    const cleaning = scopedRooms.filter((r) => r.status === 'cleaning').length;
    const maintenance = scopedRooms.filter((r) => r.status === 'maintenance').length;
    const checkInsToday = scopedRooms.filter((r) => r.isCheckInToday).length;
    const checkOutsToday = scopedRooms.filter((r) => r.isCheckOutToday).length;
    const occupancyPct = total > 0 ? Math.round(((occupied + reserved) / total) * 100) : 0;
    return { total, vacant, occupied, reserved, cleaning, maintenance, checkInsToday, checkOutsToday, occupancyPct };
  }, [scopedRooms]);

  const selectedRoom = scopedRooms.find((r) => r.id === selectedRoomId) ?? null;

  // Simplified Single-Room Homestay Availability Calendar Mode
  if (isSingleRoomHomestay || selectedPropertyId === 'homestay-single') {
    const key = selectedPropertyId || 'default';
    const blocked = homestayBlockedDates[key] ?? [];
    return (
      <section className="rounded-2xl border border-[#FECDD3] bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[12px] font-semibold text-[#BE185D]">
              Single-Room Home Stay
            </span>
            <h2 className="mt-1.5 text-[18px] font-semibold text-[#0F172A] dark:text-white">
              Simplified Availability Calendar
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-slate-300">
              Tap any date to toggle between Available and Blocked without complex hotel inventory.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[13px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-[#15803D]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" /> Available ({HOMESTAY_14_DAYS.length - blocked.length})
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" /> Blocked ({blocked.length})
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
          {HOMESTAY_14_DAYS.map((d) => {
            const isBlocked = blocked.includes(d.iso);
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => {
                  toggleHomestayBlockedDate(key, d.iso);
                  addToast({
                    title: `${d.short}: ${isBlocked ? 'Marked Available' : 'Marked Blocked'}`,
                    variant: 'default',
                  });
                }}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer',
                  isBlocked
                    ? 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    : 'border-emerald-200 bg-emerald-50/75 text-[#0F172A] hover:border-emerald-400 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-white',
                )}
              >
                <span className="text-[12px] font-medium text-[#64748B] dark:text-slate-400">{d.weekday}</span>
                <span className="mt-0.5 text-[15px] font-semibold">{d.short}</span>
                <span
                  className={cn(
                    'mt-1.5 text-[12px] font-semibold',
                    isBlocked ? 'text-slate-500' : 'text-[#15803D] dark:text-emerald-400',
                  )}
                >
                  {isBlocked ? 'Blocked' : 'Available'}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Hotel Room Management & Availability"
      className={cn(
        'space-y-4',
        variant === 'desktop'
          ? 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900'
          : 'rounded-[16px] border border-[#E5E7EB] bg-white p-4 dark:border-slate-800 dark:bg-slate-900',
      )}
    >
      {/* Top Heading + Summary Counts */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] sm:text-[20px] font-semibold text-[#0F172A] dark:text-white">
            {effectiveShowCalendar ? 'Reservation Calendar & Room Grid' : 'Hotel Room Status Grid'}
          </h2>
          <p className="text-[14px] text-[#475569] dark:text-slate-300">
            {stats.total} rooms · {stats.occupancyPct}% occupancy · {stats.checkInsToday} check-in(s) · {stats.checkOutsToday} check-out(s) today
          </p>
        </div>

        {allowCalendarToggle && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setCalendarOpen(false)}
              className={cn(
                'rounded-lg px-3 py-1 text-[12.5px] font-semibold cursor-pointer',
                !effectiveShowCalendar ? 'bg-[#BE185D] text-white' : 'text-[#475569] dark:text-slate-300',
              )}
            >
              Room Grid
            </button>
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className={cn(
                'rounded-lg px-3 py-1 text-[12.5px] font-semibold cursor-pointer',
                effectiveShowCalendar ? 'bg-[#BE185D] text-white' : 'text-[#475569] dark:text-slate-300',
              )}
            >
              Availability Calendar
            </button>
          </div>
        )}

        {/* Status Legend Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'all' as const, label: `All (${stats.total})` },
              { key: 'vacant' as const, label: `Vacant (${stats.vacant})` },
              { key: 'occupied' as const, label: `Occupied (${stats.occupied})` },
              { key: 'reserved' as const, label: `Reserved (${stats.reserved})` },
              { key: 'cleaning' as const, label: `Cleaning (${stats.cleaning})` },
              { key: 'maintenance' as const, label: `Maintenance (${stats.maintenance})` },
            ] as const
          ).map((chip) => {
            const active = statusFilter === chip.key;
            const meta = chip.key === 'all' ? null : ROOM_STATUS_META[chip.key];
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStatusFilter(chip.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:bg-rose-950/60 dark:text-rose-200'
                    : 'border-slate-200 bg-white text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                )}
              >
                {meta && (
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.dotColor }}
                  />
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Floor & Room Type Filters */}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFloorFilter('all')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[13px] font-semibold cursor-pointer',
              floorFilter === 'all'
                ? 'bg-[#BE185D] text-white'
                : 'bg-slate-100 text-[#334155] dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            All Floors
          </button>
          {floors.map((fl) => (
            <button
              key={fl}
              type="button"
              onClick={() => setFloorFilter(fl)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[13px] font-semibold cursor-pointer',
                floorFilter === fl
                  ? 'bg-[#BE185D] text-white'
                  : 'bg-slate-100 text-[#334155] dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              Floor {fl}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by room type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="ml-auto h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="all">All Room Types</option>
          {roomTypes.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>
      </div>

      {/* Floor-wise Interactive Room Grid */}
      {roomsByFloor.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-[14px] text-[#475569]">
          No rooms match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {roomsByFloor.map(([floorNum, rooms]) => (
            <div key={floorNum} className="space-y-2">
              <p className="text-[13.5px] font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                Floor {floorNum} ({rooms.length} rooms)
              </p>
              <div
                className={cn(
                  'grid gap-2.5',
                  variant === 'mobile'
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
                )}
              >
                {rooms.map((rm) => {
                  const meta = ROOM_STATUS_META[rm.status];
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(rm.id);
                        setConflictError(null);
                        setGuestName('');
                      }}
                      className={cn(
                        'flex flex-col justify-between rounded-xl border p-3 text-left transition-colors cursor-pointer',
                        meta.cardClass,
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[16px] font-bold text-[#0F172A] tabular-nums dark:text-white">
                          Room {rm.roomNumber}
                        </span>
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[11.5px] font-semibold',
                            meta.badgeClass,
                          )}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] font-medium text-[#334155] dark:text-slate-200">
                        {rm.roomType}
                      </p>
                      {rm.guestName ? (
                        <p className="mt-1 truncate text-[12.5px] font-medium text-[#0F172A] dark:text-slate-100">
                          {rm.guestName}
                          {rm.checkOutDate ? ` · Out ${rm.checkOutDate.slice(5)}` : ''}
                        </p>
                      ) : (
                        <p className="mt-1 text-[12.5px] font-medium text-[#475569] tabular-nums dark:text-slate-400">
                          ₹{rm.pricePerNightRupees}/night · {rm.maxGuests} guests
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Room-wise 7-Day Reservation Calendar Timeline */}
      {effectiveShowCalendar && (
        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Calendar size={17} className="text-[#BE185D]" />
            <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
              7-Day Reservation Timeline
            </h3>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="bg-slate-50 text-[12px] font-semibold text-[#475569] dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  <th className="px-3.5 py-2.5">Room</th>
                  {UPCOMING_CALENDAR_DAYS.map((d) => (
                    <th key={d.iso} className="px-2.5 py-2.5 text-center">
                      <div>{d.short}</div>
                      <div className="text-[11px] font-normal text-[#64748B]">{d.weekday}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scopedRooms.map((rm) => (
                  <tr key={rm.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-[#0F172A] dark:text-white">
                      <div>Rm {rm.roomNumber}</div>
                      <div className="text-[11.5px] font-normal text-[#64748B]">{rm.roomType}</div>
                    </td>
                    {UPCOMING_CALENDAR_DAYS.map((d) => {
                      const inSpan =
                        rm.checkInDate &&
                        rm.checkOutDate &&
                        d.iso >= rm.checkInDate &&
                        d.iso < rm.checkOutDate;
                      const isMaint = rm.status === 'maintenance';
                      const isClean = rm.status === 'cleaning' && d.iso === '2026-12-27';
                      return (
                        <td key={d.iso} className="px-1.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRoomId(rm.id);
                              setCheckInDate(d.iso);
                            }}
                            className={cn(
                              'w-full rounded-lg px-2 py-1.5 text-[11.5px] font-semibold cursor-pointer',
                              isMaint
                                ? 'bg-rose-100 text-[#DC2626]'
                                : isClean
                                  ? 'bg-violet-100 text-[#7C3AED]'
                                  : inSpan
                                    ? rm.status === 'occupied'
                                      ? 'bg-blue-100 text-[#1D4ED8]'
                                      : 'bg-amber-100 text-[#B45309]'
                                    : 'bg-emerald-50 text-[#15803D] hover:bg-emerald-100',
                            )}
                          >
                            {isMaint
                              ? 'Maint.'
                              : isClean
                                ? 'Clean'
                                : inSpan
                                  ? rm.guestName?.split(' ')[0] || 'Booked'
                                  : 'Open'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interactive Room Detail & Management Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={cn(
                    'inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-semibold',
                    ROOM_STATUS_META[selectedRoom.status].badgeClass,
                  )}
                >
                  {ROOM_STATUS_META[selectedRoom.status].label}
                </span>
                <h3 className="mt-1.5 text-[19px] font-semibold text-[#0F172A] dark:text-white">
                  Room {selectedRoom.roomNumber} · {selectedRoom.roomType}
                </h3>
                <p className="text-[13.5px] text-[#475569] dark:text-slate-300">
                  {selectedRoom.propertyName} · Floor {selectedRoom.floor} · ₹{selectedRoom.pricePerNightRupees}/night
                </p>
              </div>
              <button
                type="button"
                aria-label="Close room modal"
                onClick={() => setSelectedRoomId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {selectedRoom.facilities.map((fac) => (
                <span
                  key={fac}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[12px] font-medium text-[#334155] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {fac}
                </span>
              ))}
            </div>

            {selectedRoom.guestName && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13.5px] dark:border-slate-800 dark:bg-slate-800/60">
                <p className="font-semibold text-[#0F172A] dark:text-white">
                  <UserCheck size={14} className="mr-1 inline text-[#1D4ED8]" />
                  {selectedRoom.guestName} ({selectedRoom.bookingCode})
                </p>
                <p className="mt-0.5 text-[#475569] dark:text-slate-300">
                  Check-in: {selectedRoom.checkInDate} → Check-out: {selectedRoom.checkOutDate}
                </p>
              </div>
            )}

            {/* Quick Room Actions */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-[13px] font-semibold text-[#334155] dark:text-slate-300">
                Room Actions &amp; Status
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedRoom.status !== 'occupied' && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = checkInRoom(selectedRoom.id);
                      if (!res.ok) {
                        setConflictError(res.error || 'Unable to check in.');
                      } else {
                        setConflictError(null);
                        addToast({ title: `Checked in Room ${selectedRoom.roomNumber}`, variant: 'success' });
                      }
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 text-[13px] font-semibold text-white cursor-pointer"
                  >
                    <DoorOpen size={14} /> Check In Guest
                  </button>
                )}
                {selectedRoom.status === 'occupied' && (
                  <button
                    type="button"
                    onClick={() => {
                      checkOutRoom(selectedRoom.id);
                      setConflictError(null);
                      addToast({
                        title: `Checked out Room ${selectedRoom.roomNumber}`,
                        description: 'Marked as Cleaning automatically.',
                        variant: 'success',
                      });
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3 text-[13px] font-semibold text-white cursor-pointer"
                  >
                    <DoorClosed size={14} /> Check Out → Cleaning
                  </button>
                )}
                {(
                  [
                    { st: 'vacant' as const, label: 'Mark Vacant', icon: CheckCircle2 },
                    { st: 'cleaning' as const, label: 'Cleaning', icon: Sparkles },
                    { st: 'maintenance' as const, label: 'Maintenance', icon: Wrench },
                  ] as const
                ).map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.st}
                      type="button"
                      onClick={() => {
                        setRoomStatus(selectedRoom.id, act.st);
                        setConflictError(null);
                        addToast({
                          title: `Room ${selectedRoom.roomNumber} → ${ROOM_STATUS_META[act.st].label}`,
                          variant: 'default',
                        });
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 px-3 text-[12.5px] font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Icon size={13} /> {act.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Assign New Reservation with Conflict Detection */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guestName.trim()) {
                  setConflictError('Enter guest name to assign a booking.');
                  return;
                }
                const res = assignRoomReservation({
                  roomId: selectedRoom.id,
                  guestName,
                  checkInDate,
                  checkOutDate,
                });
                if (!res.ok) {
                  setConflictError(res.error || 'Conflict detected.');
                } else {
                  setConflictError(null);
                  addToast({
                    title: `Room ${selectedRoom.roomNumber} reserved for ${guestName.trim()}`,
                    variant: 'success',
                  });
                  setGuestName('');
                }
              }}
              className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800"
            >
              <p className="text-[13px] font-semibold text-[#0F172A] dark:text-white">
                <BedDouble size={14} className="mr-1 inline text-[#BE185D]" /> Assign Reservation
              </p>
              <input
                type="text"
                placeholder="Guest full name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 px-3 text-[14px] dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              {conflictError && (
                <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 p-2 text-[12.5px] font-medium text-[#DC2626] dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>{conflictError}</span>
                </p>
              )}
              <button
                type="submit"
                style={{ backgroundImage: 'linear-gradient(135deg, #E11D48 0%, #BE185D 100%)' }}
                className="h-9 w-full rounded-xl text-[13.5px] font-semibold text-white cursor-pointer"
              >
                Reserve Room {selectedRoom.roomNumber}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
