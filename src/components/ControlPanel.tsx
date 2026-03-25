import { Button } from "@/components/ui/button";
import { Usb, Unplug, Settings } from "lucide-react";
import type { SerialStatus } from "@/hooks/useArduinoSerial";

type Props = {
  arduinoStatus: SerialStatus;
  onConnect: () => void;
  onDisconnect: () => void;
  showSettings: boolean;
  onToggleSettings: () => void;
  scanInterval: number;
  setScanInterval: (v: number) => void;
  buzzerDuration: number;
  setBuzzerDuration: (v: number) => void;
  cooldownTime: number;
  setCooldownTime: (v: number) => void;
};

const ControlPanel = ({
  arduinoStatus,
  onConnect,
  onDisconnect,
  showSettings,
  onToggleSettings,
  scanInterval,
  setScanInterval,
  buzzerDuration,
  setBuzzerDuration,
  cooldownTime,
  setCooldownTime,
}: Props) => {
  const statusDot =
    arduinoStatus === "connected"
      ? "bg-[hsl(var(--detection-safe))]"
      : arduinoStatus === "connecting"
        ? "bg-[hsl(var(--detection-scanning))] animate-pulse"
        : arduinoStatus === "error"
          ? "bg-[hsl(var(--detection-alert))]"
          : "bg-muted-foreground";

  const statusLabel =
    arduinoStatus === "connected"
      ? "Connected"
      : arduinoStatus === "connecting"
        ? "Connecting…"
        : arduinoStatus === "error"
          ? "Error"
          : "Disconnected";

  return (
    <div className="stat-card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Hardware Control</h3>
        <Button variant="ghost" size="sm" onClick={onToggleSettings}>
          <Settings className="w-4 h-4" />
        </Button>
      </div>

      {/* Arduino Status */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
            <Usb className="w-4 h-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Arduino Board</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className={`w-2 h-2 rounded-full ${statusDot}`} />
              <span className="text-xs text-muted-foreground">{statusLabel}</span>
            </div>
          </div>
        </div>
        {arduinoStatus !== "connected" ? (
          <Button variant="outline" size="sm" onClick={onConnect} disabled={arduinoStatus === "connecting"}>
            <Usb className="w-3.5 h-3.5 mr-1.5" />
            {arduinoStatus === "connecting" ? "Connecting…" : "Connect"}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={onDisconnect}>
            <Unplug className="w-3.5 h-3.5 mr-1.5" />
            Disconnect
          </Button>
        )}
      </div>

      {/* Settings */}
      {showSettings && (
        <div className="space-y-3 pt-2 border-t border-border">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Configuration</p>
          <div className="grid grid-cols-1 gap-3">
            <SettingInput
              label="Scan Interval"
              unit="seconds"
              value={scanInterval}
              onChange={setScanInterval}
              min={2}
              max={60}
            />
            <SettingInput
              label="Buzzer Duration"
              unit="milliseconds"
              value={buzzerDuration}
              onChange={setBuzzerDuration}
              min={500}
              max={30000}
              step={500}
            />
            <SettingInput
              label="Buzzer Cooldown"
              unit="seconds"
              value={cooldownTime}
              onChange={setCooldownTime}
              min={5}
              max={120}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const SettingInput = ({
  label,
  unit,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
}) => (
  <div className="flex items-center justify-between gap-3">
    <div>
      <span className="text-sm text-foreground">{label}</span>
      <span className="text-xs text-muted-foreground ml-1.5">({unit})</span>
    </div>
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-24 h-8 rounded-md border border-input bg-background px-3 text-sm text-foreground font-mono text-right"
    />
  </div>
);

export default ControlPanel;
