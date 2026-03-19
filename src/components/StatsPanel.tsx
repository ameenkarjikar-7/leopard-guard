import {
  ScanSearch,
  Activity,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Eye,
} from "lucide-react";

type Props = {
  totalScans: number;
  leopardDetections: number;
  lastDetectionTime: Date | null;
  isMonitoring: boolean;
  currentConfidence: number | null;
};

const StatsPanel = ({
  totalScans,
  leopardDetections,
  lastDetectionTime,
  isMonitoring,
  currentConfidence,
}: Props) => {
  const detectionRate =
    totalScans > 0 ? ((leopardDetections / totalScans) * 100).toFixed(1) : "0.0";

  const stats = [
    {
      label: "Total Scans",
      value: totalScans.toString(),
      icon: ScanSearch,
      color: "text-primary",
    },
    {
      label: "Detections",
      value: leopardDetections.toString(),
      icon: AlertTriangle,
      color: leopardDetections > 0 ? "text-[hsl(var(--detection-alert))]" : "text-muted-foreground",
    },
    {
      label: "Detection Rate",
      value: `${detectionRate}%`,
      icon: Activity,
      color: "text-accent",
    },
    {
      label: "Status",
      value: isMonitoring ? "Active" : "Idle",
      icon: Eye,
      color: isMonitoring ? "text-[hsl(var(--detection-safe))]" : "text-muted-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <div key={stat.label} className="stat-card">
          <div className="flex items-center gap-2 mb-2">
            <stat.icon className={`w-4 h-4 ${stat.color}`} />
            <span className="text-xs text-muted-foreground font-medium">{stat.label}</span>
          </div>
          <p className={`text-2xl font-bold font-mono ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
};

export default StatsPanel;
