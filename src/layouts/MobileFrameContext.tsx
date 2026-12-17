import { createContext, useContext } from 'react';

interface MobileFrameContextValue {
  isPhoneFrame: boolean;
  portalContainer: HTMLElement | null;
}

export const MobileFrameContext = createContext<MobileFrameContextValue>({
  isPhoneFrame: false,
  portalContainer: null,
});

export function useMobileFrame() {
  return useContext(MobileFrameContext);
}
