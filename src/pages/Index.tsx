import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ScanSearch,
  BookOpen,
  Shield,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import WebcamDetector from "@/components/WebcamDetector";
import StatsPanel from "@/components/StatsPanel";
import DetectionLog from "@/components/DetectionLog";
import ControlPanel from "@/components/ControlPanel";
import CallAlertPanel from "@/components/CallAlertPanel";
import { useArduinoSerial } from "@/hooks/useArduinoSerial";
import { useCallAlert } from "@/hooks/useCallAlert";
import { useSmsAlert } from "@/hooks/useSmsAlert";
import type { DetectionResult, LogEntry } from "@/components/WebcamDetector";

const Index = () => {
  const [totalScans, setTotalScans] = useState(0);
  const [leopardDetections, setLeopardDetections] = useState(0);
  const [lastDetectionTime, setLastDetectionTime] = useState<Date | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [currentConfidence, setCurrentConfidence] = useState<number | null>(null);
  const [detectionLog, setDetectionLog] = useState<LogEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  const [scanInterval, setScanInterval] = useState(5);
  const [buzzerDuration, setBuzzerDuration] = useState(3000);
  const [cooldownTime, setCooldownTime] = useState(10);

  const arduino = useArduinoSerial();
  const { triggerCall, isCalling } = useCallAlert();
  const { triggerSms, isSending: isSendingSms } = useSmsAlert();

  const [phoneNumbers, setPhoneNumbers] = useState<string[]>([]);
  const [callAlertsEnabled, setCallAlertsEnabled] = useState(true);
  const [smsAlertsEnabled, setSmsAlertsEnabled] = useState(true);

  const handleResult = useCallback((result: DetectionResult) => {
    setTotalScans((c) => c + 1);
    setCurrentConfidence(result.confidence);
    setIsMonitoring(true);
    if (result.detected) {
      setLeopardDetections((c) => c + 1);
      setLastDetectionTime(new Date());
    }
  }, []);

  const handleLogUpdate = useCallback((log: LogEntry[]) => {
    setDetectionLog(log);
  }, []);

  const handleBuzzerTrigger = useCallback(
    (durationMs: number) => {
      if (arduino.status === "connected") {
        arduino.triggerBuzzer(durationMs);
      }
    },
    [arduino]
  );

  const handleCallTrigger = useCallback((frameUrl?: string) => {
    if (phoneNumbers.length === 0) return;
    const cooldownSec = Math.max(cooldownTime, 30);
    if (callAlertsEnabled) {
      triggerCall(phoneNumbers, {
        respectCooldown: true,
        cooldownSec,
        silent: true,
      });
    }
    if (smsAlertsEnabled) {
      const baseMsg =
        "WARNING ALERT - Leopard detected in your area. Stay safe, remain indoors and avoid going outside.";
      const message = frameUrl
        ? `${baseMsg} Snapshot: ${frameUrl} - LeopardGuard AI`
        : `${baseMsg} - LeopardGuard AI`;
      triggerSms(phoneNumbers, {
        respectCooldown: true,
        cooldownSec,
        silent: true,
        message,
      });
    }
  }, [callAlertsEnabled, smsAlertsEnabled, phoneNumbers, triggerCall, triggerSms, cooldownTime]);

  const handleTestCall = useCallback(() => {
    triggerCall(phoneNumbers);
  }, [phoneNumbers, triggerCall]);

  const handleTestSms = useCallback(() => {
    triggerSms(phoneNumbers);
  }, [phoneNumbers, triggerSms]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center glow-border">
              <Shield className="w-4.5 h-4.5 text-primary" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">
                LeopardGuard <span className="text-primary">AI</span>
              </h1>
              <p className="text-[10px] text-muted-foreground tracking-wider uppercase mt-0.5">
                Wildlife Detection & Alert System
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted border border-border text-xs">
              <Radio className="w-3 h-3 text-primary" />
              <span className="text-muted-foreground font-mono">
                {isMonitoring ? "Monitoring" : "Standby"}
              </span>
            </div>
            <Link to="/about">
              <Button variant="ghost" size="sm">
                <BookOpen className="w-4 h-4 mr-1.5" />
                Docs
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Stats */}
        <StatsPanel
          totalScans={totalScans}
          leopardDetections={leopardDetections}
          lastDetectionTime={lastDetectionTime}
          isMonitoring={isMonitoring}
          currentConfidence={currentConfidence}
        />

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Camera — takes 2 cols */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <ScanSearch className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Live Camera Feed</h2>
            </div>
            <WebcamDetector
              onResult={handleResult}
              onLogUpdate={handleLogUpdate}
              scanInterval={scanInterval}
              buzzerDuration={buzzerDuration}
              cooldownTime={cooldownTime}
              onBuzzerTrigger={handleBuzzerTrigger}
              onCallTrigger={handleCallTrigger}
            />
          </div>

          {/* Sidebar — control panel */}
          <div className="space-y-4">
            <ControlPanel
              arduinoStatus={arduino.status}
              onConnect={arduino.connect}
              onDisconnect={arduino.disconnect}
              showSettings={showSettings}
              onToggleSettings={() => setShowSettings((s) => !s)}
              scanInterval={scanInterval}
              setScanInterval={setScanInterval}
              buzzerDuration={buzzerDuration}
              setBuzzerDuration={setBuzzerDuration}
              cooldownTime={cooldownTime}
              setCooldownTime={setCooldownTime}
            />
            <CallAlertPanel
              phoneNumbers={phoneNumbers}
              setPhoneNumbers={setPhoneNumbers}
              callAlertsEnabled={callAlertsEnabled}
              setCallAlertsEnabled={setCallAlertsEnabled}
              onTestCall={handleTestCall}
              isCalling={isCalling}
              smsAlertsEnabled={smsAlertsEnabled}
              setSmsAlertsEnabled={setSmsAlertsEnabled}
              onTestSms={handleTestSms}
              isSendingSms={isSendingSms}
            />
          </div>
        </div>

        {/* Detection Log */}
        <DetectionLog log={detectionLog} />
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            LeopardGuard AI — Final Year Project 2025–26
          </p>
          <p className="text-xs text-muted-foreground">
            Powered by Google Gemini AI • Arduino IoT
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
