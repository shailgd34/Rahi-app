import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WeekdayCode } from '@/types/domain';

export type TaxiTripTypeId = 'local' | 'outstation' | 'hourly' | 'airport';

export interface TaxiServiceItem {
  id: string;
  providerId: string;
  businessOrDriverName: string;
  serviceCity: string;
  serviceArea: string;
  vehicleName: string;
  vehicleCategory: 'hatchback' | 'sedan' | 'suv' | 'two_wheeler';
  registrationNumber: string;
  passengerCapacity: number;
  facilities: string[];
  photoUrl: string;
  verified: boolean;
  rating: number;
  tripTypes: TaxiTripTypeId[];
  rates: {
    localPerKm?: number;
    outstationPerKm?: number;
    hourlyRate?: number;
    airportPrice?: number;
    minBookingCharge?: number;
    waitingChargePerHr?: number;
    tollsPolicy?: string;
  };
  availableDays: WeekdayCode[];
  available24Hours: boolean;
  workingHoursFrom: string;
  workingHoursUntil: string;
  isAvailable: boolean;
  driverName: string;
  driverPhone: string;
  createdAt: string;
}

export interface TaxiDriverRecord {
  id: string;
  name: string;
  phone: string;
  licenceNumber: string;
  vehicleAssigned?: string;
  available: boolean;
}

export interface TaxiRideRequest {
  id: string;
  taxiServiceId: string;
  taxiBusinessName: string;
  vehicleName: string;
  customerName: string;
  pickupLocation: string;
  destination: string;
  travelDate: string;
  travelTime: string;
  passengers: number;
  tripStyle: 'one_way' | 'round_trip';
  notes?: string;
  status: 'requested' | 'quoted' | 'rejected' | 'confirmed' | 'paid' | 'completed';
  quotedFareRupees?: number;
  quoteNote?: string;
  otpCode?: string;
  createdAt: string;
}

interface TaxiPrototypeState {
  taxiServices: TaxiServiceItem[];
  taxiDrivers: TaxiDriverRecord[];
  rideRequests: TaxiRideRequest[];
  addTaxiService: (service: Omit<TaxiServiceItem, 'id' | 'createdAt' | 'rating' | 'verified'>) => TaxiServiceItem;
  toggleTaxiAvailability: (id: string) => void;
  assignDriverToVehicle: (vehicleId: string, driverName: string, driverPhone: string) => void;
  addTaxiDriver: (driver: Omit<TaxiDriverRecord, 'id'>) => TaxiDriverRecord;
  toggleDriverAvailability: (driverId: string) => void;
  submitRideRequest: (req: Omit<TaxiRideRequest, 'id' | 'createdAt' | 'status'>) => TaxiRideRequest;
  sendQuotation: (requestId: string, quotedFareRupees: number, quoteNote?: string) => void;
  rejectQuotation: (requestId: string, reason?: string) => void;
  confirmAndPayQuotation: (requestId: string) => void;
  markTripCompleted: (requestId: string) => void;
}

