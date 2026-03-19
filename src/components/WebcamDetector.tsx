import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff, ScanSearch, AlertTriangle, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type DetectionResult = {
  detected: boolean;
  confidence: number;
  description: string;
};

const WebcamDetector = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [loading, setLoading] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 640, height: 480 },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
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
    setAutoScan(false);
    setResult(null);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.7);
  }, []);

  const analyze = useCallback(async () => {
    if (loading) return;
    const frame = captureFrame();
    if (!frame) return;
    setLoading(true);
    setIsScanning(true);

    try {
      const { data, error } = await supabase.functions.invoke("detect-leopard", {
        body: { image: frame },
      });
      if (error) throw error;
      setResult(data as DetectionResult);
      if ((data as DetectionResult).detected) {
        toast.warning("🐆 Leopard detected!", { duration: 5000 });
      }
    } catch (e: any) {
      toast.error(e.message || "Detection failed");
    } finally {
      setLoading(false);
      setIsScanning(false);
    }
  }, [captureFrame, loading]);

  // Auto-scan every 4 seconds
  useEffect(() => {
    if (autoScan && isStreaming) {
      analyze();
      intervalRef.current = setInterval(analyze, 4000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoScan, isStreaming, analyze]);

  const borderColor = result
    ? result.detected
      ? "border-[hsl(var(--detection-alert))]"
      : "border-[hsl(var(--detection-safe))]"
    : isScanning
      ? "border-[hsl(var(--detection-scanning))]"
      : "border-border";

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto">
      {/* Video feed */}
      <div className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors duration-500 ${borderColor} bg-card`}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {!isStreaming && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card">
            <Camera className="w-12 h-12 text-muted-foreground" />
            <p className="text-muted-foreground text-sm">Camera off</p>
          </div>
        )}
        {isScanning && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/30 backdrop-blur-sm">
            <div className="flex items-center gap-2 bg-card/90 px-4 py-2 rounded-lg border border-border">
              <ScanSearch className="w-5 h-5 text-primary animate-pulse" />
              <span className="text-sm text-foreground font-medium">Scanning…</span>
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {!isStreaming ? (
          <Button onClick={startCamera} size="lg">
            <Camera className="w-4 h-4 mr-2" />
            Start Camera
          </Button>
        ) : (
          <>
            <Button variant="destructive" onClick={stopCamera} size="lg">
              <CameraOff className="w-4 h-4 mr-2" />
              Stop
            </Button>
            <Button onClick={analyze} disabled={loading} size="lg">
              <ScanSearch className="w-4 h-4 mr-2" />
              {loading ? "Scanning…" : "Scan Now"}
            </Button>
            <Button
              variant={autoScan ? "secondary" : "outline"}
              onClick={() => setAutoScan((p) => !p)}
              size="lg"
            >
              {autoScan ? "Auto-scan ON" : "Auto-scan OFF"}
            </Button>
          </>
        )}
      </div>

      {/* Result */}
      {result && (
        <div
          className={`w-full rounded-xl border-2 p-5 transition-all duration-500 ${
            result.detected
              ? "border-[hsl(var(--detection-alert))] bg-[hsl(var(--detection-alert)/0.08)]"
              : "border-[hsl(var(--detection-safe))] bg-[hsl(var(--detection-safe)/0.08)]"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.detected ? (
              <AlertTriangle className="w-6 h-6 text-[hsl(var(--detection-alert))] shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-[hsl(var(--detection-safe))] shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="font-bold text-lg text-foreground">
                {result.detected ? "🐆 Leopard Detected!" : "No Leopard Detected"}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Confidence: {result.confidence}%
              </p>
              <p className="text-sm text-secondary-foreground mt-2">
                {result.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebcamDetector;
