import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FoodListing } from '@/types/domain';
import { getFoodFulfillmentPriceMinor } from '@/utils/pricing';

export interface FoodCartLineItem {
  listingId: string;
  title: string;
  image?: string;
  menuCategory?: string;
  portionSize?: string;
  quantity: number;
  maxAvailableServings: number;
  fulfillmentOptions: ('pickup' | 'local_delivery')[];
  pickupPriceMinor: number;
  deliveryPriceMinor: number;
  deliveryRadiusKm?: number;
  availableFrom: string;
  availableUntil: string;
  deliveryFrom?: string;
  deliveryUntil?: string;
}

interface FoodCartState {
  establishmentId: string | null;
  establishmentName: string | null;
  providerId: string | null;
  fulfillmentMode: 'pickup' | 'delivery';
  items: FoodCartLineItem[];
  setFulfillmentMode: (mode: 'pickup' | 'delivery') => void;
  addOrIncrementItem: (params: {
    establishmentId: string;
    establishmentName: string;
    providerId: string;
    listing: FoodListing;
    preferredMode?: 'pickup' | 'delivery';
    replaceIfDifferentEstablishment?: boolean;
  }) => { status: 'added' | 'conflict' | 'out_of_stock' };
  setItemQuantity: (listingId: string, quantity: number) => void;
  removeItem: (listingId: string) => void;
  clearCart: () => void;
}

function toCartLineItem(listing: FoodListing): FoodCartLineItem {
  return {
    listingId: listing.id,
    title: listing.title,
    image: listing.images[0],
    menuCategory: listing.menuCategory,
    portionSize: listing.portionSize,
    quantity: 1,
    maxAvailableServings: listing.availableServings,
    fulfillmentOptions: [...listing.fulfillmentOptions],
    pickupPriceMinor: getFoodFulfillmentPriceMinor(listing, 'pickup'),
    deliveryPriceMinor: getFoodFulfillmentPriceMinor(listing, 'delivery'),
    deliveryRadiusKm: listing.deliveryRadiusKm,
    availableFrom: listing.availableFrom,
    availableUntil: listing.availableUntil,
    deliveryFrom: listing.deliveryFrom,
    deliveryUntil: listing.deliveryUntil,
  };
}

function resolveCommonFulfillment(
  items: FoodCartLineItem[],
  preferred: 'pickup' | 'delivery',
): 'pickup' | 'delivery' {
  const supportsPickup = items.every((i) => i.fulfillmentOptions.includes('pickup'));
  const supportsDelivery = items.every((i) => i.fulfillmentOptions.includes('local_delivery'));
  if (preferred === 'delivery' && supportsDelivery) return 'delivery';
  if (preferred === 'pickup' && supportsPickup) return 'pickup';
  if (supportsPickup) return 'pickup';
  return 'delivery';
}

export const useFoodCartStore = create<FoodCartState>()(
  persist(
    (set, get) => ({
      establishmentId: null,
      establishmentName: null,
      providerId: null,
      fulfillmentMode: 'pickup',
      items: [],

      setFulfillmentMode: (mode) =>
        set((state) => ({
          fulfillmentMode:
            state.items.length === 0 ? mode : resolveCommonFulfillment(state.items, mode),
        })),

      addOrIncrementItem: ({
        establishmentId,
        establishmentName,
        providerId,
        listing,
        preferredMode,
        replaceIfDifferentEstablishment = false,
      }) => {
        if (listing.availableServings <= 0 || listing.status !== 'active' || listing.isAvailableToday === false) {
          return { status: 'out_of_stock' };
        }
        const current = get();
        if (
          current.items.length > 0 &&
          current.establishmentId &&
          current.establishmentId !== establishmentId
        ) {
          if (!replaceIfDifferentEstablishment) {
            return { status: 'conflict' };
          }
          const newItem = toCartLineItem(listing);
          const resolvedMode = resolveCommonFulfillment(
            [newItem],
            preferredMode ?? (listing.fulfillmentOptions.includes('pickup') ? 'pickup' : 'delivery'),
          );
          set({
            establishmentId,
            establishmentName,
            providerId,
            fulfillmentMode: resolvedMode,
            items: [newItem],
          });
          return { status: 'added' };
        }

        const existingIdx = current.items.findIndex((i) => i.listingId === listing.id);
        if (existingIdx !== -1) {
          const existing = current.items[existingIdx]!;
          if (existing.quantity >= listing.availableServings) {
            return { status: 'out_of_stock' };
          }
          const nextItems = current.items.map((item, idx) =>
            idx === existingIdx
              ? {
                  ...item,
                  maxAvailableServings: listing.availableServings,
                  quantity: item.quantity + 1,
                }
              : item,
          );
          set({
            items: nextItems,
            fulfillmentMode: resolveCommonFulfillment(
              nextItems,
              preferredMode ?? current.fulfillmentMode,
            ),
          });
          return { status: 'added' };
        }

        const newItem = toCartLineItem(listing);
        const nextItems = [...current.items, newItem];
        set({
          establishmentId,
          establishmentName,
          providerId,
          fulfillmentMode: resolveCommonFulfillment(
            nextItems,
            preferredMode ?? current.fulfillmentMode,
          ),
          items: nextItems,
        });
        return { status: 'added' };
      },

      setItemQuantity: (listingId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            const nextItems = state.items.filter((i) => i.listingId !== listingId);
            if (nextItems.length === 0) {
              return {
                establishmentId: null,
                establishmentName: null,
                providerId: null,
                fulfillmentMode: 'pickup',
                items: [],
              };
            }
            return {
              items: nextItems,
              fulfillmentMode: resolveCommonFulfillment(nextItems, state.fulfillmentMode),
            };
          }
          return {
            items: state.items.map((item) =>
              item.listingId === listingId
                ? { ...item, quantity: Math.min(quantity, Math.max(1, item.maxAvailableServings)) }
                : item,
            ),
          };
        }),

      removeItem: (listingId) =>
        set((state) => {
          const nextItems = state.items.filter((i) => i.listingId !== listingId);
          if (nextItems.length === 0) {
            return {
              establishmentId: null,
              establishmentName: null,
              providerId: null,
              fulfillmentMode: 'pickup',
              items: [],
            };
          }
          return {
            items: nextItems,
            fulfillmentMode: resolveCommonFulfillment(nextItems, state.fulfillmentMode),
          };
        }),

      clearCart: () =>
        set({
          establishmentId: null,
          establishmentName: null,
          providerId: null,
          fulfillmentMode: 'pickup',
          items: [],
        }),
    }),
    { name: 'rahi-food-cart-v1' },
  ),
);
