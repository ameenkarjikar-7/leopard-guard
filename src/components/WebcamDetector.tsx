import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Camera,
  CameraOff,
  ScanSearch,
  AlertTriangle,
  ShieldCheck,
  Usb,
  Unplug,
  Settings,
  Activity,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useArduinoSerial } from "@/hooks/useArduinoSerial";

type DetectionResult = {
  detected: boolean;
  confidence: number;
  description: string;
};

type LogEntry = {
  time: Date;
  detected: boolean;
  confidence: number;
  description: string;
};

const WebcamDetector = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningRef = useRef(false);
  const continuousRef = useRef(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [continuous, setContinuous] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const [detectionLog, setDetectionLog] = useState<LogEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  // Configurable settings
  const [scanInterval, setScanInterval] = useState(5); // seconds between scans
  const [buzzerDuration, setBuzzerDuration] = useState(3000); // ms buzzer stays on
  const [cooldownTime, setCooldownTime] = useState(10); // seconds cooldown after buzzer

  const arduino = useArduinoSerial();
  const cooldownRef = useRef(false);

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
    setContinuous(false);
    continuousRef.current = false;
    setResult(null);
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
      setScanCount((c) => c + 1);
      setDetectionLog((prev) => [
        { time: new Date(), ...res },
        ...prev.slice(0, 49),
      ]);

      if (res.detected) {
        toast.warning("🐆 Leopard detected!", { duration: 5000 });
        // Trigger Arduino buzzer if connected and not in cooldown
        if (arduino.status === "connected" && !cooldownRef.current) {
          arduino.triggerBuzzer(buzzerDuration);
          cooldownRef.current = true;
          setTimeout(() => {
            cooldownRef.current = false;
          }, cooldownTime * 1000);
        }
      }
      return res;
    } catch (e: any) {
      toast.error(e.message || "Detection failed");
      return null;
    } finally {
      scanningRef.current = false;
      setIsScanning(false);
    }
  }, [captureFrame, arduino, buzzerDuration, cooldownTime]);

  // Continuous scanning loop
  useEffect(() => {
    continuousRef.current = continuous;
  }, [continuous]);

  useEffect(() => {
    if (!continuous || !isStreaming) return;

    let cancelled = false;

    const loop = async () => {
      while (continuousRef.current && !cancelled) {
        await analyze();
        // Wait for the scan interval
        await new Promise((r) => setTimeout(r, scanInterval * 1000));
      }
    };

    loop();
    return () => {
      cancelled = true;
    };
  }, [continuous, isStreaming, scanInterval, analyze]);

  const borderColor = result
    ? result.detected
      ? "border-[hsl(var(--detection-alert))]"
      : "border-[hsl(var(--detection-safe))]"
    : isScanning
      ? "border-[hsl(var(--detection-scanning))]"
      : "border-border";

  const statusDot = arduino.status === "connected"
    ? "bg-[hsl(var(--detection-safe))]"
    : arduino.status === "error"
      ? "bg-[hsl(var(--detection-alert))]"
      : "bg-muted-foreground";

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto">
      {/* Arduino & Status Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card border border-border p-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${statusDot}`} />
            <span className="text-xs text-muted-foreground">
              Arduino: {arduino.status}
            </span>
          </div>
          {arduino.status !== "connected" ? (
            <Button variant="outline" size="sm" onClick={arduino.connect}>
              <Usb className="w-3.5 h-3.5 mr-1.5" />
              Connect Arduino
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={arduino.disconnect}>
              <UsbOff className="w-3.5 h-3.5 mr-1.5" />
              Disconnect
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity className="w-3.5 h-3.5" />
            Scans: {scanCount}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSettings((s) => !s)}
          >
            <Settings className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="w-full rounded-xl bg-card border border-border p-4 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs text-muted-foreground">Scan interval (sec)</span>
              <input
                type="number"
                min={2}
                max={60}
                value={scanInterval}
                onChange={(e) => setScanInterval(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs text-muted-foreground">Buzzer duration (ms)</span>
              <input
                type="number"
                min={500}
                max={30000}
                step={500}
                value={buzzerDuration}
                onChange={(e) => setBuzzerDuration(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs text-muted-foreground">Cooldown after buzz (sec)</span>
              <input
                type="number"
                min={5}
                max={120}
                value={cooldownTime}
                onChange={(e) => setCooldownTime(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
          </div>
        </div>
      )}

      {/* Video feed */}
      <div
        className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors duration-500 ${borderColor} bg-card`}
      >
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
        {continuous && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-card/90 px-2.5 py-1 rounded-md border border-border">
            <div className="w-2 h-2 rounded-full bg-[hsl(var(--detection-alert))] animate-pulse" />
            <span className="text-xs font-medium text-foreground">LIVE</span>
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
            <Button onClick={() => analyze()} disabled={isScanning} size="lg">
              <ScanSearch className="w-4 h-4 mr-2" />
              {isScanning ? "Scanning…" : "Scan Now"}
            </Button>
            <Button
              variant={continuous ? "secondary" : "outline"}
              onClick={() => setContinuous((p) => !p)}
              size="lg"
            >
              {continuous ? "⏸ Stop Continuous" : "▶ Start Continuous"}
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

      {/* Detection Log */}
      {detectionLog.length > 0 && (
        <div className="w-full rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Detection Log</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {detectionLog.map((entry, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 text-xs p-2 rounded-lg ${
                  entry.detected ? "bg-[hsl(var(--detection-alert)/0.08)]" : "bg-muted/50"
                }`}
              >
                <span className="text-muted-foreground whitespace-nowrap">
                  {entry.time.toLocaleTimeString()}
                </span>
                <span className={entry.detected ? "text-[hsl(var(--detection-alert))] font-semibold" : "text-muted-foreground"}>
                  {entry.detected ? "🐆 LEOPARD" : "Clear"}
                </span>
                <span className="text-muted-foreground">{entry.confidence}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WebcamDetector;