const ALL_DAYS: WeekdayCode[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const INITIAL_TAXI_SERVICES: TaxiServiceItem[] = [
  {
    id: 'taxi-indore-dzire',
    providerId: 'prv-2',
    businessOrDriverName: 'Malwa Comfort Cabs',
    serviceCity: 'Indore',
    serviceArea: 'Vijay Nagar & All Indore',
    vehicleName: 'Maruti Dzire Sedan',
    vehicleCategory: 'sedan',
    registrationNumber: 'MP09 TA 4821',
    passengerCapacity: 4,
    facilities: ['AC', 'Luggage space', 'Charging port', 'Music system'],
    photoUrl: '/assets/rides/taxi-dzire.webp',
    verified: true,
    rating: 4.9,
    tripTypes: ['local', 'outstation', 'hourly', 'airport'],
    rates: {
      localPerKm: 16,
      outstationPerKm: 13,
      hourlyRate: 350,
      airportPrice: 499,
      minBookingCharge: 250,
      waitingChargePerHr: 100,
      tollsPolicy: 'Actual tolls & parking billed separately',
    },
    availableDays: ALL_DAYS,
    available24Hours: true,
    workingHoursFrom: '00:00',
    workingHoursUntil: '23:59',
    isAvailable: true,
    driverName: 'Mahesh Solanki',
    driverPhone: '+91 98260 55410',
    createdAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'taxi-indore-innova',
    providerId: 'prv-2',
    businessOrDriverName: 'Avantika City Taxis',
    serviceCity: 'Indore',
    serviceArea: 'Palasia, Bhawarkua & Airport',
    vehicleName: 'Toyota Innova Crysta',
    vehicleCategory: 'suv',
    registrationNumber: 'MP09 TD 9044',
    passengerCapacity: 6,
    facilities: ['AC', 'Luggage space', 'Charging port'],
    photoUrl: '/assets/rides/taxi-innova-suv.webp',
    verified: true,
    rating: 4.8,
    tripTypes: ['outstation', 'hourly', 'airport'],
    rates: {
      outstationPerKm: 18,
      hourlyRate: 550,
      airportPrice: 699,
      minBookingCharge: 500,
      waitingChargePerHr: 150,
      tollsPolicy: 'Customer pays state & highway tolls',
    },
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    available24Hours: false,
    workingHoursFrom: '06:00',
    workingHoursUntil: '23:00',
    isAvailable: true,
    driverName: 'Suresh Patidar',
    driverPhone: '+91 98260 77812',
    createdAt: '2026-12-21T10:30:00.000Z',
  },
];

const INITIAL_DRIVERS: TaxiDriverRecord[] = [
  {
    id: 'drv-mahesh',
    name: 'Mahesh Solanki',
    phone: '9826055410',
    licenceNumber: 'MP09 20190045123',
    vehicleAssigned: 'Maruti Dzire Sedan',
    available: true,
  },
  {
    id: 'drv-suresh',
    name: 'Suresh Patidar',
    phone: '9826077812',
    licenceNumber: 'MP09 20200081744',
    vehicleAssigned: 'Toyota Innova Crysta',
    available: true,
  },
];

const INITIAL_REQUESTS: TaxiRideRequest[] = [
  {
    id: 'treq-101',
    taxiServiceId: 'taxi-indore-dzire',
    taxiBusinessName: 'Malwa Comfort Cabs',
    vehicleName: 'Maruti Dzire Sedan',
    customerName: 'Aarav Sharma',
    pickupLocation: 'Vijay Nagar Square, Indore',
    destination: 'Devi Ahilyabai Holkar Airport',
    travelDate: '2026-12-28',
    travelTime: '06:30',
    passengers: 2,
    tripStyle: 'one_way',
    notes: '2 medium trolley bags',
    status: 'requested',
    createdAt: '2026-12-27T04:15:00.000Z',
  },
  {
    id: 'treq-102',
    taxiServiceId: 'taxi-indore-innova',
    taxiBusinessName: 'Avantika City Taxis',
    vehicleName: 'Toyota Innova Crysta',
    customerName: 'Priya Joshi',
    pickupLocation: 'New Palasia, Indore',
    destination: 'Mahakaleshwar Temple, Ujjain',
    travelDate: '2026-12-29',
    travelTime: '07:00',
    passengers: 5,
    tripStyle: 'round_trip',
    status: 'quoted',
    quotedFareRupees: 2150,
    quoteNote: 'Includes 8 hrs round trip · Driver & fuel included',
    createdAt: '2026-12-27T03:00:00.000Z',
  },
  {
    id: 'treq-103',
    taxiServiceId: 'taxi-indore-dzire',
    taxiBusinessName: 'Malwa Comfort Cabs',
    vehicleName: 'Maruti Dzire Sedan',
    customerName: 'Neha Gupta',
    pickupLocation: 'Rajwada, Indore',
    destination: 'Pithampur Industrial Area',
    travelDate: '2026-12-28',
    travelTime: '09:30',
    passengers: 3,
    tripStyle: 'round_trip',
    status: 'paid',
    quotedFareRupees: 1450,
    quoteNote: 'Confirmed full-day return cab',
    otpCode: '4829',
    createdAt: '2026-12-26T14:20:00.000Z',
  },
  {
    id: 'treq-104',
    taxiServiceId: 'taxi-indore-dzire',
    taxiBusinessName: 'Malwa Comfort Cabs',
    vehicleName: 'Maruti Dzire Sedan',
    customerName: 'Devansh Tiwari',
    pickupLocation: 'Bhawarkua, Indore',
    destination: 'Dewas Bypass',
    travelDate: '2026-12-25',
    travelTime: '14:00',
    passengers: 2,
    tripStyle: 'one_way',
    status: 'completed',
    quotedFareRupees: 880,
    quoteNote: 'Completed smoothly',
    createdAt: '2026-12-25T08:00:00.000Z',
  },
  {
    id: 'treq-105',
    taxiServiceId: 'taxi-indore-innova',
    taxiBusinessName: 'Avantika City Taxis',
    vehicleName: 'Toyota Innova Crysta',
    customerName: 'Karan Malhotra',
    pickupLocation: 'Palasia, Indore',
    destination: 'Bhopal MP Nagar',
    travelDate: '2026-12-26',
    travelTime: '10:00',
    passengers: 6,
    tripStyle: 'round_trip',
    status: 'rejected',
    quotedFareRupees: 4200,
    quoteNote: 'Customer declined outstation quote',
    createdAt: '2026-12-26T07:30:00.000Z',
  },
];

export const useTaxiPrototypeStore = create<TaxiPrototypeState>()(
  persist(
    (set) => ({
      taxiServices: INITIAL_TAXI_SERVICES,
      taxiDrivers: INITIAL_DRIVERS,
      rideRequests: INITIAL_REQUESTS,

      addTaxiService: (service) => {
        const created: TaxiServiceItem = {
          ...service,
          id: `taxi-${Date.now()}`,
          verified: true,
          rating: 4.9,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          taxiServices: [created, ...state.taxiServices],
        }));
        return created;
      },

      toggleTaxiAvailability: (id) =>
        set((state) => ({
          taxiServices: state.taxiServices.map((s) =>
            s.id === id ? { ...s, isAvailable: !s.isAvailable } : s,
          ),
        })),

      assignDriverToVehicle: (vehicleId, driverName, driverPhone) =>
        set((state) => ({
          taxiServices: state.taxiServices.map((s) =>
            s.id === vehicleId ? { ...s, driverName, driverPhone } : s,
          ),
        })),

      addTaxiDriver: (driver) => {
        const created: TaxiDriverRecord = {
          ...driver,
          id: `drv-${Date.now()}`,
        };
        set((state) => ({
          taxiDrivers: [created, ...state.taxiDrivers],
        }));
        return created;
      },

      toggleDriverAvailability: (driverId) =>
        set((state) => ({
          taxiDrivers: state.taxiDrivers.map((d) =>
            d.id === driverId ? { ...d, available: !d.available } : d,
          ),
        })),

      submitRideRequest: (req) => {
        const created: TaxiRideRequest = {
          ...req,
          id: `treq-${Date.now()}`,
          status: 'requested',
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          rideRequests: [created, ...state.rideRequests],
        }));
        return created;
      },

      sendQuotation: (requestId, quotedFareRupees, quoteNote) =>
        set((state) => ({
          rideRequests: state.rideRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: 'quoted',
                  quotedFareRupees,
                  quoteNote: quoteNote || 'Includes fuel & driver allowance. Tolls at actuals.',
                }
              : r,
          ),
        })),

      rejectQuotation: (requestId, reason) =>
        set((state) => ({
          rideRequests: state.rideRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: 'rejected',
                  quoteNote: reason || 'Declined by provider',
                }
              : r,
          ),
        })),

      confirmAndPayQuotation: (requestId) =>
        set((state) => ({
          rideRequests: state.rideRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: 'paid',
                  otpCode: r.otpCode || String(Math.floor(1000 + Math.random() * 9000)),
                }
              : r,
          ),
        })),

      markTripCompleted: (requestId) =>
        set((state) => ({
          rideRequests: state.rideRequests.map((r) =>
            r.id === requestId ? { ...r, status: 'completed' } : r,
          ),
        })),
    }),
    { name: 'rahi-taxi-prototype-v1' },
  ),
);
