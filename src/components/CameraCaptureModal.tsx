import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, RefreshCw, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n/languages';
import type { ChatAttachment } from '../types';

interface CameraCaptureModalProps {
  isOpen: boolean;
  t: TranslationStrings;
  onClose: () => void;
  onCaptured: (attachment: ChatAttachment) => void;
}

export function CameraCaptureModal({
  isOpen,
  t,
  onClose,
  onCaptured,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setReady(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopTracks();
      setError(null);
      return;
    }

    let cancelled = false;
    const openStream = async () => {
      stopTracks();
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(t.cameraUnsupported);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setReady(true);
      } catch {
        if (!cancelled) setError(t.cameraDenied);
      }
    };

    void openStream();
    return () => {
      cancelled = true;
      stopTracks();
    };
  }, [isOpen, facingMode, t.cameraDenied, t.cameraUnsupported]);

  if (!isOpen) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !ready || video.videoWidth <= 0) return;

    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError(t.mediaReadError);
      return;
    }
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const approxBytes = Math.round((dataUrl.length * 3) / 4);

    stopTracks();
    onCaptured({
      id: `cam-${Date.now()}`,
      kind: 'camera',
      name: `photo-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: approxBytes,
      dataUrl,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.cameraCapture}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.12] bg-[#13161B] text-[#E8EAED] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2 font-display text-sm font-semibold text-white">
            <Camera className="h-4 w-4 text-[#8AB4F8]" />
            <span>{t.cameraCapture}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-[#07090D]">
          {error ? (
            <div className="flex flex-col items-center gap-2.5 px-6 text-center text-xs text-red-200">
              <AlertCircle className="h-7 w-7 text-red-400" />
              <p className="leading-relaxed">{error}</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            disabled={Boolean(error)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 text-xs font-medium text-white hover:bg-white/[0.1] disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t.switchCamera}</span>
          </button>

          <button
            type="button"
            onClick={handleCapture}
            disabled={!ready || Boolean(error)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#8AB4F8] px-5 text-xs font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] disabled:bg-white/[0.08] disabled:text-[#6E7681] disabled:cursor-not-allowed cursor-pointer"
          >
            <Camera className="h-4 w-4" />
            <span>{t.takePhoto}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
