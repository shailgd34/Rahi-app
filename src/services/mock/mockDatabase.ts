import { INITIAL_MOCK_DATABASE, type MockDatabaseSnapshot } from './seedData';
import { getExportRuntime } from '@/stores/exportSupport';

const STORAGE_KEY = 'rahi-mock-db-v1';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

class MockDatabase {
  private cache: MockDatabaseSnapshot | null = null;

  public read(): MockDatabaseSnapshot {
    const exp = getExportRuntime();
    if (exp?.mockDb) return exp.mockDb;
    if (this.cache) return this.cache;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDatabaseSnapshot;
        if (parsed && parsed.version === INITIAL_MOCK_DATABASE.version) {
          // Backfill seeded user & provider portraits and concise titles for existing localStorage sessions
          const seedUserMap = new Map(INITIAL_MOCK_DATABASE.users.map((u) => [u.id, u]));
          parsed.users = parsed.users.map((u) => {
            const seedMatch = seedUserMap.get(u.id);
            if (!seedMatch) return u;
            return {
              ...u,
              avatarUrl: u.avatarUrl || seedMatch.avatarUrl,
              phoneVerified: u.phoneVerified ?? seedMatch.phoneVerified,
              emailVerified: u.emailVerified ?? seedMatch.emailVerified,
              providerOnboardingCompleted:
                u.providerOnboardingCompleted ?? seedMatch.providerOnboardingCompleted,
            };
          });
          const seedProviderMap = new Map(INITIAL_MOCK_DATABASE.providers.map((p) => [p.id, p]));
          parsed.providers = parsed.providers.map((p) => {
            const seedMatch = seedProviderMap.get(p.id);
            if (!seedMatch) return p;
            return {
              ...p,
              avatarUrl: p.avatarUrl || seedMatch.avatarUrl,
              identityMethod: p.identityMethod ?? seedMatch.identityMethod,
              identityState: p.identityState ?? seedMatch.identityState,
              identityConsentAccepted:
                p.identityConsentAccepted ?? seedMatch.identityConsentAccepted,
              hasPublishedService: p.hasPublishedService ?? seedMatch.hasPublishedService,
            };
          });
          const seedListingMap = new Map(INITIAL_MOCK_DATABASE.listings.map((l) => [l.id, l]));
          parsed.listings = parsed.listings.map((l) => {
            const seedMatch = seedListingMap.get(l.id);
            return seedMatch
              ? {
                  ...l,
                  title: seedMatch.title,
                  description: seedMatch.description,
                  images: seedMatch.images,
                  priceMinor: seedMatch.priceMinor,
                  ...(seedMatch.category === 'food' && l.category === 'food'
                    ? {
                        establishmentId: l.establishmentId ?? seedMatch.establishmentId,
                        menuCategory: l.menuCategory ?? seedMatch.menuCategory,
                        isAvailableToday: l.isAvailableToday ?? seedMatch.isAvailableToday ?? true,
                        pickupPriceMinor: l.pickupPriceMinor ?? seedMatch.pickupPriceMinor,
                        deliveryPriceMinor: l.deliveryPriceMinor ?? seedMatch.deliveryPriceMinor,
                        deliveryRadiusKm: l.deliveryRadiusKm ?? seedMatch.deliveryRadiusKm,
                        deliveryFrom: l.deliveryFrom ?? seedMatch.deliveryFrom,
                        deliveryUntil: l.deliveryUntil ?? seedMatch.deliveryUntil,
                        pickupInstructions: l.pickupInstructions ?? seedMatch.pickupInstructions,
                        portionSize: seedMatch.portionSize,
                        availableFrom: seedMatch.availableFrom,
                        availableUntil: seedMatch.availableUntil,
                        cuisine: seedMatch.cuisine,
                        dietary: seedMatch.dietary,
                      }
                    : {}),
                  ...(seedMatch.category === 'ride' && l.category === 'ride'
                    ? {
                        origin: seedMatch.origin,
                        destination: seedMatch.destination,
                        routeStops: seedMatch.routeStops,
                        dropoffPoints: seedMatch.dropoffPoints,
                      }
                    : {}),
                }
              : l;
          });
          for (const seedListing of INITIAL_MOCK_DATABASE.listings) {
            if (!parsed.listings.some((l) => l.id === seedListing.id)) {
              parsed.listings.push(deepClone(seedListing));
            }
          }
          if (parsed.appSettings && !parsed.appSettings.commissionConfig) {
            parsed.appSettings.commissionConfig = deepClone(
              INITIAL_MOCK_DATABASE.appSettings.commissionConfig,
            );
          }
          if (!parsed.foodEstablishments) {
            parsed.foodEstablishments = deepClone(INITIAL_MOCK_DATABASE.foodEstablishments);
          }
          if (!parsed.stayProperties) {
            parsed.stayProperties = deepClone(INITIAL_MOCK_DATABASE.stayProperties);
          }
          if (!parsed.bookings) {
            parsed.bookings = deepClone(INITIAL_MOCK_DATABASE.bookings);
          }
          if (!parsed.settlements) {
            parsed.settlements = deepClone(INITIAL_MOCK_DATABASE.settlements);
          }
          if (parsed.appSettings && !parsed.appSettings.listingPlansByCategory) {
            parsed.appSettings.listingPlansByCategory = deepClone(
              INITIAL_MOCK_DATABASE.appSettings.listingPlansByCategory,
            );
          }
          if (!parsed.providerReviews) {
            parsed.providerReviews = deepClone(INITIAL_MOCK_DATABASE.providerReviews);
          }
          if (!parsed.referrals) {
            parsed.referrals = deepClone(INITIAL_MOCK_DATABASE.referrals);
            for (const refTx of INITIAL_MOCK_DATABASE.transactions.filter(
              (t) => t.purpose === 'referral_reward',
            )) {
              if (!parsed.transactions.some((t) => t.id === refTx.id)) {
                parsed.transactions.unshift(deepClone(refTx));
              }
            }
          }
          // Upgrade stale pre-redesign notifications for existing localStorage sessions
          const targetNotifSchema = INITIAL_MOCK_DATABASE.notificationsSchemaVersion ?? 2;
          if ((parsed.notificationsSchemaVersion ?? 1) < targetNotifSchema) {
            const seedNotifIds = new Set(INITIAL_MOCK_DATABASE.notifications.map((n) => n.id));
            const customNotifs = (parsed.notifications ?? []).filter(
              (n) => !seedNotifIds.has(n.id) && !/Receipt RHI-/i.test(n.body),
            );
            parsed.notifications = [
              ...customNotifs,
              ...deepClone(INITIAL_MOCK_DATABASE.notifications),
            ];
            parsed.notificationsSchemaVersion = targetNotifSchema;
            this.write(parsed);
          }
          this.cache = parsed;
          return parsed;
        }
      }
    } catch {
      // Fallback to seed snapshot if localStorage is unavailable or corrupted
    }
    const seed = deepClone(INITIAL_MOCK_DATABASE);
    this.write(seed);
    return seed;
  }

  public write(next: MockDatabaseSnapshot): void {
    const exp = getExportRuntime();
    if (exp) {
      exp.mockDb = next;
      return;
    }
    this.cache = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors in restricted browsers
    }
  }

  public update(mutator: (draft: MockDatabaseSnapshot) => void): MockDatabaseSnapshot {
    const draft = deepClone(this.read());
    mutator(draft);
    this.write(draft);
    return draft;
  }

  public reset(): MockDatabaseSnapshot {
    const fresh = deepClone(INITIAL_MOCK_DATABASE);
    this.write(fresh);
    return fresh;
  }
}

export const mockDb = new MockDatabase();
