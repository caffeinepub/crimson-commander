import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePlotterStore } from "@/store/plotterStore";
import type { NavLogEntry, SyncStatus } from "@/types/plotter";
import {
  Anchor,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Fish,
  Inbox,
  MapPin,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type TabKey = "all" | "catch" | "position";
type SortKey = "timestamp" | "type" | "heading" | "lat" | "depth";
type SortDir = "asc" | "desc";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTimestampMs(ms: number): string {
  const d = new Date(ms);
  return `${d.toLocaleTimeString("en-US", { hour12: false })}.${String(ms % 1000).padStart(3, "0")}`;
}

function formatCoord(val: number | undefined, type: "lat" | "lon"): string {
  if (val == null) return "—";
  const dir = type === "lat" ? (val >= 0 ? "N" : "S") : val >= 0 ? "E" : "W";
  return `${Math.abs(val).toFixed(4)}°${dir}`;
}

function formatHeading(h: number): string {
  return `${h.toFixed(1)}°`;
}

function formatDepth(d: number | undefined): string {
  if (d == null) return "—";
  return `${d.toFixed(1)} ft`;
}

function entryTypeIcon(type: NavLogEntry["type"]) {
  switch (type) {
    case "catch":
      return <Fish size={13} className="text-accent" />;
    case "position":
      return <MapPin size={13} className="text-primary" />;
    case "waypoint":
      return <Anchor size={13} className="text-chart-3" />;
    default:
      return <FileText size={13} className="text-muted-foreground" />;
  }
}

function entryTypeBadge(type: NavLogEntry["type"]) {
  const variants: Record<NavLogEntry["type"], string> = {
    catch: "bg-accent/20 text-accent border-accent/30",
    position: "bg-primary/20 text-primary border-primary/30",
    waypoint: "bg-chart-3/20 text-chart-3 border-chart-3/30",
    note: "bg-muted text-muted-foreground border-border",
  };
  return variants[type] ?? variants.note;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCsv(entries: NavLogEntry[]) {
  const header =
    "id,timestamp_ms,datetime,type,label,heading_deg,lat,lon,depth_ft,synced\n";
  const rows = entries
    .map((e) =>
      [
        e.id,
        e.timestamp,
        new Date(e.timestamp).toISOString(),
        e.type,
        `"${e.label.replace(/"/g, '""')}"`,
        e.heading.toFixed(3),
        e.lat?.toFixed(6) ?? "",
        e.lon?.toFixed(6) ?? "",
        e.depth?.toFixed(2) ?? "",
        e.synced ? "true" : "false",
      ].join(","),
    )
    .join("\n");
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  downloadFile(header + rows, `lunar-cajun-log-${ts}.csv`, "text/csv");
}

function exportJson(entries: NavLogEntry[]) {
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  downloadFile(
    JSON.stringify(entries, null, 2),
    `lunar-cajun-log-${ts}.json`,
    "application/json",
  );
}

// ─── Sync Status Bar ─────────────────────────────────────────────────────────

function SyncStatusBar({
  status,
  pending,
  lastSyncTime,
}: {
  status: SyncStatus;
  pending: number;
  lastSyncTime: number | null;
}) {
  const isOffline = status === "offline";
  const isSyncing = status === "syncing";

  return (
    <div
      className="flex items-center gap-3 px-3 py-1.5 border-t border-border bg-card/60 text-xs font-mono"
      data-ocid="sync-status-bar"
    >
      {/* Connectivity badge */}
      {isOffline ? (
        <div
          className="flex items-center gap-1.5 text-destructive"
          data-ocid="offline-badge"
        >
          <WifiOff size={12} />
          <span>OFFLINE</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-chart-3">
          <Wifi size={12} />
          <span>ONLINE</span>
        </div>
      )}

      <span className="text-border">|</span>

      {/* Pending count */}
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {isSyncing ? (
          <RefreshCw size={12} className="animate-spin text-primary" />
        ) : pending > 0 ? (
          <CloudOff size={12} className="text-accent" />
        ) : (
          <CheckCircle2 size={12} className="text-chart-4" />
        )}
        <span>
          {isSyncing
            ? "Syncing…"
            : pending > 0
              ? `${pending} pending`
              : "All synced"}
        </span>
      </div>

      <span className="text-border">|</span>

      {/* Last sync */}
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Cloud size={12} />
        <span>
          {lastSyncTime
            ? `Last: ${new Date(lastSyncTime).toLocaleTimeString("en-US", { hour12: false })}`
            : "Never synced"}
        </span>
      </div>
    </div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: TabKey }) {
  const messages: Record<TabKey, { icon: React.ReactNode; text: string }> = {
    all: {
      icon: <Anchor size={32} className="text-muted-foreground/40" />,
      text: "No log entries yet. Start fishing or log a position fix.",
    },
    catch: {
      icon: <Fish size={32} className="text-muted-foreground/40" />,
      text: "No catch events logged. Press Spacebar or F1–F4 to log a catch.",
    },
    position: {
      icon: <MapPin size={32} className="text-muted-foreground/40" />,
      text: "No position fixes recorded yet.",
    },
  };
  const { icon, text } = messages[tab];
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-10 text-center"
      data-ocid="empty-state"
    >
      {icon}
      <p className="text-xs text-muted-foreground max-w-[220px] leading-relaxed">
        {text}
      </p>
    </div>
  );
}

// ─── Sort Header Cell ─────────────────────────────────────────────────────────

function SortTh({
  label,
  col,
  sortKey,
  sortDir,
  onSort,
  className = "",
}: {
  label: string;
  col: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (col: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === col;
  return (
    <th
      className={`px-2 py-1.5 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground cursor-pointer select-none whitespace-nowrap hover:text-foreground transition-colors ${className}`}
      onClick={() => onSort(col)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSort(col)}
      data-ocid={`sort-col-${col}`}
    >
      <span className="flex items-center gap-1">
        {label}
        {active ? (
          sortDir === "desc" ? (
            <ChevronDown size={10} />
          ) : (
            <ChevronUp size={10} />
          )
        ) : (
          <ChevronUp size={10} className="opacity-20" />
        )}
      </span>
    </th>
  );
}

// ─── Log Row ──────────────────────────────────────────────────────────────────

function LogRow({
  entry,
  isSelected,
  onSelect,
  onDelete,
}: {
  entry: NavLogEntry;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr
      className={`group border-b border-border/40 cursor-pointer transition-colors text-xs
        ${isSelected ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-muted/40"}`}
      onClick={() => onSelect(entry.id)}
      onKeyDown={(e) =>
        (e.key === "Enter" || e.key === " ") && onSelect(entry.id)
      }
      data-ocid={`log-row-${entry.id}`}
    >
      {/* Time */}
      <td className="px-2 py-1.5 font-mono text-muted-foreground whitespace-nowrap">
        {formatTimestampMs(entry.timestamp)}
      </td>

      {/* Type */}
      <td className="px-2 py-1.5">
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono uppercase tracking-wide ${entryTypeBadge(entry.type)}`}
        >
          {entryTypeIcon(entry.type)}
          {entry.type}
        </span>
      </td>

      {/* Heading */}
      <td className="px-2 py-1.5 font-mono text-right tabular-nums">
        {formatHeading(entry.heading)}
      </td>

      {/* Lat */}
      <td className="px-2 py-1.5 font-mono tabular-nums text-muted-foreground">
        {formatCoord(entry.lat, "lat")}
      </td>

      {/* Lon */}
      <td className="px-2 py-1.5 font-mono tabular-nums text-muted-foreground">
        {formatCoord(entry.lon, "lon")}
      </td>

      {/* Depth */}
      <td className="px-2 py-1.5 font-mono text-right tabular-nums text-muted-foreground">
        {formatDepth(entry.depth)}
      </td>

      {/* Description / label */}
      <td className="px-2 py-1.5 max-w-[160px]">
        <span className="truncate block text-foreground/80">{entry.label}</span>
      </td>

      {/* Sync */}
      <td className="px-2 py-1.5 text-center">
        {entry.synced ? (
          <CheckCircle2 size={12} className="text-chart-4 mx-auto" />
        ) : (
          <CloudOff size={12} className="text-accent/60 mx-auto" />
        )}
      </td>

      {/* Delete */}
      <td className="px-2 py-1.5 text-center">
        <button
          type="button"
          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive p-0.5 rounded"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(entry.id);
          }}
          aria-label="Delete entry"
          data-ocid={`delete-row-${entry.id}`}
        >
          <Trash2 size={12} />
        </button>
      </td>
    </tr>
  );
}

// ─── Log Table ────────────────────────────────────────────────────────────────

function LogTable({
  entries,
  selectedId,
  onSelect,
  onDelete,
  tab,
}: {
  entries: NavLogEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  tab: TabKey;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const handleSort = useCallback(
    (col: SortKey) => {
      if (col === sortKey) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(col);
        setSortDir("desc");
      }
    },
    [sortKey],
  );

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) => {
      let av: number | string = 0;
      let bv: number | string = 0;
      switch (sortKey) {
        case "timestamp":
          av = a.timestamp;
          bv = b.timestamp;
          break;
        case "type":
          av = a.type;
          bv = b.type;
          break;
        case "heading":
          av = a.heading;
          bv = b.heading;
          break;
        case "lat":
          av = a.lat ?? -999;
          bv = b.lat ?? -999;
          break;
        case "depth":
          av = a.depth ?? -1;
          bv = b.depth ?? -1;
          break;
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [entries, sortKey, sortDir]);

  if (sorted.length === 0) return <EmptyState tab={tab} />;

  return (
    <ScrollArea className="h-full">
      <table className="w-full min-w-[640px] border-collapse">
        <thead className="sticky top-0 bg-card/95 backdrop-blur-sm z-10 border-b border-border">
          <tr>
            <SortTh
              label="Time (ms)"
              col="timestamp"
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
            />
            <SortTh
              label="Type"
              col="type"
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
            />
            <SortTh
              label="HDG"
              col="heading"
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
              className="text-right"
            />
            <SortTh
              label="Lat"
              col="lat"
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
            />
            <th className="px-2 py-1.5 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground whitespace-nowrap">
              Lon
            </th>
            <SortTh
              label="Depth"
              col="depth"
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
              className="text-right"
            />
            <th className="px-2 py-1.5 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Description
            </th>
            <th className="px-2 py-1.5 text-center text-[10px] font-mono uppercase tracking-wider text-muted-foreground w-8">
              Sync
            </th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((entry) => (
            <LogRow
              key={entry.id}
              entry={entry}
              isSelected={selectedId === entry.id}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </ScrollArea>
  );
}

// ─── NavLogPanel ──────────────────────────────────────────────────────────────

export function NavLogPanel() {
  const navLog = usePlotterStore((s) => s.navLog);
  const syncStatus = usePlotterStore((s) => s.syncStatus);
  const pendingCount = usePlotterStore((s) => s.pendingCount);
  const selectedLogId = usePlotterStore((s) => s.selectedLogId);
  const deleteNavLogEntry = usePlotterStore((s) => s.deleteNavLogEntry);
  const clearNavLog = usePlotterStore((s) => s.clearNavLog);
  const setSelectedLogId = usePlotterStore((s) => s.setSelectedLogId);

  const [exportOpen, setExportOpen] = useState(false);
  const [lastSyncTime] = useState<number | null>(() =>
    syncStatus === "synced" ? Date.now() : null,
  );

  // Filtered subsets
  const catchEntries = useMemo(
    () => navLog.filter((e) => e.type === "catch"),
    [navLog],
  );
  const positionEntries = useMemo(
    () => navLog.filter((e) => e.type === "position"),
    [navLog],
  );

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedLogId(selectedLogId === id ? null : id);
    },
    [selectedLogId, setSelectedLogId],
  );

  const handleExportCsv = useCallback(() => {
    exportCsv(navLog);
    setExportOpen(false);
  }, [navLog]);

  const handleExportJson = useCallback(() => {
    exportJson(navLog);
    setExportOpen(false);
  }, [navLog]);

  return (
    <div
      className="flex flex-col h-full bg-card border-t border-border"
      data-ocid="nav-log-panel"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-card shadow-subtle shrink-0">
        <div className="flex items-center gap-2">
          <Anchor size={14} className="text-primary" />
          <span className="text-xs font-mono font-semibold text-foreground tracking-wide uppercase">
            Navigation Log
          </span>
          <Badge
            variant="outline"
            className="text-[10px] font-mono px-1.5 py-0 h-4 border-border text-muted-foreground"
          >
            {navLog.length}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Export dropdown */}
          <div className="relative">
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs font-mono gap-1 text-muted-foreground hover:text-foreground"
              onClick={() => setExportOpen((v) => !v)}
              data-ocid="export-btn"
            >
              <Download size={12} />
              Export
            </Button>
            {exportOpen && (
              <div className="absolute right-0 top-7 z-50 bg-popover border border-border rounded shadow-instrument min-w-[110px]">
                <button
                  type="button"
                  className="w-full text-left px-3 py-2 text-xs font-mono hover:bg-muted transition-colors"
                  onClick={handleExportCsv}
                  data-ocid="export-csv"
                >
                  Download CSV
                </button>
                <button
                  type="button"
                  className="w-full text-left px-3 py-2 text-xs font-mono hover:bg-muted transition-colors border-t border-border"
                  onClick={handleExportJson}
                  data-ocid="export-json"
                >
                  Download JSON
                </button>
              </div>
            )}
          </div>

          {/* Clear all */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-xs font-mono gap-1 text-muted-foreground hover:text-destructive"
                disabled={navLog.length === 0}
                data-ocid="clear-all-btn"
              >
                <Trash2 size={12} />
                Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border max-w-sm">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-mono text-sm">
                  Clear Navigation Log?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground">
                  This will permanently delete all {navLog.length} log{" "}
                  {navLog.length === 1 ? "entry" : "entries"}. This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  className="h-7 text-xs font-mono"
                  data-ocid="clear-cancel"
                >
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  className="h-7 text-xs font-mono bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={clearNavLog}
                  data-ocid="clear-confirm"
                >
                  Clear All
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        defaultValue="all"
        className="flex flex-col flex-1 min-h-0"
        data-ocid="log-tabs"
      >
        <TabsList className="shrink-0 h-8 w-full rounded-none bg-card/70 border-b border-border justify-start gap-0 px-2 pt-0">
          <TabsTrigger
            value="all"
            className="h-7 text-[11px] font-mono px-3 rounded-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
            data-ocid="tab-all"
          >
            All Entries
            <Badge
              variant="outline"
              className="ml-1.5 text-[9px] font-mono px-1 py-0 h-3.5 border-border"
            >
              {navLog.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="catch"
            className="h-7 text-[11px] font-mono px-3 rounded-sm data-[state=active]:bg-accent/20 data-[state=active]:text-accent"
            data-ocid="tab-catch"
          >
            Catch Events
            <Badge
              variant="outline"
              className="ml-1.5 text-[9px] font-mono px-1 py-0 h-3.5 border-border"
            >
              {catchEntries.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="position"
            className="h-7 text-[11px] font-mono px-3 rounded-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
            data-ocid="tab-position"
          >
            Position Fixes
            <Badge
              variant="outline"
              className="ml-1.5 text-[9px] font-mono px-1 py-0 h-3.5 border-border"
            >
              {positionEntries.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="all"
          className="flex-1 min-h-0 mt-0 overflow-hidden"
        >
          <LogTable
            entries={navLog}
            selectedId={selectedLogId}
            onSelect={handleSelect}
            onDelete={deleteNavLogEntry}
            tab="all"
          />
        </TabsContent>

        <TabsContent
          value="catch"
          className="flex-1 min-h-0 mt-0 overflow-hidden"
        >
          <LogTable
            entries={catchEntries}
            selectedId={selectedLogId}
            onSelect={handleSelect}
            onDelete={deleteNavLogEntry}
            tab="catch"
          />
        </TabsContent>

        <TabsContent
          value="position"
          className="flex-1 min-h-0 mt-0 overflow-hidden"
        >
          <LogTable
            entries={positionEntries}
            selectedId={selectedLogId}
            onSelect={handleSelect}
            onDelete={deleteNavLogEntry}
            tab="position"
          />
        </TabsContent>
      </Tabs>

      {/* Sync Status Bar */}
      <SyncStatusBar
        status={syncStatus}
        pending={pendingCount}
        lastSyncTime={lastSyncTime}
      />
    </div>
  );
}
