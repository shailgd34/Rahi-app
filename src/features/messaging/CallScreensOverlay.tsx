import { useEffect, useRef, useState } from 'react';
import {
  Microphone,
  MicrophoneSlash,
  Phone,
  PhoneSlash,
  SpeakerHigh,
  VideoCamera,
  VideoCameraSlash,
} from '@phosphor-icons/react';
import { formatDurationSeconds } from './chatUtils';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

export type CallScreenMode = 'incoming-audio' | 'incoming-video' | 'audio' | 'video';

interface CallScreensOverlayProps {
  mode: CallScreenMode;
  participantName: string;
  participantAvatar?: string;
  listingTitle: string;
  userAvatar?: string;
  onModeChange: (next: CallScreenMode) => void;
  onClose: () => void;
}

export function CallScreensOverlay({
  mode,
  participantName,
  participantAvatar,
  listingTitle,
  userAvatar,
  onModeChange,
  onClose,
}: CallScreensOverlayProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(mode === 'video' || mode === 'incoming-video');
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraStreamAvailable, setCameraStreamAvailable] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const isIncoming = mode === 'incoming-audio' || mode === 'incoming-video';
  const isVideo = mode === 'video';

  useEffect(() => {
    if (isIncoming || isFigmaExportActive()) {
      setElapsedSec(isIncoming ? 0 : 18);
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isIncoming]);

  useEffect(() => {
    if (!isVideo || !cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraStreamAvailable(false);
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraStreamAvailable(true);
      } catch {
        setCameraStreamAvailable(false);
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [isVideo, cameraOn]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${isVideo ? 'Video' : 'Voice'} call with ${participantName}`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0F172A] px-5 pt-12 pb-10 text-white"
    >
      {/* Top Status & Simulated Notice */}
      <div className="flex flex-col items-center text-center space-y-1.5">
        <span className="rounded-full bg-white/12 px-3 py-1 text-[14px] font-medium text-white/90">
          Simulated prototype {isVideo ? 'video' : 'voice'} call
        </span>
        <p className="text-[14px] text-white/75">{listingTitle}</p>
      </div>

      {/* Main Caller / Video Surface */}
      {isVideo ? (
        <div className="relative my-4 flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[24px] bg-[#1E293B]">
          {participantAvatar ? (
            <img
              src={participantAvatar}
              alt={participantName}
              className="h-full w-full object-cover opacity-55"
            />
          ) : null}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F172A]/45 p-6 text-center">
            {participantAvatar && (
              <img
                src={participantAvatar}
                alt=""
                className="h-24 w-24 rounded-full border-2 border-white/60 object-cover object-top"
              />
            )}
            <h2 className="mt-4 text-[22px] font-bold text-white">{participantName}</h2>
            <p className="mt-1 text-[14px] font-medium text-white/85 tabular-nums">
              {formatDurationSeconds(elapsedSec)} · Demo Video Preview
            </p>
          </div>

          {/* Local Camera Picture-in-Picture */}
          <div className="absolute right-3 bottom-3 h-32 w-24 overflow-hidden rounded-[14px] border border-white/30 bg-[#0F172A] shadow-lg">
            {cameraOn && cameraStreamAvailable ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                {userAvatar && cameraOn ? (
                  <img
                    src={userAvatar}
                    alt="You"
                    className="h-12 w-12 rounded-full object-cover object-top"
                  />
                ) : (
                  <VideoCameraSlash className="h-7 w-7 text-white/70" />
                )}
                <span className="mt-1 text-[13px] text-white/80">
                  {cameraOn ? 'You' : 'Camera off'}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div
            className={cn(
              'flex h-32 w-32 items-center justify-center rounded-full bg-white/10 p-1.5',
              isIncoming && 'animate-pulse',
            )}
          >
            {participantAvatar ? (
              <img
                src={participantAvatar}
                alt={participantName}
                className="h-full w-full rounded-full object-cover object-top"
              />
            ) : (
              <span className="text-[28px] font-bold">
                {participantName.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <h2 className="mt-5 text-[24px] font-bold text-white">{participantName}</h2>
          <p className="mt-1.5 text-[15px] font-medium text-white/80 tabular-nums">
            {mode === 'incoming-video'
              ? 'Incoming video call…'
              : mode === 'incoming-audio'
                ? 'Incoming voice call…'
                : elapsedSec < 2
                  ? 'Ringing…'
                  : formatDurationSeconds(elapsedSec)}
          </p>
        </div>
      )}

      {/* Bottom Controls */}
      {isIncoming ? (
        <div className="mx-auto flex w-full max-w-xs items-center justify-around">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Decline call"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-lg hover:bg-[#B91C1C] cursor-pointer"
            >
              <PhoneSlash className="h-7 w-7" weight="fill" />
            </button>
            <span className="text-[14px] font-medium text-white/85">Decline</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onModeChange(mode === 'incoming-video' ? 'video' : 'audio')
              }
              aria-label="Accept call"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D] text-white shadow-lg hover:bg-[#166534] cursor-pointer"
            >
              {mode === 'incoming-video' ? (
                <VideoCamera className="h-7 w-7" weight="fill" />
              ) : (
                <Phone className="h-7 w-7" weight="fill" />
              )}
            </button>
            <span className="text-[14px] font-medium text-white/85">Accept</span>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-sm items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            className={cn(
              'flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer',
              muted ? 'bg-white text-[#111827]' : 'bg-white/15 text-white hover:bg-white/25',
            )}
          >
            {muted ? <MicrophoneSlash className="h-6 w-6" /> : <Microphone className="h-6 w-6" />}
          </button>

          {isVideo ? (
            <button
              type="button"
              onClick={() => setCameraOn((c) => !c)}
              aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'}
              className={cn(
                'flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer',
                !cameraOn ? 'bg-white text-[#111827]' : 'bg-white/15 text-white hover:bg-white/25',
              )}
            >
              {cameraOn ? (
                <VideoCamera className="h-6 w-6" />
              ) : (
                <VideoCameraSlash className="h-6 w-6" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSpeakerOn((s) => !s)}
              aria-label={speakerOn ? 'Turn off speaker' : 'Turn on speaker'}
              className={cn(
                'flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer',
                speakerOn ? 'bg-white text-[#111827]' : 'bg-white/15 text-white hover:bg-white/25',
              )}
            >
              <SpeakerHigh className="h-6 w-6" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onModeChange(isVideo ? 'audio' : 'video')}
            aria-label={isVideo ? 'Switch to audio call' : 'Switch to video call'}
            className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            {isVideo ? <Phone className="h-6 w-6" /> : <VideoCamera className="h-6 w-6" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="End call"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-lg hover:bg-[#B91C1C] cursor-pointer"
          >
            <PhoneSlash className="h-7 w-7" weight="fill" />
          </button>
        </div>
      )}
    </div>
  );
}
