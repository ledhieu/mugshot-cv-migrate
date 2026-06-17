import { useRef, useState, useCallback } from "react";
import { Camera, Upload, RotateCcw, Check } from "lucide-react";

interface CameraCaptureProps {
  onCapture: (imageBase64: string) => void;
}

export function CameraCapture({ onCapture }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<"idle" | "camera" | "preview">("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setMode("camera");
    } catch {
      setCameraError("Camera access denied. Upload a photo instead.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const offsetX = (video.videoWidth - size) / 2;
    const offsetY = (video.videoHeight - size) / 2;
    ctx.drawImage(video, offsetX, offsetY, size, size, 0, 0, size, size);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCamera();
    setPreview(dataUrl);
    setMode("preview");
  }, [stopCamera]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = Math.min(img.width, img.height);
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        const offsetX = (img.width - size) / 2;
        const offsetY = (img.height - size) / 2;
        ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setPreview(dataUrl);
        setMode("preview");
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  }, []);

  const reset = useCallback(() => {
    stopCamera();
    setPreview(null);
    setMode("idle");
    setCameraError(null);
  }, [stopCamera]);

  const confirm = useCallback(() => {
    if (preview) onCapture(preview);
  }, [preview, onCapture]);

  return (
    <div className="flex flex-col items-center gap-6">
      <canvas ref={canvasRef} className="hidden" />

      {/* Camera/Preview display */}
      <div
        className="relative overflow-hidden rounded-2xl border-2"
        style={{
          width: 320,
          height: 320,
          borderColor: "rgba(55,16,16,0.2)",
          background: "#fff6eb",
        }}
      >
        {mode === "idle" && (
          <div className="flex flex-col items-center justify-center w-full h-full gap-4 text-center px-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "rgba(55,16,16,0.08)" }}>
              <Camera size={28} style={{ color: "#240703" }} />
            </div>
            <p style={{ color: "#7a5c4a", fontSize: 14 }}>Your face goes here</p>
          </div>
        )}

        {mode === "camera" && (
          <video
            ref={videoRef}
            className="w-full h-full object-cover scale-x-[-1]"
            autoPlay
            playsInline
            muted
          />
        )}

        {mode === "preview" && preview && (
          <img src={preview} alt="Your captured face" className="w-full h-full object-cover" />
        )}

        {/* Crosshair overlay for camera mode */}
        {mode === "camera" && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-8 border-2 rounded-full" style={{ borderColor: "rgba(55,16,16,0.25)" }} />
            <div className="absolute top-1/2 left-4 right-4 h-px" style={{ background: "rgba(55,16,16,0.15)" }} />
            <div className="absolute left-1/2 top-4 bottom-4 w-px" style={{ background: "rgba(55,16,16,0.15)" }} />
          </div>
        )}

        {/* Preview checkmark */}
        {mode === "preview" && (
          <div className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#240703" }}>
            <Check size={16} color="#fff" />
          </div>
        )}
      </div>

      {cameraError && (
        <p style={{ color: "#ef4444", fontSize: 13 }}>{cameraError}</p>
      )}

      {/* Controls */}
      <div className="flex flex-col items-center gap-3 w-full max-w-xs">
        {mode === "idle" && (
          <>
            <button
              onClick={startCamera}
              className="w-full py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95"
              style={{ background: "#240703", color: "#fff", cursor: "pointer" }}
            >
              <Camera size={18} />
              Take a selfie
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95"
              style={{ background: "#fce2c1", color: "#371010", border: "1px solid rgba(55,16,16,0.15)", cursor: "pointer" }}
            >
              <Upload size={18} />
              Upload photo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </>
        )}

        {mode === "camera" && (
          <div className="flex gap-3 w-full">
            <button
              onClick={reset}
              className="flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90"
              style={{ background: "#fce2c1", color: "#371010", border: "1px solid rgba(55,16,16,0.15)" }}
            >
              <RotateCcw size={16} />
              Cancel
            </button>
            <button
              onClick={capturePhoto}
              className="flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95"
              style={{ background: "#240703", color: "#fff" }}
            >
              <Camera size={16} />
              Capture
            </button>
          </div>
        )}

        {mode === "preview" && (
          <div className="flex gap-3 w-full">
            <button
              onClick={reset}
              className="flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90"
              style={{ background: "#fce2c1", color: "#371010", border: "1px solid rgba(55,16,16,0.15)" }}
            >
              <RotateCcw size={16} />
              Retake
            </button>
            <button
              onClick={confirm}
              className="flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95"
              style={{ background: "#240703", color: "#fff" }}
            >
              <Check size={16} />
              Analyze me
            </button>
          </div>
        )}
      </div>

      <p style={{ color: "#7a5c4a", fontSize: 12, textAlign: "center" }}>
        No face data is stored. Your photo is analyzed and discarded.
      </p>
    </div>
  );
}
