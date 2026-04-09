import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePlotterStore } from "@/store/plotterStore";
import type { NavLogEntry, SyncStatus, TelemetryData } from "@/types/plotter";
import { useEffect, useRef, useState } from "react";

// ─── Sparkline ───────────────────────────────────────────────────────────────

function Sparkline({
  data,
  color = "oklch(0.45 0.18 240)",
  height = 28,
  width = 80,
}: {
  data: number[];
  color?: string;
  height?: number;
  width?: number;
}) {
  if (data.length < 2) return <div style={{ width, height }} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const polyline = pts.join(" ");
  const last = pts[pts.length - 1].split(",");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="overflow-visible"
    >
      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} opacity="0.9" />
    </svg>
  );
}

// ─── Arc Gauge ────────────────────────────────────────────────────────────────

function ArcGauge({ value }: { value: number }) {
  const pct = Math.min(1, Math.max(0, value / 100));
  const r = 44;
  const cx = 56;
  const cy = 56;
  const totalArc = 0.75; // 270° sweep
  const circumference = 2 * Math.PI * r;
  const trackDash = circumference * totalArc;
  const fillDash = circumference * totalArc * pct;
  const gapDash = circumference - trackDash;
  const startRotate = 135;

  // Color transitions: green <60%, amber 60-80%, red >80%
  const gaugeColor =
    value >= 80
      ? "oklch(0.60 0.22 25)"
      : value >= 60
        ? "oklch(0.72 0.19 52)"
        : "oklch(0.62 0.19 145)";

  // Needle tip position
  const needleAngle = startRotate + pct * 270;
  const rad = (needleAngle * Math.PI) / 180;
  const nx = cx + r * Math.cos(rad);
  const ny = cy + r * Math.sin(rad);

  return (
    <svg
      width="112"
      height="88"
      viewBox="0 0 112 88"
      aria-label={`Engine load: ${value.toFixed(0)}%`}
      role="img"
    >
      <title>Engine load: {value.toFixed(0)}%</title>
      {/* Track */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="oklch(0.22 0 0)"
        strokeWidth="9"
        strokeDasharray={`${trackDash} ${gapDash}`}
        strokeLinecap="round"
        transform={`rotate(${startRotate} ${cx} ${cy})`}
      />
      {/* Fill arc */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={gaugeColor}
        strokeWidth="9"
        strokeDasharray={`${fillDash} ${circumference - fillDash}`}
        strokeLinecap="round"
        transform={`rotate(${startRotate} ${cx} ${cy})`}
        style={{ transition: "stroke-dasharray 0.5s ease, stroke 0.4s ease" }}
      />
      {/* Tick marks */}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const a = ((startRotate + t * 270) * Math.PI) / 180;
        const x1 = cx + (r - 6) * Math.cos(a);
        const y1 = cy + (r - 6) * Math.sin(a);
        const x2 = cx + (r + 2) * Math.cos(a);
        const y2 = cy + (r + 2) * Math.sin(a);
        return (
          <line
            key={t}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="oklch(0.38 0 0)"
            strokeWidth="1.5"
          />
        );
      })}
      {/* Needle dot */}
      <circle cx={nx} cy={ny} r="3" fill={gaugeColor} opacity="0.9" />
      {/* Center value */}
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="oklch(0.93 0 0)"
        fontSize="20"
        fontFamily="'Geist Mono', monospace"
        fontWeight="700"
      >
        {value.toFixed(0)}
      </text>
      <text
        x={cx}
        y={cy + 14}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="oklch(0.55 0 0)"
        fontSize="9"
        fontFamily="'Geist Mono', monospace"
        letterSpacing="2"
      >
        %
      </text>
      {/* Range labels */}
      <text
        x="6"
        y="84"
        textAnchor="middle"
        fill="oklch(0.42 0 0)"
        fontSize="7"
        fontFamily="'Geist Mono', monospace"
      >
        0
      </text>
      <text
        x="106"
        y="84"
        textAnchor="middle"
        fill="oklch(0.42 0 0)"
        fontSize="7"
        fontFamily="'Geist Mono', monospace"
      >
        100
      </text>
    </svg>
  );
}

