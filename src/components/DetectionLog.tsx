import type { LogEntry } from "@/components/WebcamDetector";
import { AlertTriangle, ShieldCheck } from "lucide-react";

type Props = {
  log: LogEntry[];
};

const DetectionLog = ({ log }: Props) => {
  if (log.length === 0) {
    return (
      <div className="stat-card flex items-center justify-center py-12">
        <p className="text-sm text-muted-foreground">No scan results yet. Start monitoring to begin.</p>
      </div>
    );
  }

  return (
    <div className="stat-card overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Detection History</h3>
        <span className="text-xs text-muted-foreground font-mono">{log.length} records</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left text-xs font-medium text-muted-foreground py-2 pr-4">Time</th>
              <th className="text-left text-xs font-medium text-muted-foreground py-2 pr-4">Status</th>
              <th className="text-left text-xs font-medium text-muted-foreground py-2 pr-4">Confidence</th>
              <th className="text-left text-xs font-medium text-muted-foreground py-2">Description</th>
            </tr>
          </thead>
          <tbody>
            {log.map((entry, i) => (
              <tr
                key={i}
                className={`border-b border-border/50 last:border-0 transition-colors ${
                  entry.detected ? "bg-[hsl(var(--detection-alert)/0.05)]" : ""
                }`}
              >
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  <span className="text-xs font-mono text-muted-foreground">
                    {entry.time.toLocaleTimeString()}
                  </span>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="flex items-center gap-1.5">
                    {entry.detected ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--detection-alert))]" />
                        <span className="text-xs font-semibold text-[hsl(var(--detection-alert))]">
                          LEOPARD
                        </span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-[hsl(var(--detection-safe))]" />
                        <span className="text-xs text-[hsl(var(--detection-safe))]">Clear</span>
                      </>
                    )}
                  </div>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          entry.detected
                            ? "bg-[hsl(var(--detection-alert))]"
                            : "bg-[hsl(var(--detection-safe))]"
                        }`}
                        style={{ width: `${entry.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {entry.confidence}%
                    </span>
                  </div>
                </td>
                <td className="py-2.5">
                  <span className="text-xs text-muted-foreground line-clamp-1">
                    {entry.description}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DetectionLog;
