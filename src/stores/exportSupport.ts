import { createContext, useContext } from 'react';
import { useStore, type StoreApi, type UseBoundStore } from 'zustand';
import type { MockDatabaseSnapshot } from '@/services/mock/seedData';

export interface ExportStoreOverrides {
  auth?: StoreApi<never>;
  discovery?: StoreApi<never>;
  payment?: StoreApi<never>;
  provider?: StoreApi<never>;
  communication?: StoreApi<never>;
  location?: StoreApi<never>;
  preferences?: StoreApi<never>;
  voice?: StoreApi<never>;
  ui?: StoreApi<never>;
}

export const ExportStoresContext = createContext<ExportStoreOverrides | null>(null);

export interface ExportRuntimeConfig {
  mockDb: MockDatabaseSnapshot;
  offlineSimulated?: boolean;
  slowNetworkSimulated?: boolean;
  serverErrorSimulated?: boolean;
  holdLoading?: boolean;
}

let activeExportRuntime: ExportRuntimeConfig | null = null;

export function setExportRuntime(next: ExportRuntimeConfig | null): void {
  activeExportRuntime = next;
}

export function getExportRuntime(): ExportRuntimeConfig | null {
  return activeExportRuntime;
}

export function isFigmaExportActive(): boolean {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/figma-export');
}

export function useScopedStore<TState, TSlice>(
  rawStore: StoreApi<TState>,
  storeKey: keyof ExportStoreOverrides,
  selector: (state: TState) => TSlice,
): TSlice {
  const ctx = useContext(ExportStoresContext);
  const override = ctx?.[storeKey] as unknown as StoreApi<TState> | undefined;
  return useStore(override ?? rawStore, selector);
}

export function withExportScope<TState>(
  rawStore: UseBoundStore<StoreApi<TState>>,
  storeKey: keyof ExportStoreOverrides,
): UseBoundStore<StoreApi<TState>> {
  const identity = (s: TState) => s;
  const useScopedHook = <TSlice = TState>(
    selector: (state: TState) => TSlice = identity as unknown as (state: TState) => TSlice,
  ) => useScopedStore(rawStore, storeKey, selector);

  return Object.assign(useScopedHook as UseBoundStore<StoreApi<TState>>, rawStore);
}