// ─── Compass ─────────────────────────────────────────────────────────────────

function CompassRose({ heading }: { heading: number }) {
  const r = 52;
  const cx = 60;
  const cy = 60;
  const cardinals = ["N", "E", "S", "W"];
  const intercardinals = ["NE", "SE", "SW", "NW"];

  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      aria-label={`Heading: ${heading.toFixed(1)}°`}
      role="img"
    >
      <title>Heading: {heading.toFixed(1)}°</title>
      {/* Outer ring */}
      <circle
        cx={cx}
        cy={cy}
        r={r + 4}
        fill="none"
        stroke="oklch(0.28 0 0)"
        strokeWidth="1"
      />
      {/* Background */}
      <circle cx={cx} cy={cy} r={r} fill="oklch(0.14 0 0)" />
      {/* Degree ticks */}
      {Array.from({ length: 72 }).map((_, i) => {
        const deg = i * 5;
        const rad = ((deg - 90) * Math.PI) / 180;
        const isMajor = deg % 90 === 0;
        const isMed = deg % 45 === 0;
        const inner = r - (isMajor ? 10 : isMed ? 7 : 4);
        const outer = r - 1;
        return (
          <line
            key={deg}
            x1={cx + inner * Math.cos(rad)}
            y1={cy + inner * Math.sin(rad)}
            x2={cx + outer * Math.cos(rad)}
            y2={cy + outer * Math.sin(rad)}
            stroke={
              isMajor
                ? "oklch(0.55 0 0)"
                : isMed
                  ? "oklch(0.42 0 0)"
                  : "oklch(0.30 0 0)"
            }
            strokeWidth={isMajor ? "1.5" : "0.8"}
          />
        );
      })}
      {/* Cardinal labels */}
      {cardinals.map((label, i) => {
        const deg = i * 90;
        const rad = ((deg - 90) * Math.PI) / 180;
        const labelR = r - 16;
        const isNorth = label === "N";
        return (
          <text
            key={label}
            x={cx + labelR * Math.cos(rad)}
            y={cy + labelR * Math.sin(rad)}
            textAnchor="middle"
            dominantBaseline="central"
            fill={isNorth ? "oklch(0.68 0.19 52)" : "oklch(0.60 0 0)"}
            fontSize={isNorth ? "11" : "9"}
            fontFamily="'Geist Mono', monospace"
            fontWeight={isNorth ? "700" : "400"}
          >
            {label}
          </text>
        );
      })}
      {/* Intercardinal labels */}
      {intercardinals.map((label, i) => {
        const deg = 45 + i * 90;
        const rad = ((deg - 90) * Math.PI) / 180;
        const labelR = r - 16;
        return (
          <text
            key={label}
            x={cx + labelR * Math.cos(rad)}
            y={cy + labelR * Math.sin(rad)}
            textAnchor="middle"
            dominantBaseline="central"
            fill="oklch(0.36 0 0)"
            fontSize="7"
            fontFamily="'Geist Mono', monospace"
          >
            {label}
          </text>
        );
      })}
      {/* Rotating heading needle group */}
      <g
        transform={`rotate(${heading} ${cx} ${cy})`}
        style={{
          transition: "transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94)",
        }}
      >
        {/* North pointer (red) */}
        <polygon
          points={`${cx},${cy - r + 14} ${cx - 5},${cy + 2} ${cx},${cy - 6} ${cx + 5},${cy + 2}`}
          fill="oklch(0.60 0.22 25)"
          opacity="0.95"
        />
        {/* South pointer (dim) */}
        <polygon
          points={`${cx},${cy + r - 14} ${cx - 5},${cy - 2} ${cx},${cy + 6} ${cx + 5},${cy - 2}`}
          fill="oklch(0.35 0 0)"
          opacity="0.8"
        />
      </g>
      {/* Vessel heading line (cyan) */}
      <g
        transform={`rotate(${heading} ${cx} ${cy})`}
        style={{
          transition: "transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94)",
        }}
      >
        <line
          x1={cx}
          y1={cy - r + 6}
          x2={cx}
          y2={cy - 10}
          stroke="oklch(0.45 0.18 240)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.9"
        />
      </g>
      {/* Center dot */}
      <circle cx={cx} cy={cy} r="4" fill="oklch(0.55 0 0)" />
      <circle cx={cx} cy={cy} r="2" fill="oklch(0.80 0 0)" />
    </svg>
  );
}

