import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type HotelRoomStatus = 'vacant' | 'occupied' | 'reserved' | 'cleaning' | 'maintenance';

export interface HotelRoomUnit {
  id: string;
  propertyId: string;
  propertyName: string;
  roomNumber: string;
  floor: number;
  roomType: string;
  pricePerNightRupees: number;
  maxGuests: number;
  facilities: string[];
  status: HotelRoomStatus;
  guestName?: string;
  bookingCode?: string;
  checkInDate?: string;
  checkOutDate?: string;
  isCheckInToday?: boolean;
  isCheckOutToday?: boolean;
}

export interface KitchenOperatingHours {
  establishmentId: string;
  name: string;
  from: string;
  until: string;
  isOpenNow: boolean;
}

export interface BusinessSettingsState {
  autoAcceptOrders: boolean;
  instantReservationAlerts: boolean;
  smsAlertsEnabled: boolean;
  payoutSchedule: 'daily' | 'weekly';
  gstRegistered: boolean;
}

interface BusinessOpsState {
  hotelRooms: HotelRoomUnit[];
  homestayBlockedDates: Record<string, string[]>;
  kitchenHoursByEst: Record<string, KitchenOperatingHours>;
  soldOutListingIds: Record<string, boolean>;
  settings: BusinessSettingsState;

  setRoomStatus: (roomId: string, status: HotelRoomStatus) => void;
  assignRoomReservation: (params: {
    roomId: string;
    guestName: string;
    checkInDate: string;
    checkOutDate: string;
  }) => { ok: boolean; error?: string };
  checkInRoom: (roomId: string) => { ok: boolean; error?: string };
  checkOutRoom: (roomId: string) => void;
  addRoomUnit: (room: Omit<HotelRoomUnit, 'id'>) => HotelRoomUnit;
  toggleHomestayBlockedDate: (propertyKey: string, isoDate: string) => void;
  updateKitchenHours: (establishmentId: string, patch: Partial<KitchenOperatingHours>) => void;
  toggleSoldOutListing: (listingId: string) => void;
  updateSettings: (patch: Partial<BusinessSettingsState>) => void;
}

