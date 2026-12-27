import { useCallback, useEffect, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  FlipHorizontal,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  label?: string;
  capturedAt: string;
  source: 'live_camera' | 'simulated_camera_demo';
}

interface CameraCaptureProps {
  photos: CapturedPhoto[];
  onChange: (next: CapturedPhoto[]) => void;
  variant?: 'grid' | 'compact';
  maxPhotos?: number;
  minPhotos?: number;
  guidedSlots?: string[];
  defaultFacingMode?: 'user' | 'environment';
  aspectRatioClass?: string;
  title?: string;
  description?: string;
  fallbackSampleUrls?: string[];
  accentColor?: string;
  exportCameraOpen?: boolean;
  exportPermissionState?: 'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable';
  exportErrorMessage?: string | null;
}

export function CameraCapture({
  photos,
  onChange,
  variant = 'grid',
  maxPhotos = 4,
  minPhotos = 1,
  guidedSlots,
  defaultFacingMode = 'environment',
  title = 'Photos',
  description = 'Capture photos using your camera.',
  accentColor = '#1E3A8A',
  exportCameraOpen = false,
  exportPermissionState = 'idle',
  exportErrorMessage = null,
}: CameraCaptureProps) {
  const { portalContainer } = useMobileFrame();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraModalOpen, setCameraModalOpen] = useState(exportCameraOpen);
  const [targetSlotIdx, setTargetSlotIdx] = useState<number>(0);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(defaultFacingMode);
  const [permissionState, setPermissionState] = useState<
    'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable'
  >(exportPermissionState);
  const [errorMessage, setErrorMessage] = useState<string | null>(exportErrorMessage);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment' = facingMode) => {
      stopStream();
      setErrorMessage(null);
      setPendingPreviewUrl(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setPermissionState('unavailable');
        setErrorMessage('Camera access is not supported on this browser.');
        return;
      }

      setPermissionState('requesting');
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false,
          });
        } catch (constraintErr) {
          const isPermDenied =
            constraintErr instanceof DOMException &&
            (constraintErr.name === 'NotAllowedError' ||
              constraintErr.name === 'PermissionDeniedError');
          if (isPermDenied) throw constraintErr;
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        streamRef.current = stream;
        setPermissionState('ready');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        const isDenied =
          err instanceof DOMException &&
          (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
        setPermissionState(isDenied ? 'denied' : 'unavailable');
        setErrorMessage(
          isDenied
            ? 'Camera permission denied. Enable camera access in browser settings and retry.'
            : 'No camera detected on this device.',
        );
      }
    },
    [facingMode, stopStream],
  );

  useEffect(() => {
    if (!cameraModalOpen) {
      stopStream();
      setPermissionState('idle');
      setPendingPreviewUrl(null);
    }
  }, [cameraModalOpen, stopStream]);

  useEffect(() => () => stopStream(), [stopStream]);

  useEffect(() => {
    if (cameraModalOpen && permissionState === 'ready' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraModalOpen, permissionState]);

  const openCameraForSlot = (slotIdx: number) => {
    setTargetSlotIdx(slotIdx);
    setCameraModalOpen(true);
    void startCamera(facingMode);
  };

  const handleCaptureFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const width = video.videoWidth || 960;
    const height = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    setPendingPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
  };

  const handleConfirmPhoto = () => {
    if (!pendingPreviewUrl) return;
    const label =
      guidedSlots && guidedSlots[targetSlotIdx]
        ? guidedSlots[targetSlotIdx]
        : `Photo ${targetSlotIdx + 1}`;
    const item: CapturedPhoto = {
      id: `cam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: pendingPreviewUrl,
      label,
      capturedAt: new Date().toISOString(),
      source: 'live_camera',
    };

    const next = [...photos];
    if (targetSlotIdx < next.length) {
      next[targetSlotIdx] = item;
    } else if (next.length < maxPhotos) {
      next.push(item);
    }
    onChange(next);
    setCameraModalOpen(false);
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startCamera(nextMode);
  };

  const handleRemove = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  const handleMakeCover = (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    const next = [...photos];
    const [chosen] = next.splice(index, 1);
    if (chosen) {
      next.unshift(chosen);
      onChange(next);
    }
  };

  const slotCount = Math.max(1, maxPhotos);

  return (
    <div className="space-y-4">
      {variant === 'grid' ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-[14px] leading-[20px] font-medium text-[#111827]">
              Take up to {maxPhotos} photos.
            </p>
            <span className="text-[14px] font-semibold tabular-nums text-[#111827]">
              {photos.length}/{maxPhotos}
            </span>
          </div>
          <p className="text-[14px] leading-[20px] text-[#475569]">
            Camera only (gallery photos cannot be selected). Capture clear, bright photos.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[14px] font-semibold text-[#111827]">{title}</p>
            <p className="text-[14px] text-[#475569]">{description}</p>
          </div>
          <span className="text-[14px] font-semibold tabular-nums text-[#475569]">
            {photos.length}/{maxPhotos}
          </span>
        </div>
      )}

      {/* Minimal 2-Column Square Tile Grid */}
      <div className={cn('grid gap-3', slotCount === 1 ? 'grid-cols-1 max-w-[200px]' : 'grid-cols-2')}>
        {Array.from({ length: slotCount }, (_, idx) => {
          const captured = photos[idx];
          const isActiveEmpty = !captured && idx === photos.length;
          const slotTitle = guidedSlots?.[idx];

          if (captured) {
            return (
              <motion.div
                key={captured.id}
                layout
                initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.92 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
                className="group relative aspect-square overflow-hidden rounded-[16px] bg-[#F1F5F9]"
              >
                <img
                  src={captured.dataUrl}
                  alt={captured.label || `Photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />

                {/* Top Left: Cover badge or Make Cover pill */}
                <div className="absolute left-2 top-2">
                  {idx === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#111827]/80 px-2.5 py-1 text-[13px] font-semibold text-white backdrop-blur-xs">
                      <Star size={10} className="fill-amber-400 text-amber-400" />
                      Cover
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeCover(idx)}
                      className="rounded-full bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-[#111827] shadow-xs backdrop-blur-xs hover:bg-white cursor-pointer"
                    >
                      Make cover
                    </button>
                  )}
                </div>

                {/* Top Right: Compact Icon Controls (Retake & Remove) */}
                <div className="absolute right-2 top-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openCameraForSlot(idx)}
                    aria-label={`Retake photo ${idx + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111827] shadow-xs backdrop-blur-xs hover:bg-white cursor-pointer"
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Remove photo ${idx + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#B91C1C] shadow-xs backdrop-blur-xs hover:bg-white cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.div>
            );
          }

          return (
            <motion.button
              key={`empty-${idx}`}
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              onClick={() => openCameraForSlot(idx)}
              style={
                isActiveEmpty
                  ? {
                      borderColor: accentColor,
                      backgroundColor: `${accentColor}0A`,
                    }
                  : undefined
              }
              className={cn(
                'flex aspect-square flex-col items-center justify-center gap-2 rounded-[16px] border-[1.5px] p-3 text-center transition-colors cursor-pointer',
                isActiveEmpty
                  ? ''
                  : 'border-transparent bg-[#F8FAFC] hover:bg-[#F1F5F9]',
              )}
            >
              <span
                style={isActiveEmpty ? { backgroundColor: accentColor, color: '#FFFFFF' } : undefined}
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-full',
                  isActiveEmpty ? 'shadow-xs' : 'bg-white text-[#94A3B8] shadow-2xs',
                )}
              >
                <Camera size={20} />
              </span>
              {isActiveEmpty ? (
                <div className="space-y-0.5">
                  <p
                    style={{ color: accentColor }}
                    className="text-[14px] font-semibold leading-tight"
                  >
                    Take Photo
                  </p>
                  {slotTitle && (
                    <p className="text-[14px] text-[#475569]">{slotTitle}</p>
                  )}
                </div>
              ) : (
                slotTitle && <p className="text-[14px] font-medium text-[#374151]">{slotTitle}</p>
              )}
            </motion.button>
          );
        })}
      </div>

      {minPhotos > 1 && photos.length < minPhotos && (
        <p className="text-[14px] text-[#475569]">Minimum {minPhotos} photos required.</p>
      )}

      {/* Live Camera Viewfinder & Preview Modal */}
      <DialogPrimitive.Root open={cameraModalOpen} modal={!isFigmaExportActive()} onOpenChange={setCameraModalOpen}>
        <AnimatePresence>
          {cameraModalOpen && (
            <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
              <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/85" />
              <DialogPrimitive.Content
                onOpenAutoFocus={(e) => {
                  if (isFigmaExportActive()) e.preventDefault();
                }}
                className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0F172A] text-white focus:outline-none"
              >
                <DialogPrimitive.Title className="sr-only">Take photo</DialogPrimitive.Title>
                <DialogPrimitive.Description className="sr-only">
                  Capture a photo with your camera and confirm
                </DialogPrimitive.Description>

                {/* Top Camera Controls */}
                <div className="flex items-center justify-between px-4 pt-4 pb-3">
                  <button
                    type="button"
                    onClick={() => setCameraModalOpen(false)}
                    aria-label="Close camera"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                  <span className="text-[14px] font-semibold">
                    {guidedSlots?.[targetSlotIdx] ?? `Photo ${targetSlotIdx + 1}`}
                  </span>
                  {!pendingPreviewUrl && permissionState === 'ready' ? (
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      aria-label="Switch camera"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                    >
                      <FlipHorizontal size={18} />
                    </button>
                  ) : (
                    <span className="w-10" aria-hidden="true" />
                  )}
                </div>

                {/* Camera Stream OR Captured Preview OR Error Recovery */}
                <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4">
                  {pendingPreviewUrl ? (
                    <img
                      src={pendingPreviewUrl}
                      alt="Captured preview"
                      className="max-h-full w-full rounded-[16px] object-contain"
                    />
                  ) : permissionState === 'denied' || permissionState === 'unavailable' ? (
                    <div className="max-w-xs space-y-3 text-center">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-amber-300">
                        <ShieldAlert size={24} />
                      </span>
                      <p className="text-[16px] font-semibold">
                        {permissionState === 'denied'
                          ? 'Camera permission needed'
                          : 'Camera unavailable'}
                      </p>
                      <p className="text-[14px] text-white/80">{errorMessage}</p>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void startCamera(facingMode)}
                      >
                        <RefreshCw size={15} className="mr-1.5" />
                        Retry Camera
                      </Button>
                    </div>
                  ) : (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={cn(
                        'max-h-full w-full rounded-[16px] object-cover',
                        facingMode === 'user' && 'scale-x-[-1]',
                      )}
                    />
                  )}
                </div>

                {/* Bottom Shutter or Confirm Action */}
                <div className="flex items-center justify-center gap-4 px-6 py-6 safe-bottom">
                  {pendingPreviewUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPreviewUrl(null);
                          void startCamera(facingMode);
                        }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-white/15 px-4 text-[15px] font-semibold text-white hover:bg-white/25 cursor-pointer"
                      >
                        <RefreshCw size={16} />
                        Retake
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmPhoto}
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 text-[15px] font-semibold text-white shadow-lg cursor-pointer"
                      >
                        <Check size={17} />
                        Use Photo
                      </button>
                    </>
                  ) : permissionState === 'ready' ? (
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      aria-label="Capture photo"
                      className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 p-1 active:scale-95 transition-transform cursor-pointer"
                    >
                      <span className="h-full w-full rounded-full bg-white" />
                    </button>
                  ) : null}
                </div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </div>
  );
}
