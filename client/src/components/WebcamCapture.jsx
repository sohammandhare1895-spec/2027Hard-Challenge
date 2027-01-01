import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Lock,
  Upload,
  VideoOff,
} from 'lucide-react';
import { saveLocalPhoto, deleteLocalPhoto } from '../lib/indexedDb';

export default function WebcamCapture({
  date,
  dayNumber,
  savedPhoto,
  onPhotoSaved,
  onPhotoDeleted,
  disabled = false,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    stopCamera();
    setCapturedPreview(null);
    setErrorMsg('');
  }, [date]);

  const openWebcam = async () => {
    setErrorMsg('');
    setCapturedPreview(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(
        'Webcam API is unavailable in this browser or context. Use HTTPS/localhost or select a photo locally below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMsg(
          'Camera permission was denied. Allow camera access in your browser address bar settings and try again.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMsg('No camera device detected. Connect a webcam or import a local progress photo.');
      } else {
        setErrorMsg(`Unable to open camera: ${err.message || 'Unknown device error'}`);
      }
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    // Compress smartly to keep IndexedDB fast across all 365 days
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);

    const ctx = canvas.getContext('2d');
    ctx.save();
    // Mirror horizontally to match preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedPreview(dataUrl);
    stopCamera(); // Stop stream immediately after capturing!
  };

  const handleSave = async () => {
    if (!capturedPreview) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const record = await saveLocalPhoto(date, capturedPreview, dayNumber);
      setCapturedPreview(null);
      onPhotoSaved?.(record);
    } catch (err) {
      setErrorMsg(`Failed to save locally: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteLocalPhoto(date);
      setCapturedPreview(null);
      onPhotoDeleted?.();
    } catch (err) {
      setErrorMsg(`Failed to remove photo: ${err.message}`);
    }
  };

  const handleLocalFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a valid image file (JPEG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      stopCamera();
      setCapturedPreview(reader.result);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const displaySrc = capturedPreview || savedPhoto?.dataUrl;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
          <Lock className="h-3.5 w-3.5" />
          <span>100% Private · Stored Locally in IndexedDB · Never Uploaded</span>
        </div>
        {savedPhoto?.capturedAt && !capturedPreview && (
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Saved {new Date(savedPhoto.capturedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-red-500/35 bg-red-500/10 text-red-400 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Viewport */}
      <div className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#070709] aspect-[4/3] max-h-[420px] w-full flex items-center justify-center">
        {cameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover mirror-video"
            />
            {/* Tactical framing reticle */}
            <div className="pointer-events-none absolute inset-6 border border-orange-500/35 rounded-xl">
              <div className="absolute -top-0.5 -left-0.5 w-5 h-5 border-t-2 border-l-2 border-tactical-orange" />
              <div className="absolute -top-0.5 -right-0.5 w-5 h-5 border-t-2 border-r-2 border-tactical-orange" />
              <div className="absolute -bottom-0.5 -left-0.5 w-5 h-5 border-b-2 border-l-2 border-tactical-orange" />
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 border-b-2 border-r-2 border-tactical-orange" />
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-black/60 font-mono text-[10px] tracking-widest text-tactical-orange uppercase">
                LIVE · DAY {dayNumber}
              </div>
            </div>
          </>
        ) : displaySrc ? (
          <img
            src={displaySrc}
            alt={`Day ${dayNumber} progress`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center p-6 space-y-2">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Camera className="h-6 w-6 text-tactical-orange" />
            </div>
            <p className="font-display uppercase tracking-wider text-sm text-white/90">
              No Progress Photo Captured
            </p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Open your webcam to snap today’s progress selfie. Your photo stays strictly on this device.
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Controls */}
      {!disabled && (
        <div className="flex flex-wrap gap-2.5">
          {!cameraActive && !capturedPreview && (
            <>
              <button type="button" onClick={openWebcam} className="btn-tactical text-xs py-2.5 px-4">
                <Camera className="h-4 w-4" />
                {savedPhoto ? 'Retake via Webcam' : 'Open Webcam'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary text-xs py-2.5 px-4"
              >
                <Upload className="h-4 w-4" />
                Import Local Photo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLocalFile}
              />
            </>
          )}

          {cameraActive && (
            <>
              <button type="button" onClick={captureSelfie} className="btn-tactical text-xs py-2.5 px-5">
                <Camera className="h-4 w-4" />
                Capture Selfie
              </button>
              <button type="button" onClick={stopCamera} className="btn-secondary text-xs py-2.5 px-4">
                <VideoOff className="h-4 w-4" />
                Close Camera
              </button>
            </>
          )}

          {capturedPreview && (
            <>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="btn-tactical text-xs py-2.5 px-5"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Photo'}
              </button>
              <button type="button" onClick={openWebcam} className="btn-secondary text-xs py-2.5 px-4">
                <RefreshCw className="h-4 w-4" />
                Retake Photo
              </button>
              <button
                type="button"
                onClick={() => setCapturedPreview(null)}
                className="btn-secondary text-xs py-2.5 px-4"
              >
                Cancel
              </button>
            </>
          )}

          {savedPhoto && !capturedPreview && !cameraActive && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-semibold hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Remove Photo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