const INITIAL_HOTEL_ROOMS: HotelRoomUnit[] = [
  {
    id: 'rm-101',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '101',
    floor: 1,
    roomType: 'Deluxe AC Room',
    pricePerNightRupees: 2200,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi', 'TV', 'Breakfast'],
    status: 'occupied',
    guestName: 'Vikramaditya Rao',
    bookingCode: 'RH-ST-9102',
    checkInDate: '2026-12-26',
    checkOutDate: '2026-12-28',
    isCheckOutToday: false,
  },
  {
    id: 'rm-102',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '102',
    floor: 1,
    roomType: 'Deluxe AC Room',
    pricePerNightRupees: 2200,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi', 'TV'],
    status: 'vacant',
  },
  {
    id: 'rm-103',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '103',
    floor: 1,
    roomType: 'Deluxe AC Room',
    pricePerNightRupees: 2200,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi', 'TV'],
    status: 'cleaning',
  },
  {
    id: 'rm-104',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '104',
    floor: 1,
    roomType: 'Standard AC Room',
    pricePerNightRupees: 1650,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi'],
    status: 'occupied',
    guestName: 'Sneha Kulkarni',
    bookingCode: 'RH-ST-9098',
    checkInDate: '2026-12-25',
    checkOutDate: '2026-12-27',
    isCheckOutToday: true,
  },
  {
    id: 'rm-201',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '201',
    floor: 2,
    roomType: 'Executive Family Suite',
    pricePerNightRupees: 3600,
    maxGuests: 4,
    facilities: ['AC', 'Wi-Fi', 'Balcony', 'Breakfast'],
    status: 'reserved',
    guestName: 'Ananya Verma',
    bookingCode: 'RH-ST-9114',
    checkInDate: '2026-12-27',
    checkOutDate: '2026-12-30',
    isCheckInToday: true,
  },
  {
    id: 'rm-202',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '202',
    floor: 2,
    roomType: 'Executive Family Suite',
    pricePerNightRupees: 3600,
    maxGuests: 4,
    facilities: ['AC', 'Wi-Fi', 'Balcony'],
    status: 'vacant',
  },
  {
    id: 'rm-203',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '203',
    floor: 2,
    roomType: 'Deluxe AC Room',
    pricePerNightRupees: 2200,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi', 'TV'],
    status: 'reserved',
    guestName: 'Rohan Mehta',
    bookingCode: 'RH-ST-9119',
    checkInDate: '2026-12-28',
    checkOutDate: '2026-12-29',
  },
  {
    id: 'rm-204',
    propertyId: 'stp-stay-indore-palace',
    propertyName: 'Malwa Grand Palace Hotel',
    roomNumber: '204',
    floor: 2,
    roomType: 'Deluxe AC Room',
    pricePerNightRupees: 2200,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi'],
    status: 'maintenance',
  },
  {
    id: 'rm-301',
    propertyId: 'stp-stay-palasia-comfort',
    propertyName: 'Palasia Comfort Residency',
    roomNumber: '301',
    floor: 3,
    roomType: 'Executive Room',
    pricePerNightRupees: 2100,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi', 'Work Desk'],
    status: 'vacant',
  },
  {
    id: 'rm-302',
    propertyId: 'stp-stay-palasia-comfort',
    propertyName: 'Palasia Comfort Residency',
    roomNumber: '302',
    floor: 3,
    roomType: 'Executive Room',
    pricePerNightRupees: 2100,
    maxGuests: 2,
    facilities: ['AC', 'Wi-Fi'],
    status: 'reserved',
    guestName: 'Kabir Jain',
    bookingCode: 'RH-ST-9122',
    checkInDate: '2026-12-27',
    checkOutDate: '2026-12-29',
    isCheckInToday: true,
  },
  {
    id: 'rm-303',
    propertyId: 'stp-stay-ujjain-heritage',
    propertyName: 'Avantika Regency Hotel',
    roomNumber: '101',
    floor: 1,
    roomType: 'Heritage Deluxe Room',
    pricePerNightRupees: 2450,
    maxGuests: 3,
    facilities: ['AC', 'Wi-Fi', 'Parking'],
    status: 'occupied',
    guestName: 'Meera Iyer',
    bookingCode: 'RH-ST-9089',
    checkInDate: '2026-12-26',
    checkOutDate: '2026-12-28',
  },
  {
    id: 'rm-304',
    propertyId: 'stp-stay-ujjain-heritage',
    propertyName: 'Avantika Regency Hotel',
    roomNumber: '102',
    floor: 1,
    roomType: 'Heritage Deluxe Room',
    pricePerNightRupees: 2450,
    maxGuests: 3,
    facilities: ['AC', 'Wi-Fi', 'Parking'],
    status: 'vacant',
  },
];

const INITIAL_KITCHEN_HOURS: Record<string, KitchenOperatingHours> = {
  'est-food-annapurna': {
    establishmentId: 'est-food-annapurna',
    name: 'Annapurna Family Restaurant',
    from: '08:00',
    until: '22:30',
    isOpenNow: true,
  },
  'est-food-sunita-tiffin': {
    establishmentId: 'est-food-sunita-tiffin',
    name: 'Sunita Tiffin Service',
    from: '07:30',
    until: '21:00',
    isOpenNow: true,
  },
  'est-food-palasia-cloud': {
    establishmentId: 'est-food-palasia-cloud',
    name: 'Palasia Cloud Kitchen',
    from: '11:00',
    until: '23:30',
    isOpenNow: true,
  },
};