// ─── Instrument Card ──────────────────────────────────────────────────────────

function InstrumentCard({
  label,
  value,
  unit,
  history,
  sparkColor,
  children,
  large,
  accentLabel,
}: {
  label: string;
  value: string;
  unit?: string;
  history?: number[];
  sparkColor?: string;
  children?: React.ReactNode;
  large?: boolean;
  accentLabel?: boolean;
}) {
  return (
    <div
      className="relative flex flex-col bg-card border border-border/40 rounded shadow-instrument overflow-hidden"
      data-ocid={`instrument-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      {/* Amber accent bar */}
      <div className="h-px w-full bg-accent/40" />
      <div className="px-3 pt-2 pb-2.5">
        {/* Label */}
        <div
          className={[
            "font-mono tracking-widest uppercase mb-1",
            accentLabel
              ? "text-accent text-xs font-semibold"
              : "text-muted-foreground/70 text-xs",
          ].join(" ")}
        >
          {label}
        </div>
        {/* Custom content (gauge / compass) */}
        {children ? (
          <div className="flex justify-center items-center pt-1">
            {children}
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2">
            {/* Numeric readout */}
            <div className="flex items-baseline gap-1 min-w-0">
              <span
                className={[
                  "font-mono tabular-nums leading-none text-foreground",
                  large ? "text-3xl" : "text-2xl",
                ].join(" ")}
              >
                {value}
              </span>
              {unit && (
                <span className="font-mono text-xs text-muted-foreground/60">
                  {unit}
                </span>
              )}
            </div>
            {/* Sparkline */}
            {history && history.length >= 2 && (
              <div className="flex-shrink-0">
                <Sparkline
                  data={history}
                  color={sparkColor ?? "oklch(0.45 0.18 240)"}
                  height={28}
                  width={72}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── NMEA Status Badge ────────────────────────────────────────────────────────

function NmeaStatusBadge({ lastTs }: { lastTs: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const staleSec = (now - lastTs) / 1000;
  const isStale = staleSec > 5;
  const timeStr = new Date(lastTs).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 border-b border-border/40 bg-background/40"
      data-ocid="nmea-status"
    >
      <span
        className={[
          "inline-block w-2 h-2 rounded-full flex-shrink-0",
          isStale ? "bg-destructive" : "bg-emerald-400",
        ].join(" ")}
        style={{
          boxShadow: isStale
            ? "0 0 6px oklch(0.55 0.22 25 / 0.8)"
            : "0 0 6px oklch(0.72 0.19 145 / 0.8)",
        }}
      />
      <span className="font-mono text-xs text-muted-foreground tracking-widest">
        {isStale ? "STALE" : "LIVE"}
      </span>
      <span className="font-mono text-xs text-muted-foreground/50 ml-auto">
        {timeStr}
        <span className="text-accent/70">.{String(lastTs).slice(-3)}</span>
      </span>
    </div>
  );
}

// ─── Sync + Log helpers ───────────────────────────────────────────────────────

const SYNC_COLORS: Record<SyncStatus, string> = {
  synced: "text-emerald-400",
  pending: "text-amber-400",
  syncing: "text-primary",
  offline: "text-destructive",
};

function formatTs(ts: number): string {
  const time = new Date(ts).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${time}.${String(ts).slice(-3)}`;
}

function LogRow({
  entry,
  onDelete,
}: {
  entry: NavLogEntry;
  onDelete: (id: string) => void;
}) {
  return (
    <div
      className="group flex items-start gap-2 py-2 px-1 border-b border-border/20 hover:bg-muted/30 transition-smooth"
      data-ocid={`log-row-${entry.id}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <Badge
            variant="outline"
            className={[
              "font-mono text-xs px-1.5 py-0 border-0",
              entry.type === "catch"
                ? "bg-accent/20 text-accent"
                : "bg-primary/20 text-primary",
            ].join(" ")}
          >
            {entry.type.toUpperCase()}
          </Badge>
          <span className="font-mono text-xs text-muted-foreground/70 truncate">
            {formatTs(entry.timestamp)}
          </span>
        </div>
        <p className="font-mono text-xs text-foreground/90 truncate">
          {entry.label}
        </p>
        <div className="flex gap-3 mt-0.5">
          <span className="font-mono text-xs text-muted-foreground/60">
            {entry.heading.toFixed(1)}° HDG
          </span>
          {entry.depth !== undefined && (
            <span className="font-mono text-xs text-muted-foreground/60">
              {entry.depth.toFixed(1)}ft
            </span>
          )}
          <span
            className={[
              "font-mono text-xs ml-auto",
              entry.synced ? "text-emerald-400/70" : "text-amber-400/70",
            ].join(" ")}
          >
            {entry.synced ? "●" : "○"}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDelete(entry.id)}
        className="opacity-0 group-hover:opacity-100 transition-smooth text-muted-foreground/40 hover:text-destructive text-xs px-1 py-0.5 mt-1"
        aria-label={`Delete log entry ${entry.id}`}
        data-ocid={`log-delete-${entry.id}`}
      >
        ✕
      </button>
    </div>
  );
}

function exportCSV(entries: NavLogEntry[]) {
  const header = "timestamp,type,label,heading,lat,lon,depth,synced";
  const rows = entries.map((e) =>
    [
      e.timestamp,
      e.type,
      `"${e.label}"`,
      e.heading,
      e.lat ?? "",
      e.lon ?? "",
      e.depth ?? "",
      e.synced,
    ].join(","),
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lunar-cajun-log-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportJSON(entries: NavLogEntry[]) {
  const blob = new Blob([JSON.stringify(entries, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lunar-cajun-log-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── History Buffer Hook ──────────────────────────────────────────────────────

const HISTORY_LEN = 60;

function useHistory(value: number): number[] {
  const buf = useRef<number[]>([value]);
  useEffect(() => {
    buf.current = [...buf.current.slice(-(HISTORY_LEN - 1)), value];
  }, [value]);
  return buf.current;
}

// ─── Telemetry Panel ──────────────────────────────────────────────────────────

function TelemetryPanel({ telemetry }: { telemetry: TelemetryData }) {
  const tempHistory = useHistory(telemetry.waterTemp);
  const salinityHistory = useHistory(telemetry.salinity);
  const speedHistory = useHistory(telemetry.speed);
  const depthHistory = useHistory(telemetry.depth);

  // Convert engine load to °C equivalent for display label
  const tempC = ((telemetry.waterTemp - 32) * 5) / 9;

  return (
    <div className="space-y-3 px-3 pb-3 pt-1">
      {/* NMEA status */}
      <NmeaStatusBadge lastTs={telemetry.timestamp} />

      {/* Heading compass + depth — top row */}
      <div className="grid grid-cols-2 gap-2">
        <InstrumentCard label="HEADING" value="" accentLabel>
          <div className="flex flex-col items-center gap-1">
            <CompassRose heading={telemetry.heading} />
            <span className="font-mono text-lg text-foreground tabular-nums leading-none">
              {telemetry.heading.toFixed(1)}
              <span className="text-xs text-muted-foreground/60 ml-0.5">°</span>
            </span>
          </div>
        </InstrumentCard>

        <div className="flex flex-col gap-2">
          <InstrumentCard
            label="DEPTH"
            value={telemetry.depth.toFixed(1)}
            unit="ft"
            history={depthHistory}
            sparkColor="oklch(0.65 0.18 180)"
            accentLabel
          />
          <InstrumentCard
            label="SPEED"
            value={telemetry.speed.toFixed(1)}
            unit="kts"
            history={speedHistory}
            sparkColor="oklch(0.45 0.18 240)"
            accentLabel
          />
        </div>
      </div>

      {/* Engine load arc gauge */}
      <InstrumentCard label="ENGINE LOAD" value="" accentLabel>
        <div className="flex flex-col items-center gap-0.5">
          <ArcGauge value={telemetry.engineLoad} />
          <div className="flex gap-4 text-xs font-mono">
            <span className="text-emerald-400/80">●&lt;60</span>
            <span className="text-amber-400/80">●60–80</span>
            <span className="text-destructive/80">●&gt;80</span>
          </div>
        </div>
      </InstrumentCard>

      {/* Water Temp */}
      <InstrumentCard
        label="WATER TEMP"
        value={tempC.toFixed(1)}
        unit="°C"
        history={tempHistory}
        sparkColor="oklch(0.68 0.19 52)"
        accentLabel
        large
      />

      {/* Salinity */}
      <InstrumentCard
        label="SALINITY"
        value={telemetry.salinity.toFixed(2)}
        unit="PSU"
        history={salinityHistory}
        sparkColor="oklch(0.55 0.21 240)"
        accentLabel
        large
      />

      {/* Hotkey reference */}
      <div className="border border-border/30 rounded bg-background/30 px-3 py-2">
        <div className="font-mono text-xs text-muted-foreground/60 tracking-widest mb-2">
          QUICK LOG KEYS
        </div>
        <div className="space-y-1.5">
          {(
            [
              ["SPACE / F1", "Redfish"],
              ["F2", "Speckled Trout"],
              ["F3", "Flounder"],
              ["F4", "Sheepshead"],
            ] as const
          ).map(([key, species]) => (
            <div key={key} className="flex justify-between items-center">
              <kbd className="font-mono text-xs bg-muted/60 border border-border/60 text-accent rounded px-1.5 py-0.5 tracking-widest">
                {key}
              </kbd>
              <span className="font-mono text-xs text-muted-foreground">
                {species}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function TelemetrySidebar() {
  const telemetry = usePlotterStore((s) => s.currentTelemetry);
  const navLog = usePlotterStore((s) => s.navLog);
  const syncStatus = usePlotterStore((s) => s.syncStatus);
  const pendingCount = usePlotterStore((s) => s.pendingCount);
  const deleteNavLogEntry = usePlotterStore((s) => s.deleteNavLogEntry);
  const clearNavLog = usePlotterStore((s) => s.clearNavLog);
  const [logFilter, setLogFilter] = useState<"all" | "catch" | "position">(
    "all",
  );

  const filteredLog =
    logFilter === "all" ? navLog : navLog.filter((e) => e.type === logFilter);
  const catchCount = navLog.filter((e) => e.type === "catch").length;

  return (
    <aside
      className="w-80 h-full flex flex-col bg-card border-l border-border/50 overflow-hidden"
      data-ocid="telemetry-sidebar"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-background/60">
        <div>
          <div className="font-mono text-xs text-muted-foreground/60 tracking-widest">
            LUNAR-CAJUN
          </div>
          <div className="font-mono text-sm text-accent font-semibold tracking-widest">
            TELEMETRY
          </div>
        </div>
        <div className="text-right">
          <div
            className={[
              "font-mono text-xs tracking-widest uppercase",
              SYNC_COLORS[syncStatus],
            ].join(" ")}
          >
            {syncStatus}
          </div>
          {pendingCount > 0 && (
            <div className="font-mono text-xs text-muted-foreground/70">
              {pendingCount} pending
            </div>
          )}
        </div>
      </div>

      <Tabs
        defaultValue="telemetry"
        className="flex-1 flex flex-col overflow-hidden"
      >
        <TabsList className="mx-3 mt-2 mb-1 h-8 bg-background/40 rounded grid grid-cols-2 border border-border/30">
          <TabsTrigger
            value="telemetry"
            className="font-mono text-xs tracking-widest"
            data-ocid="tab-telemetry"
          >
            SENSORS
          </TabsTrigger>
          <TabsTrigger
            value="log"
            className="font-mono text-xs tracking-widest"
            data-ocid="tab-log"
          >
            LOG{" "}
            {catchCount > 0 && (
              <Badge
                variant="outline"
                className="ml-1 px-1 py-0 text-xs font-mono border-accent/50 text-accent"
              >
                {catchCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Telemetry tab */}
        <TabsContent
          value="telemetry"
          className="flex-1 overflow-auto mt-0 data-[state=inactive]:hidden"
          style={{ scrollbarWidth: "thin" }}
        >
          <TelemetryPanel telemetry={telemetry} />
        </TabsContent>

        {/* Log tab */}
        <TabsContent
          value="log"
          className="flex-1 flex flex-col overflow-hidden mt-0"
        >
          {/* Filter bar */}
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border/30">
            {(["all", "catch", "position"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLogFilter(f)}
                data-ocid={`log-filter-${f}`}
                className={[
                  "font-mono text-xs px-2 py-1 rounded tracking-widest border transition-smooth",
                  logFilter === f
                    ? "border-primary/60 text-primary bg-primary/10"
                    : "border-border/40 text-muted-foreground hover:border-border",
                ].join(" ")}
              >
                {f.toUpperCase()}
              </button>
            ))}
            <div className="flex-1" />
            <span className="font-mono text-xs text-muted-foreground/60">
              {filteredLog.length}
            </span>
          </div>

          {/* Entries */}
          <ScrollArea className="flex-1 px-2" data-ocid="log-scroll">
            {filteredLog.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center py-12 text-center"
                data-ocid="log-empty"
              >
                <div className="text-3xl mb-3 opacity-30">⚓</div>
                <div className="font-mono text-xs text-muted-foreground tracking-widest">
                  NO LOG ENTRIES
                </div>
                <div className="font-mono text-xs text-muted-foreground/50 mt-1">
                  Press SPACE or F1–F4 to log a catch
                </div>
              </div>
            ) : (
              filteredLog.map((entry) => (
                <LogRow
                  key={entry.id}
                  entry={entry}
                  onDelete={deleteNavLogEntry}
                />
              ))
            )}
          </ScrollArea>

          {/* Export bar */}
          {navLog.length > 0 && (
            <div className="flex gap-1.5 px-3 py-2 border-t border-border/30">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportCSV(navLog)}
                className="flex-1 font-mono text-xs tracking-widest h-7 border-border/50"
                data-ocid="export-csv-btn"
              >
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportJSON(navLog)}
                className="flex-1 font-mono text-xs tracking-widest h-7 border-border/50"
                data-ocid="export-json-btn"
              >
                JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearNavLog}
                className="font-mono text-xs tracking-widest h-7 border-destructive/40 text-destructive hover:bg-destructive/10"
                data-ocid="clear-log-btn"
              >
                CLR
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Branding footer */}
      <div className="px-4 py-2 border-t border-border/30 bg-background/30">
        <p className="font-mono text-xs text-muted-foreground/50 text-center tracking-wide">
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary/60 hover:text-primary transition-smooth"
          >
            caffeine.ai
          </a>
        </p>
      </div>
    </aside>
  );
}
