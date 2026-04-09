import { Layout } from "@/components/Layout";
import { useBackendSync } from "@/hooks/useBackendSync";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useNmeaMock } from "@/hooks/useNmeaMock";
import PlotterView from "@/pages/PlotterView";
import { usePlotterStore } from "@/store/plotterStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 5000 },
  },
});

// ─── App Header ───────────────────────────────────────────────────────────────

function AppHeader() {
  const telemetry = usePlotterStore((s) => s.currentTelemetry);
  const vesselPosition = usePlotterStore((s) => s.vesselPosition);
  const syncStatus = usePlotterStore((s) => s.syncStatus);

  const syncDot: Record<string, string> = {
    synced: "bg-emerald-400",
    pending: "bg-amber-400",
    syncing: "bg-primary animate-pulse",
    offline: "bg-destructive",
  };

  return (
    <header
      className="shrink-0 flex items-center justify-between px-4 py-2 bg-card border-b border-border/60 shadow-subtle z-10"
      data-ocid="app-header"
    >
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="flex flex-col leading-tight">
          <span className="font-display text-accent font-bold tracking-[0.2em] text-sm uppercase">
            LUNAR-CAJUN
          </span>
          <span className="font-mono text-[10px] text-muted-foreground/60 tracking-widest uppercase">
            Marine Plotter v1.0
          </span>
        </div>
        <div className="h-6 w-px bg-border/40 mx-1" aria-hidden="true" />
        {/* Sync indicator */}
        <div className="flex items-center gap-1.5" data-ocid="sync-indicator">
          <span
            className={[
              "inline-block w-2 h-2 rounded-full",
              syncDot[syncStatus] ?? "bg-muted",
            ].join(" ")}
          />
          <span className="font-mono text-[10px] text-muted-foreground/70 tracking-widest uppercase">
            {syncStatus}
          </span>
        </div>
      </div>

      {/* Vessel readout */}
      <div
        className="flex items-center gap-4"
        data-ocid="vessel-readout"
        aria-label="Vessel status"
      >
        {/* Heading */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-[10px] text-muted-foreground/50 tracking-widest uppercase">
            HDG
          </span>
          <span className="font-mono text-sm text-foreground tabular-nums leading-tight">
            {vesselPosition.heading.toFixed(1)}
            <span className="text-xs text-muted-foreground/60">°</span>
          </span>
        </div>

        <div className="h-6 w-px bg-border/40" aria-hidden="true" />

        {/* Speed */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-[10px] text-muted-foreground/50 tracking-widest uppercase">
            SPD
          </span>
          <span className="font-mono text-sm text-foreground tabular-nums leading-tight">
            {telemetry.speed.toFixed(1)}
            <span className="text-xs text-muted-foreground/60"> kts</span>
          </span>
        </div>

        <div className="h-6 w-px bg-border/40" aria-hidden="true" />

        {/* Depth */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-[10px] text-muted-foreground/50 tracking-widest uppercase">
            DEPTH
          </span>
          <span className="font-mono text-sm text-foreground tabular-nums leading-tight">
            {telemetry.depth.toFixed(1)}
            <span className="text-xs text-muted-foreground/60"> ft</span>
          </span>
        </div>

        <div className="h-6 w-px bg-border/40" aria-hidden="true" />

        {/* Vessel ID */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-[10px] text-muted-foreground/50 tracking-widest uppercase">
            VESSEL
          </span>
          <span className="font-mono text-sm text-accent tabular-nums leading-tight tracking-widest">
            LC-001
          </span>
        </div>
      </div>
    </header>
  );
}

// ─── PlotterApp ───────────────────────────────────────────────────────────────

function PlotterApp() {
  // Boot core systems
  useNmeaMock(true);
  useHotkeys(true);
  useBackendSync();

  return (
    <Layout>
      {/* App title header */}
      <AppHeader />
      {/* Main split-pane view */}
      <PlotterView />
    </Layout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PlotterApp />
    </QueryClientProvider>
  );
}