export const useBusinessOpsStore = create<BusinessOpsState>()(
  persist(
    (set, get) => ({
      hotelRooms: INITIAL_HOTEL_ROOMS,
      homestayBlockedDates: {
        default: ['2026-12-30'],
      },
      kitchenHoursByEst: INITIAL_KITCHEN_HOURS,
      soldOutListingIds: {},
      settings: {
        autoAcceptOrders: false,
        instantReservationAlerts: true,
        smsAlertsEnabled: true,
        payoutSchedule: 'daily',
        gstRegistered: true,
      },

      setRoomStatus: (roomId, status) =>
        set((state) => ({
          hotelRooms: state.hotelRooms.map((r) => {
            if (r.id !== roomId) return r;
            if (status === 'vacant' || status === 'cleaning' || status === 'maintenance') {
              return {
                ...r,
                status,
                guestName: undefined,
                bookingCode: undefined,
                checkInDate: undefined,
                checkOutDate: undefined,
                isCheckInToday: false,
                isCheckOutToday: false,
              };
            }
            return { ...r, status };
          }),
        })),

      assignRoomReservation: ({ roomId, guestName, checkInDate, checkOutDate }) => {
        const room = get().hotelRooms.find((r) => r.id === roomId);
        if (!room) return { ok: false, error: 'Room not found.' };
        if (room.status === 'maintenance' || room.status === 'cleaning') {
          return {
            ok: false,
            error: `Room ${room.roomNumber} is currently marked ${room.status}. Mark it Vacant before assigning a booking.`,
          };
        }
        if (
          (room.status === 'occupied' || room.status === 'reserved') &&
          room.checkInDate &&
          room.checkOutDate
        ) {
          const overlaps = checkInDate < room.checkOutDate && checkOutDate > room.checkInDate;
          if (overlaps) {
            return {
              ok: false,
              error: `Booking conflict: Room ${room.roomNumber} is already ${room.status} (${room.checkInDate} to ${room.checkOutDate}).`,
            };
          }
        }
        const code = `RH-ST-${Math.floor(9200 + Math.random() * 700)}`;
        set((state) => ({
          hotelRooms: state.hotelRooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: 'reserved',
                  guestName: guestName.trim(),
                  bookingCode: code,
                  checkInDate,
                  checkOutDate,
                  isCheckInToday: checkInDate === '2026-12-27',
                  isCheckOutToday: false,
                }
              : r,
          ),
        }));
        return { ok: true };
      },

      checkInRoom: (roomId) => {
        const room = get().hotelRooms.find((r) => r.id === roomId);
        if (!room) return { ok: false, error: 'Room not found.' };
        if (room.status === 'maintenance' || room.status === 'cleaning') {
          return {
            ok: false,
            error: `Cannot check in while Room ${room.roomNumber} is under ${room.status}.`,
          };
        }
        if (room.status === 'occupied') {
          return { ok: false, error: `Room ${room.roomNumber} is already occupied.` };
        }
        set((state) => ({
          hotelRooms: state.hotelRooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: 'occupied',
                  guestName: r.guestName || 'Walk-in Guest',
                  bookingCode: r.bookingCode || `RH-ST-${Math.floor(9200 + Math.random() * 700)}`,
                  checkInDate: r.checkInDate || '2026-12-27',
                  checkOutDate: r.checkOutDate || '2026-12-29',
                  isCheckInToday: true,
                }
              : r,
          ),
        }));
        return { ok: true };
      },

      checkOutRoom: (roomId) =>
        set((state) => ({
          hotelRooms: state.hotelRooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: 'cleaning',
                  guestName: undefined,
                  bookingCode: undefined,
                  checkInDate: undefined,
                  checkOutDate: undefined,
                  isCheckInToday: false,
                  isCheckOutToday: false,
                }
              : r,
          ),
        })),

      addRoomUnit: (room) => {
        const created: HotelRoomUnit = { ...room, id: `rm-${Date.now()}` };
        set((state) => ({ hotelRooms: [...state.hotelRooms, created] }));
        return created;
      },

      toggleHomestayBlockedDate: (propertyKey, isoDate) =>
        set((state) => {
          const existing = state.homestayBlockedDates[propertyKey] ?? [];
          const has = existing.includes(isoDate);
          return {
            homestayBlockedDates: {
              ...state.homestayBlockedDates,
              [propertyKey]: has
                ? existing.filter((d) => d !== isoDate)
                : [...existing, isoDate],
            },
          };
        }),

      updateKitchenHours: (establishmentId, patch) =>
        set((state) => ({
          kitchenHoursByEst: {
            ...state.kitchenHoursByEst,
            [establishmentId]: {
              ...(state.kitchenHoursByEst[establishmentId] ?? {
                establishmentId,
                name: 'Food Kitchen',
                from: '09:00',
                until: '22:00',
                isOpenNow: true,
              }),
              ...patch,
            },
          },
        })),

      toggleSoldOutListing: (listingId) =>
        set((state) => ({
          soldOutListingIds: {
            ...state.soldOutListingIds,
            [listingId]: !state.soldOutListingIds[listingId],
          },
        })),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),
    }),
    {
      name: 'rahi-business-ops-v1',
    },
  ),
);
