import { DeviceViewport } from './DeviceViewport';
import { cn } from '@/utils/cn';

interface IPhone16MockupProps {
  children: React.ReactNode;
  statusBarTone?: 'light' | 'dark';
  overlayChrome?: boolean;
  overlayHomeIndicator?: boolean;
  showHardwareFrame?: boolean;
  showStatusBar?: boolean;
  showHomeIndicator?: boolean;
  portalRef?: (el: HTMLDivElement | null) => void;
  scale?: number;
  className?: string;
}

/**
 * Front-facing Apple iPhone 16 Black Aluminium hardware mockup.
 * External bezel (6px) and aluminium frame (3px) surround the exact 393 x 852px
 * display area without reducing internal screen dimensions.
 */
export function IPhone16Mockup({
  children,
  statusBarTone = 'dark',
  overlayChrome = false,
  overlayHomeIndicator = false,
  showHardwareFrame = true,
  showStatusBar = true,
  showHomeIndicator = true,
  portalRef,
  scale = 1,
  className,
}: IPhone16MockupProps) {
  if (!showHardwareFrame) {
    return (
      <div
        style={
          scale !== 1
            ? {
                width: `calc(393px * ${scale})`,
                height: `calc(852px * ${scale})`,
              }
            : undefined
        }
        className={cn('relative shrink-0', className)}
      >
        <div
          style={
            scale !== 1
              ? {
                  width: '393px',
                  height: '852px',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
              : undefined
          }
        >
          <DeviceViewport
            showStatusBar={showStatusBar}
            showHomeIndicator={showHomeIndicator}
            showDynamicIsland={showStatusBar}
            statusBarTone={statusBarTone}
            overlayChrome={overlayChrome}
            overlayHomeIndicator={overlayHomeIndicator}
            framedRadius={false}
            portalRef={portalRef}
          >
            {children}
          </DeviceViewport>
        </div>
      </div>
    );
  }

  // Outer hardware dimensions add bezel (6px*2) + aluminium frame (3px*2) = 18px around 393x852
  const outerWidth = 393 + 18;
  const outerHeight = 852 + 18;

  return (
    <div
      style={
        scale !== 1
          ? {
              width: `${outerWidth * scale}px`,
              height: `${outerHeight * scale}px`,
            }
          : undefined
      }
      className={cn('relative shrink-0', className)}
    >
      <div
        style={
          scale !== 1
            ? {
                width: `${outerWidth}px`,
                height: `${outerHeight}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }
            : {
                width: `${outerWidth}px`,
                height: `${outerHeight}px`,
              }
        }
        className="relative select-none"
      >
        {/* Left Edge Hardware Buttons: Action Button + Volume Up + Volume Down */}
        <div
          aria-hidden="true"
          title="Action Button"
          className="absolute -left-[3px] top-[146px] h-[28px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#3A3D44] via-[#23252A] to-[#17181C]"
        />
        <div
          aria-hidden="true"
          title="Volume Up"
          className="absolute -left-[3px] top-[196px] h-[54px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#3A3D44] via-[#23252A] to-[#17181C]"
        />
        <div
          aria-hidden="true"
          title="Volume Down"
          className="absolute -left-[3px] top-[264px] h-[54px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#3A3D44] via-[#23252A] to-[#17181C]"
        />

        {/* Right Edge Hardware Buttons: Power + Camera Control */}
        <div
          aria-hidden="true"
          title="Power Button"
          className="absolute -right-[3px] top-[214px] h-[82px] w-[3px] rounded-r-[2px] bg-gradient-to-b from-[#3A3D44] via-[#23252A] to-[#17181C]"
        />
        <div
          aria-hidden="true"
          title="Camera Control"
          className="absolute -right-[2px] top-[520px] h-[56px] w-[3px] rounded-r-[2px] bg-gradient-to-b from-[#2B2E35] via-[#121418] to-[#2B2E35] ring-1 ring-white/15"
        />

        {/* Black Aluminium Outer Frame (3px) + Thin Display Bezel (6px) */}
        <div
          style={{
            padding: 'var(--device-bezel)',
            borderWidth: 'var(--device-frame-width)',
            borderRadius: 'calc(var(--device-screen-radius) + var(--device-bezel) + var(--device-frame-width))',
          }}
          className="relative border-[#2B2E35] bg-[#08090C] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.38),0_2px_10px_rgba(15,23,42,0.18),inset_0_0_0_1px_rgba(255,255,255,0.1)]"
        >
          {/* Subtle top speaker slit */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[3px] z-50 h-[2px] w-12 -translate-x-1/2 rounded-full bg-white/10"
          />

          <DeviceViewport
            showStatusBar={showStatusBar}
            showHomeIndicator={showHomeIndicator}
            showDynamicIsland={showStatusBar}
            statusBarTone={statusBarTone}
            overlayChrome={overlayChrome}
            overlayHomeIndicator={overlayHomeIndicator}
            framedRadius={true}
            portalRef={portalRef}
          >
            {children}
          </DeviceViewport>
        </div>
      </div>
    </div>
  );
}
