export type CatchSpecies =
  | "redfish"
  | "speckled-trout"
  | "flounder"
  | "sheepshead"
  | "black-drum"
  | "other";

export interface TelemetryData {
  waterTemp: number; // °F
  salinity: number; // PSU
  engineLoad: number; // % 0-100
  speed: number; // knots
  heading: number; // degrees 0-360
  depth: number; // feet
  timestamp: number; // ms epoch
}

export type OverlayType =
  | "moon-phase"
  | "drag-lines"
  | "depth-contours"
  | "grid";

export type SyncStatus = "synced" | "pending" | "syncing" | "offline";

export interface CatchEvent {
  id: string;
  timestamp: number; // ms epoch
  heading: number; // degrees
  lat?: number;
  lon?: number;
  depth?: number;
  waterTemp?: number;
  species: CatchSpecies;
  weight?: number; // lbs
  notes?: string;
  synced: boolean;
  hotkey: string; // "space" | "f1" | "f2" | "f3" | "f4"
}

export interface PositionLog {
  id: string;
  timestamp: number;
  lat: number;
  lon: number;
  heading: number;
  speed: number;
  depth: number;
  synced: boolean;
}

export interface NavLogEntry {
  id: string;
  timestamp: number;
  type: "catch" | "position" | "waypoint" | "note";
  label: string;
  heading: number;
  lat?: number;
  lon?: number;
  depth?: number;
  synced: boolean;
  rawData?: CatchEvent | PositionLog;
}

export interface VesselPosition {
  lat: number;
  lon: number;
  heading: number;
  speed: number;
}

export type HotkeyAction = "space" | "f1" | "f2" | "f3" | "f4";

export const HOTKEY_SPECIES: Record<HotkeyAction, CatchSpecies> = {
  space: "redfish",
  f1: "redfish",
  f2: "speckled-trout",
  f3: "flounder",
  f4: "sheepshead",
};

export const SPECIES_LABELS: Record<CatchSpecies, string> = {
  redfish: "Redfish",
  "speckled-trout": "Speckled Trout",
  flounder: "Flounder",
  sheepshead: "Sheepshead",
  "black-drum": "Black Drum",
  other: "Other",
};
