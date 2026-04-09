import { MapPane } from "@/components/MapPane";
import { NavLogPanel } from "@/components/NavLogPanel";
import { TelemetrySidebar } from "@/components/TelemetrySidebar";
import { usePlotterStore } from "@/store/plotterStore";
import type { HotkeyAction } from "@/types/plotter";

// ─── Hotkey Bar ───────────────────────────────────────────────────────────────

const HOTKEY_DEFS: { key: HotkeyAction; label: string; species: string }[] = [
  { key: "space", label: "SPACE", species: "Redfish" },
  { key: "f1", label: "F1", species: "Redfish" },
  { key: "f2", label: "F2", species: "Speckled Trout" },
  { key: "f3", label: "F3", species: "Flounder" },
  { key: "f4", label: "F4", species: "Sheepshead" },
];

function HotkeyBar() {
  return (
    <div
      className="shrink-0 flex items-center gap-0 border-t border-border/40 bg-background/60 px-3 py-1.5 overflow-x-auto"
      data-ocid="hotkey-bar"
      aria-label="Active hotkeys"
    >
      <span className="font-mono text-[10px] text-muted-foreground/50 tracking-widest mr-3 shrink-0">
        QUICK LOG:
      </span>
      {HOTKEY_DEFS.map(({ key, label, species }) => (
        <div
          key={key}
          className="flex items-center gap-1.5 mr-3 shrink-0"
          data-ocid={`hotkey-ref-${key}`}
        >
          <kbd className="font-mono text-[10px] bg-muted/70 border border-border/60 text-accent rounded px-1.5 py-0.5 tracking-widest leading-none">
            {label}
          </kbd>
          <span className="font-mono text-[10px] text-muted-foreground/70">
            {species}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── PlotterView ──────────────────────────────────────────────────────────────

export default function PlotterView() {
  const activeOverlays = usePlotterStore((s) => s.activeOverlays);
  const toggleOverlay = usePlotterStore((s) => s.toggleOverlay);

  return (
    <div
      className="flex flex-1 h-full overflow-hidden"
      data-ocid="plotter-view"
    >
      {/* Left pane: bathymetry map — ~65% width */}
      <div className="flex-[65] min-w-0 h-full" data-ocid="map-pane-wrapper">
        <MapPane
          activeOverlays={activeOverlays}
          onToggleOverlay={toggleOverlay}
        />
      </div>

      {/* Right pane: telemetry + nav log — ~35% width */}
      <div
        className="flex-[35] min-w-0 h-full flex flex-col border-l border-border/50 overflow-hidden"
        data-ocid="right-panel"
      >
        {/* Top: telemetry sidebar — scrollable */}
        <div className="flex-[55] min-h-0 overflow-hidden">
          <TelemetrySidebar />
        </div>

        {/* Bottom: navigation log panel */}
        <div className="flex-[45] min-h-0 overflow-hidden">
          <NavLogPanel />
        </div>

        {/* Hotkey status bar — pinned to bottom of right panel */}
        <HotkeyBar />
      </div>
    </div>
  );
}
