import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, KeyRound, QrCode, RefreshCw, ShieldAlert } from 'lucide-react';
import type { Booking } from '@/types/domain';
import type { BookingVerificationResult } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { encodeBookingQrPayload } from '@/utils/qrCode';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Overlay';
import { cn } from '@/utils/cn';

interface ProviderVerifySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: Booking | null;
  providerUserId: string;
  onVerified: (booking: Booking) => void;
}

export function ProviderVerifySheet({
  open,
  onOpenChange,
  booking,
  providerUserId,
  onVerified,
}: ProviderVerifySheetProps) {
  const [mode, setMode] = useState<'otp' | 'qr'>('otp');
  const [otpInput, setOtpInput] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<BookingVerificationResult | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<
    'idle' | 'starting' | 'ready' | 'denied' | 'unavailable'
  >('idle');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startQrCamera = useCallback(async () => {
    stopCamera();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      return;
    }
    setCameraState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraState('ready');
    } catch {
      setCameraState('denied');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setOtpInput('');
      setQrInput('');
      setResult(null);
      setCameraState('idle');
      return;
    }
    if (mode === 'qr') {
      void startQrCamera();
    } else {
      stopCamera();
    }
  }, [open, mode, startQrCamera, stopCamera]);

  // Live QR BarcodeDetector polling when supported & camera stream is ready
  useEffect(() => {
    if (!open || mode !== 'qr' || cameraState !== 'ready' || !videoRef.current) return;
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
      }
    ).BarcodeDetector;
    if (!DetectorCtor) return;

    const detector = new DetectorCtor({ formats: ['qr_code'] });
    const interval = window.setInterval(async () => {
      if (!videoRef.current || verifying || result?.verified) return;
      try {
        const codes = await detector.detect(videoRef.current);
        const raw = codes[0]?.rawValue;
        if (raw) {
          setQrInput(raw);
          setVerifying(true);
          const res = await rahiService.verifyBookingQr({
            qrPayload: raw,
            providerUserId,
          });
          setResult(res);
          setVerifying(false);
          if (res.verified && res.booking) onVerified(res.booking);
        }
      } catch {
        // Ignore transient detector frames
      }
    }, 650);

    return () => window.clearInterval(interval);
  }, [open, mode, cameraState, verifying, result, providerUserId, onVerified]);

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!otpInput.trim() || verifying) return;
    setVerifying(true);
    setResult(null);
    try {
      const res = await rahiService.verifyBookingOtp({
        bookingId: booking?.id,
        otp: otpInput.trim(),
        providerUserId,
      });
      setResult(res);
      if (res.verified && res.booking) {
        onVerified(res.booking);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyQrPayload = async (payloadOverride?: string) => {
    const payload = (payloadOverride ?? qrInput).trim();
    if (!payload || verifying) return;
    setVerifying(true);
    setResult(null);
    try {
      const res = await rahiService.verifyBookingQr({
        qrPayload: payload,
        providerUserId,
      });
      setResult(res);
      if (res.verified && res.booking) {
        onVerified(res.booking);
      }
    } finally {
      setVerifying(false);
    }
  };

  const retryInput = () => {
    setResult(null);
    setOtpInput('');
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title={booking ? `Verify ${booking.bookingCode}` : 'Verify Customer Booking'}
      description={
        booking
          ? `${booking.listingTitle} · Ask customer for their 4-digit OTP or scan their Booking QR.`
          : 'Enter customer OTP or scan their booking QR code.'
      }
    >
      <div className="space-y-4">
        {/* Method Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('otp');
              setResult(null);
            }}
            className={cn(
              'flex min-h-[40px] items-center justify-center gap-2 rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer',
              mode === 'otp' ? 'bg-white text-[#1E3A8A] shadow-xs' : 'text-[#475569]',
            )}
          >
            <KeyRound size={16} />
            Enter OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('qr');
              setResult(null);
            }}
            className={cn(
              'flex min-h-[40px] items-center justify-center gap-2 rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer',
              mode === 'qr' ? 'bg-white text-[#1E3A8A] shadow-xs' : 'text-[#475569]',
            )}
          >
            <QrCode size={16} />
            Scan QR Code
          </button>
        </div>

        {/* Result Banner */}
        {result && (
          <div
            role="status"
            className={cn(
              'flex items-start gap-2.5 rounded-[12px] p-3.5 text-[14px]',
              result.verified
                ? 'bg-[#ECFDF5] text-[#15803D]'
                : 'bg-[#FEF2F2] text-[#B91C1C]',
            )}
          >
            {result.verified ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-semibold">
                {result.verified ? 'Verification Successful' : 'Verification Failed'}
              </p>
              <p className="leading-[19px]">{result.message}</p>
              {!result.verified && (
                <button
                  type="button"
                  onClick={retryInput}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold underline cursor-pointer"
                >
                  <RefreshCw size={13} />
                  Try again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mode 1: Enter 4-digit OTP */}
        {mode === 'otp' && !result?.verified && (
          <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
            <div>
              <label
                htmlFor="booking-otp-input"
                className="mb-1.5 block text-[13.5px] font-medium text-[#111827]"
              >
                Customer 4-digit OTP
              </label>
              <input
                id="booking-otp-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 4-digit code"
                className="h-12 w-full rounded-[12px] border border-[#D1D5DB] bg-white px-4 text-center text-[22px] font-bold tracking-[0.35em] text-[#111827] tabular-nums focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={verifying}
              disabled={otpInput.trim().length < 4}
            >
              Verify OTP
            </Button>
          </form>
        )}

        {/* Mode 2: Scan QR Code */}
        {mode === 'qr' && !result?.verified && (
          <div className="space-y-3.5">
            <div className="relative overflow-hidden rounded-[14px] bg-[#0F172A] aspect-[4/3] flex flex-col items-center justify-center text-white">
              {cameraState === 'ready' ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-8 rounded-[12px] border-2 border-white/80" />
                </>
              ) : (
                <div className="px-5 text-center space-y-2">
                  <Camera size={28} className="mx-auto text-slate-300" />
                  <p className="text-[13.5px] font-medium">
                    {cameraState === 'denied'
                      ? 'Camera permission is blocked. Enable camera access or paste/verify QR below.'
                      : cameraState === 'unavailable'
                        ? 'Camera scanner unavailable on this device.'
                        : 'Initialising QR camera…'}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="qr-payload-input"
                className="block text-[13px] font-medium text-[#475569]"
              >
                QR token / payload fallback
              </label>
              <div className="flex gap-2">
                <input
                  id="qr-payload-input"
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="raahi://verify/..."
                  className="h-10 flex-1 rounded-[10px] border border-[#D1D5DB] px-3 text-[13.5px]"
                />
                <Button
                  size="sm"
                  loading={verifying}
                  disabled={!qrInput.trim()}
                  onClick={() => void handleVerifyQrPayload()}
                >
                  Verify QR
                </Button>
              </div>
              {booking && booking.verificationQrToken && (
                <button
                  type="button"
                  onClick={() =>
                    void handleVerifyQrPayload(
                      encodeBookingQrPayload(booking.id, booking.verificationQrToken),
                    )
                  }
                  className="text-[12.5px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Demo shortcut: Simulate scanning this customer&apos;s QR
                </button>
              )}
            </div>
          </div>
        )}

        {result?.verified && (
          <Button fullWidth onClick={() => onOpenChange(false)}>
            Done
          </Button>
        )}
      </div>
    </ModalDialog>
  );
}
