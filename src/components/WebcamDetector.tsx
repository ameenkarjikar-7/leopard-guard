import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Camera,
  CameraOff,
  ScanSearch,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type DetectionResult = {
  detected: boolean;
  confidence: number;
  description: string;
};

export type LogEntry = {
  time: Date;
  detected: boolean;
  confidence: number;
  description: string;
};

type Props = {
  onResult?: (result: DetectionResult) => void;
  onLogUpdate?: (log: LogEntry[]) => void;
  scanInterval: number;
  buzzerDuration: number;
  cooldownTime: number;
  onBuzzerTrigger?: (durationMs: number) => void;
  onCallTrigger?: (frameUrl?: string) => void;
};

const MAX_IMAGE_DIMENSION = 480;
const JPEG_QUALITY = 0.5;

const WebcamDetector = ({
  onResult,
  onLogUpdate,
  scanInterval,
  buzzerDuration,
  cooldownTime,
  onBuzzerTrigger,
  onCallTrigger,
}: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningRef = useRef(false);
  const continuousRef = useRef(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [continuous, setContinuous] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [detectionLog, setDetectionLog] = useState<LogEntry[]>([]);

  const cooldownRef = useRef(false);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 640, height: 480 },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setIsStreaming(true);
    } catch {
      toast.error("Could not access camera. Please allow camera permissions.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsStreaming(false);
    setContinuous(false);
    continuousRef.current = false;
    setResult(null);
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;

    // Downscale to reduce payload size
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(vw, vh));
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  }, []);

  const captureFrameBlob = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      // Reuse the canvas already populated by captureFrame (slightly higher quality for SMS)
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.7);
    });
  }, []);

  const uploadDetectionFrame = useCallback(async (): Promise<string | undefined> => {
    try {
      const blob = await captureFrameBlob();
      if (!blob) return undefined;
      const filename = `${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage
        .from("detection-frames")
        .upload(filename, blob, { contentType: "image/jpeg", upsert: false });
      if (error) {
        console.error("Frame upload failed:", error);
        return undefined;
      }
      const { data } = supabase.storage.from("detection-frames").getPublicUrl(filename);
      return data?.publicUrl;
    } catch (e) {
      console.error("Frame upload error:", e);
      return undefined;
    }
  }, [captureFrameBlob]);

  const analyze = useCallback(async (): Promise<DetectionResult | null> => {
    if (scanningRef.current) return null;
    const frame = captureFrame();
    if (!frame) return null;
    scanningRef.current = true;
    setIsScanning(true);

    try {
      const { data, error } = await supabase.functions.invoke("detect-leopard", {
        body: { image: frame },
      });
      if (error) throw error;
      const res = data as DetectionResult;
      setResult(res);
      onResult?.(res);

      const newLog: LogEntry[] = [
        { time: new Date(), ...res },
        ...detectionLog.slice(0, 99),
      ];
      setDetectionLog(newLog);
      onLogUpdate?.(newLog);

      if (res.detected) {
        toast.warning("🐆 Leopard detected!", { duration: 5000 });
        if (!cooldownRef.current) {
          onBuzzerTrigger?.(buzzerDuration);
          // Upload snapshot then fire call/SMS alert (non-blocking)
          uploadDetectionFrame().then((frameUrl) => {
            onCallTrigger?.(frameUrl);
          });
          cooldownRef.current = true;
          setTimeout(() => {
            cooldownRef.current = false;
          }, cooldownTime * 1000);
        }
      }
      return res;
    } catch (e: any) {
      console.error("Detection error:", e);
      toast.error(e.message || "Detection failed. Retrying...");
      return null;
    } finally {
      scanningRef.current = false;
      setIsScanning(false);
    }
  }, [captureFrame, buzzerDuration, cooldownTime, detectionLog, onResult, onLogUpdate, onBuzzerTrigger, onCallTrigger, uploadDetectionFrame]);

  useEffect(() => {
    continuousRef.current = continuous;
  }, [continuous]);

  useEffect(() => {
    if (!continuous || !isStreaming) return;
    let cancelled = false;
    const loop = async () => {
      while (continuousRef.current && !cancelled) {
        await analyze();
        await new Promise((r) => setTimeout(r, scanInterval * 1000));
      }
    };
    loop();
    return () => { cancelled = true; };
  }, [continuous, isStreaming, scanInterval, analyze]);

  const borderColor = result
    ? result.detected
      ? "border-[hsl(var(--detection-alert))] alert-glow"
      : "border-[hsl(var(--detection-safe))] glow-border"
    : isScanning
      ? "border-[hsl(var(--detection-scanning))]"
      : "border-border";

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className={`relative w-full aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all duration-500 ${borderColor} bg-card`}>
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        
        {!isStreaming && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-card">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
              <Camera className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-muted-foreground text-sm font-medium">Camera Offline</p>
              <p className="text-muted-foreground/60 text-xs mt-1">Click "Start Camera" to begin monitoring</p>
            </div>
          </div>
        )}

        {isScanning && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-sm scan-line-animation">
            <div className="glass-panel px-5 py-3 flex items-center gap-3">
              <ScanSearch className="w-5 h-5 text-primary scan-pulse" />
              <span className="text-sm font-medium text-foreground">Analyzing Frame…</span>
            </div>
          </div>
        )}

        {continuous && (
          <div className="absolute top-3 left-3 flex items-center gap-2 glass-panel px-3 py-1.5">
            <div className="w-2 h-2 rounded-full bg-[hsl(var(--detection-alert))] animate-pulse" />
            <span className="text-xs font-semibold tracking-wider text-foreground">LIVE MONITORING</span>
          </div>
        )}

        {result && isStreaming && (
          <div className="absolute bottom-3 left-3 right-3 glass-panel px-4 py-3 flex items-center gap-3">
            {result.detected ? (
              <AlertTriangle className="w-5 h-5 text-[hsl(var(--detection-alert))] shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[hsl(var(--detection-safe))] shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold ${result.detected ? "text-[hsl(var(--detection-alert))]" : "text-[hsl(var(--detection-safe))]"}`}>
                {result.detected ? "LEOPARD DETECTED" : "Area Clear"}
              </p>
              <p className="text-xs text-muted-foreground truncate">{result.description}</p>
            </div>
            <span className="text-xs font-mono text-muted-foreground">{result.confidence}%</span>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {!isStreaming ? (
          <Button onClick={startCamera} size="lg" className="gap-2">
            <Camera className="w-4 h-4" />
            Start Camera
          </Button>
        ) : (
          <>
            <Button variant="destructive" onClick={stopCamera} size="lg" className="gap-2">
              <CameraOff className="w-4 h-4" />
              Stop Camera
            </Button>
            <Button onClick={() => analyze()} disabled={isScanning} size="lg" className="gap-2">
              <ScanSearch className="w-4 h-4" />
              {isScanning ? "Analyzing…" : "Scan Now"}
            </Button>
            <Button
              variant={continuous ? "secondary" : "outline"}
              onClick={() => setContinuous((p) => !p)}
              size="lg"
            >
              {continuous ? "⏸ Stop Monitoring" : "▶ Continuous Monitor"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default WebcamDetector;
