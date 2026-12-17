import { useState } from 'react';
import { BellRing, Bookmark, Car, Home, MessageCircle, Tag, Utensils } from 'lucide-react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { SwitchField } from '@/components/ui/Controls';
import { cn } from '@/utils/cn';

const RADIUS_OPTIONS = [2, 5, 10, 25];

export function NotificationSettingsPage() {
  const { notifications, updateNotifications } = usePreferencesStore();
  const addToast = useUIStore((s) => s.addToast);

  const [permissionState, setPermissionState] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );

  const selectedRadius = notifications.nearbyRadiusKm ?? 5;

  const handleRequestDevicePermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      addToast({
        title: 'Push notifications unavailable',
        description: 'This browser does not support device notifications.',
        variant: 'default',
      });
      return;
    }

    try {
      const result = await window.Notification.requestPermission();
      setPermissionState(result);
      addToast({
        title:
          result === 'granted'
            ? 'Device alerts enabled'
            : 'Device alerts remain off',
        variant: result === 'granted' ? 'success' : 'default',
      });
    } catch {
      addToast({ title: 'Could not request notification permission', variant: 'default' });
    }
  };

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24">
      <AppHeader variant="internal" title="Notification Settings" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* Nearby & Activity Alerts */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4">
          <h2 className="text-[17px] leading-[23px] font-bold text-[#111827]">
            Service & Activity Alerts
          </h2>

          <div className="divide-y divide-[#E5E7EB]">
            <div className="flex items-center gap-3 pb-3">
              <Utensils size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-nearby-food"
                  label="Nearby food"
                  checked={notifications.nearbyFood}
                  onCheckedChange={(v) => updateNotifications({ nearbyFood: v })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-3">
              <Car size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-nearby-ride"
                  label="Nearby rides"
                  checked={notifications.nearbyRide}
                  onCheckedChange={(v) => updateNotifications({ nearbyRide: v })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-3">
              <Home size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-nearby-stay"
                  label="Nearby stays"
                  checked={notifications.nearbyStay}
                  onCheckedChange={(v) => updateNotifications({ nearbyStay: v })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-3">
              <Bookmark size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-saved-updates"
                  label="Saved listing updates"
                  checked={notifications.savedListingUpdates ?? true}
                  onCheckedChange={(v) => updateNotifications({ savedListingUpdates: v })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-3">
              <MessageCircle size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-messages"
                  label="Messages"
                  checked={notifications.messages}
                  onCheckedChange={(v) => updateNotifications({ messages: v })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3">
              <Tag size={20} strokeWidth={1.75} className="shrink-0 text-[#475569]" />
              <div className="flex-1">
                <SwitchField
                  id="pref-promos"
                  label="Promotional notifications"
                  checked={notifications.promotional ?? false}
                  onCheckedChange={(v) => updateNotifications({ promotional: v })}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Nearby Notification Radius */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
          <div>
            <h2 className="text-[17px] leading-[23px] font-bold text-[#111827]">
              Nearby alert radius
            </h2>
            <p className="mt-0.5 text-[14px] text-[#475569]">
              Receive alerts for new Food, Ride, and Stay listings within this distance.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {RADIUS_OPTIONS.map((km) => {
              const active = selectedRadius === km;
              return (
                <button
                  key={km}
                  type="button"
                  onClick={() => updateNotifications({ nearbyRadiusKm: km })}
                  className={cn(
                    'min-h-[44px] rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[#F5F6F8] text-[#111827] hover:bg-[#E5E7EB]',
                  )}
                >
                  {km} km
                </button>
              );
            })}
          </div>
        </section>

        {/* Device Push Permission */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#111827]">
              <BellRing size={20} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] leading-[22px] font-bold text-[#111827]">
                Device notifications
              </h2>
              <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569]">
                Get timely alerts for provider replies and saved availability updates.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[14px] font-medium text-[#475569] capitalize">
              Status: {permissionState}
            </span>
            {permissionState !== 'granted' && permissionState !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void handleRequestDevicePermission()}
                className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[#1E3A8A] px-3.5 text-[14px] font-semibold text-white hover:bg-[#172554] cursor-pointer"
              >
                Enable alerts
              </button>
            )}
          </div>
        </section>

        <p className="px-1 text-[14px] leading-[19px] text-[#475569]">
          Important payment receipts, contact unlock confirmations, and account updates always stay visible in your in-app notifications.
        </p>
      </div>
    </div>
  );
}
