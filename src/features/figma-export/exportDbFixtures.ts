import { INITIAL_MOCK_DATABASE, type MockDatabaseSnapshot } from '@/services/mock/seedData';
import type {
  Listing,
  ListingStatus,
  Transaction,
  User,
  VerificationStatus,
} from '@/types/domain';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export const CUSTOMER_USER: User = deepClone(INITIAL_MOCK_DATABASE.users[0]!);
export const PROVIDER_USER: User = deepClone(INITIAL_MOCK_DATABASE.users[1]!);
export const PROVIDER_SECOND_USER: User = deepClone(INITIAL_MOCK_DATABASE.users[2]!);
export const FRESH_PROVIDER_USER: User = {
  id: 'usr-provider-fresh',
  name: 'Kavita Verma',
  phone: '9826099001',
  email: 'kavita.verma@example.in',
  roles: ['customer', 'provider'],
  activeRole: 'provider',
  preferredLanguage: 'en',
  homeLocation: PRESET_INDIAN_LOCATIONS[0]!,
  savedAddresses: [],
  blockedUserIds: [],
  onboardingCompleted: true,
  profileCompleted: true,
  isDemoAccount: true,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
};

export function createBaseMockDb(mutator?: (draft: MockDatabaseSnapshot) => void): MockDatabaseSnapshot {
  const clone = deepClone(INITIAL_MOCK_DATABASE);

  const extraTx: Transaction[] = [
    {
      id: 'tx-export-failed',
      userId: 'usr-customer-1',
      listingId: 'lst-stay-1',
      listingTitle: 'Bright 1BHK Flat near Holkar College',
      category: 'stay',
      purpose: 'booking_payment',
      amountMinor: 756000,
      currency: 'INR',
      method: 'upi_mock',
      status: 'failed',
      receiptNumber: 'RHI-2026-F101',
      failureReason: 'Payment declined by issuing bank.',
      createdAt: '2026-12-16T11:20:00.000Z',
      updatedAt: '2026-12-16T11:20:00.000Z',
    },
    {
      id: 'tx-export-pending',
      userId: 'usr-customer-1',
      listingId: 'lst-ride-2',
      listingTitle: 'Indore to Bhopal Morning Sedan',
      category: 'ride',
      purpose: 'booking_payment',
      amountMinor: 42560,
      currency: 'INR',
      method: 'upi_mock',
      status: 'pending',
      receiptNumber: 'RHI-2026-P102',
      createdAt: '2026-12-16T14:15:00.000Z',
      updatedAt: '2026-12-16T14:15:00.000Z',
    },
    {
      id: 'tx-refund-req',
      userId: 'usr-customer-1',
      listingId: 'lst-stay-1',
      listingTitle: 'Bright 1BHK Flat near Holkar College',
      category: 'stay',
      purpose: 'booking_payment',
      amountMinor: 756000,
      currency: 'INR',
      method: 'upi_mock',
      status: 'refund_requested',
      receiptNumber: 'RHI-2026-R103',
      refundReason: 'Booking cancelled prior to check-in',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-16T16:00:00.000Z',
    },
    {
      id: 'tx-refund-app',
      userId: 'usr-customer-1',
      listingId: 'lst-ride-1',
      listingTitle: 'Indore → Bhopal Express Carpool',
      category: 'ride',
      purpose: 'booking_payment',
      amountMinor: 42560,
      currency: 'INR',
      method: 'wallet_mock',
      status: 'refunded',
      receiptNumber: 'RHI-2026-R104',
      refundReason: 'Ride was cancelled by driver prior to departure',
      createdAt: '2026-12-14T08:00:00.000Z',
      updatedAt: '2026-12-14T09:00:00.000Z',
    },
    {
      id: 'tx-refund-rej',
      userId: 'usr-customer-1',
      listingId: 'lst-food-1',
      listingTitle: 'Homemade Satvik Lunch Thali',
      category: 'food',
      purpose: 'booking_payment',
      amountMinor: 13200,
      currency: 'INR',
      method: 'card_mock',
      status: 'succeeded',
      receiptNumber: 'RHI-2026-R105',
      refundReason: 'Refund declined: order was already handed over and verified.',
      createdAt: '2026-12-13T10:00:00.000Z',
      updatedAt: '2026-12-13T12:00:00.000Z',
    },
  ];
  clone.transactions.push(...extraTx);

  const baseFood = clone.listings.find((l) => l.id === 'lst-food-1')!;
  const baseRide = clone.listings.find((l) => l.id === 'lst-ride-1')!;
  const baseStay = clone.listings.find((l) => l.id === 'lst-stay-1')!;

  const cloneListing = (
    source: Listing,
    id: string,
    status: ListingStatus,
    patch?: Partial<Listing>,
  ): Listing =>
    ({
      ...deepClone(source),
      id,
      status,
      ...patch,
    }) as Listing;

  clone.listings.push(
    cloneListing(baseFood, 'lst-food-sold-out', 'sold_out', { availableServings: 0 } as Partial<Listing>),
    cloneListing(baseRide, 'lst-ride-full', 'sold_out', { availableSeats: 0 } as Partial<Listing>),
    cloneListing(baseStay, 'lst-stay-unavail', 'unavailable'),
    cloneListing(baseFood, 'lst-food-draft', 'draft'),
    cloneListing(baseFood, 'lst-food-paused', 'paused'),
    cloneListing(baseStay, 'lst-stay-expired', 'expired'),
    cloneListing(baseRide, 'lst-ride-rejected', 'rejected', {
      rejectionReason: 'Vehicle number plate unclear in verification upload.',
    }),
    cloneListing(baseRide, 'lst-ride-completed', 'completed'),
  );

  const conv1 = clone.conversations.find((c) => c.id === 'conv-1');
  if (conv1) {
    conv1.unreadCount = 2;
  }
  clone.messages.push(
    {
      id: 'msg-exp-img-1',
      conversationId: 'conv-1',
      senderId: 'usr-provider-1',
      type: 'image',
      text: 'Fresh sabzi, dal, and rotis packed neatly for today.',
      imageUrl: '/assets/food/food-thali.jpg',
      imageCaption: 'Today lunch box ready at 12:15 PM',
      status: 'delivered',
      createdAt: '2026-12-17T06:45:00.000Z',
    },
    {
      id: 'msg-exp-voice-1',
      conversationId: 'conv-1',
      senderId: 'usr-provider-1',
      type: 'voice',
      text: 'Namaste, aap 12:30 baje pickup kar sakte hain.',
      voiceUrl: 'mock-voice-note',
      voiceDurationSec: 8,
      voiceWaveform: [0.3, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4, 0.75, 0.55, 0.85, 0.45, 0.6],
      status: 'delivered',
      createdAt: '2026-12-17T06:46:00.000Z',
    },
  );

  if (mutator) mutator(clone);
  return clone;
}

export function createVerificationMockDb(status: VerificationStatus): MockDatabaseSnapshot {
  return createBaseMockDb((draft) => {
    const prv = draft.providers.find((p) => p.userId === 'usr-provider-1');
    if (prv) {
      prv.verificationStatus = status;
      prv.categoryVerification = {
        food: status,
        ride: status === 'approved' ? 'approved' : 'unverified',
        stay: status === 'approved' ? 'approved' : 'unverified',
      };
      if (status !== 'approved') {
        prv.verifiedAt = undefined;
      }
    }
    const req = draft.verificationRequests.find((r) => r.providerId === 'prv-1');
    if (req) {
      req.status = status;
      if (status === 'rejected') {
        req.reviewerNote = 'Name on ID photo was partially blurred. Retake with clear lighting.';
      }
      if (status === 'info_required') {
        req.reviewerNote = 'Please capture the reverse side of your government ID.';
      }
    }
  });
}
