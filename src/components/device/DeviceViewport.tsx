import { forwardRef } from 'react';
import { IOSStatusBar } from './IOSStatusBar';
import { IOSHomeIndicator } from './IOSHomeIndicator';
import { DeviceSafeArea } from './DeviceSafeArea';
import { cn } from '@/utils/cn';

interface DeviceViewportProps {
  children: React.ReactNode;
  showStatusBar?: boolean;
  showHomeIndicator?: boolean;
  showDynamicIsland?: boolean;
  statusBarTone?: 'light' | 'dark';
  overlayChrome?: boolean;
  framedRadius?: boolean;
  portalRef?: (el: HTMLDivElement | null) => void;
  className?: string;
}

/**
 * Exact 393 x 852px logical display area representing the Apple iPhone 16 screen
 * excluding external hardware frame and bezels.
 */
export const DeviceViewport = forwardRef<HTMLDivElement, DeviceViewportProps>(
  (
    {
      children,
      showStatusBar = true,
      showHomeIndicator = true,
      showDynamicIsland = true,
      statusBarTone = 'dark',
      overlayChrome = false,
      framedRadius = true,
      portalRef,
      className,
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        data-simulated-device="true"
        style={{
          width: 'var(--device-screen-width)',
          height: 'var(--device-screen-height)',
          borderRadius: framedRadius ? 'var(--device-screen-radius)' : '0px',
          transform: 'translateZ(0)',
        }}
        className={cn(
          'relative flex flex-col overflow-hidden bg-[var(--rahi-canvas)] text-[var(--rahi-fg)]',
          className,
        )}
      >
        <DeviceSafeArea simulated>
          {showStatusBar && (
            <div className={cn(overlayChrome && 'absolute inset-x-0 top-0 z-40')}>
              <IOSStatusBar
                tone={statusBarTone}
                showDynamicIsland={showDynamicIsland}
                transparent={overlayChrome}
              />
            </div>
          )}

          <div className="relative flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
            {children}
          </div>

          {showHomeIndicator && (
            <div className={cn(overlayChrome && 'absolute inset-x-0 bottom-0 z-40 pointer-events-none')}>
              <IOSHomeIndicator tone={statusBarTone} transparent={overlayChrome} />
            </div>
          )}
        </DeviceSafeArea>

        {portalRef && (
          <div
            ref={portalRef}
            className="pointer-events-none absolute inset-0 z-50 [&>*]:pointer-events-auto"
          />
        )}
      </div>
    );
  },
);

DeviceViewport.displayName = 'DeviceViewport';
