import type {
  CatchEvent,
  HotkeyAction,
  NavLogEntry,
  OverlayType,
  SyncStatus,
  TelemetryData,
  VesselPosition,
} from "@/types/plotter";
import { create } from "zustand";

interface PlotterState {
  // Telemetry
  currentTelemetry: TelemetryData;
  vesselPosition: VesselPosition;

  // Log
  navLog: NavLogEntry[];

  // Sync
  syncStatus: SyncStatus;
  pendingCount: number;

  // Overlays
  activeOverlays: Set<OverlayType>;

  // UI state
  catchModalOpen: boolean;
  catchModalHotkey: HotkeyAction | null;
  hotkeyPulse: boolean;
  selectedLogId: string | null;

  // Actions
  setTelemetry: (data: Partial<TelemetryData>) => void;
  setVesselPosition: (pos: Partial<VesselPosition>) => void;
  addCatchEvent: (event: CatchEvent) => void;
  addNavLogEntry: (entry: Omit<NavLogEntry, "id">) => void;
  deleteNavLogEntry: (id: string) => void;
  clearNavLog: () => void;
  markEntrySynced: (id: string) => void;
  setSyncStatus: (status: SyncStatus) => void;
  toggleOverlay: (overlay: OverlayType) => void;
  openCatchModal: (hotkey: HotkeyAction) => void;
  closeCatchModal: () => void;
  triggerHotkeyPulse: () => void;
  setSelectedLogId: (id: string | null) => void;
}

const initialTelemetry: TelemetryData = {
  waterTemp: 74.2,
  salinity: 28.4,
  engineLoad: 42,
  speed: 8.3,
  heading: 187,
  depth: 12.5,
  timestamp: Date.now(),
};

export const usePlotterStore = create<PlotterState>((set) => ({
  currentTelemetry: initialTelemetry,
  vesselPosition: { lat: 29.4567, lon: -90.1234, heading: 187, speed: 8.3 },
  navLog: [],
  syncStatus: "synced",
  pendingCount: 0,
  activeOverlays: new Set<OverlayType>(["depth-contours"]),
  catchModalOpen: false,
  catchModalHotkey: null,
  hotkeyPulse: false,
  selectedLogId: null,

  setTelemetry: (data) =>
    set((s) => ({
      currentTelemetry: {
        ...s.currentTelemetry,
        ...data,
        timestamp: Date.now(),
      },
    })),

  setVesselPosition: (pos) =>
    set((s) => ({ vesselPosition: { ...s.vesselPosition, ...pos } })),

  addCatchEvent: (event) => {
    const entry: NavLogEntry = {
      id: crypto.randomUUID(),
      timestamp: event.timestamp,
      type: "catch",
      label: `Catch – ${event.species.replace(/-/g, " ")} [${event.hotkey.toUpperCase()}]`,
      heading: event.heading,
      lat: event.lat,
      lon: event.lon,
      depth: event.depth,
      synced: false,
      rawData: event,
    };
    set((s) => ({
      navLog: [entry, ...s.navLog],
      pendingCount: s.pendingCount + 1,
    }));
  },

  addNavLogEntry: (entry) =>
    set((s) => ({
      navLog: [{ ...entry, id: crypto.randomUUID() }, ...s.navLog],
    })),

  deleteNavLogEntry: (id) =>
    set((s) => ({ navLog: s.navLog.filter((e) => e.id !== id) })),

  clearNavLog: () => set({ navLog: [], pendingCount: 0 }),

  markEntrySynced: (id) =>
    set((s) => ({
      navLog: s.navLog.map((e) => (e.id === id ? { ...e, synced: true } : e)),
      pendingCount: Math.max(0, s.pendingCount - 1),
    })),

  setSyncStatus: (status) => set({ syncStatus: status }),

  toggleOverlay: (overlay) =>
    set((s) => {
      const next = new Set(s.activeOverlays);
      if (next.has(overlay)) next.delete(overlay);
      else next.add(overlay);
      return { activeOverlays: next };
    }),

  openCatchModal: (hotkey) =>
    set({ catchModalOpen: true, catchModalHotkey: hotkey }),

  closeCatchModal: () => set({ catchModalOpen: false, catchModalHotkey: null }),

  triggerHotkeyPulse: () => {
    set({ hotkeyPulse: true });
    setTimeout(() => set({ hotkeyPulse: false }), 450);
  },

  setSelectedLogId: (id) => set({ selectedLogId: id }),
}));
