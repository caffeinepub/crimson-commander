import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Heading = number;
export type EntryKind = {
    __kind__: "catch";
    catch: {
        description?: string;
        species: string;
    };
} | {
    __kind__: "position";
    position: null;
};
export type Timestamp = bigint;
export interface LogEntry {
    id: EntryId;
    lat: Lat;
    lon: Lon;
    kind: EntryKind;
    heading: Heading;
    timestamp: Timestamp;
    depth: Depth;
}
export type EntryId = bigint;
export interface CatchInput {
    lat: Lat;
    lon: Lon;
    description?: string;
    heading: Heading;
    timestamp: Timestamp;
    depth: Depth;
    species: string;
}
export interface TelemetrySnapshot {
    salinity: number;
    heading: Heading;
    speed: number;
    timestamp: Timestamp;
    waterTemp: number;
    depth: Depth;
    engineLoad: number;
}
export type Lon = number;
export interface SyncStatus {
    pendingCount: bigint;
    lastSyncTime?: Timestamp;
}
export interface TelemetryInput {
    salinity: number;
    heading: Heading;
    speed: number;
    timestamp: Timestamp;
    waterTemp: number;
    depth: Depth;
    engineLoad: number;
}
export interface PositionInput {
    lat: Lat;
    lon: Lon;
    heading: Heading;
    timestamp: Timestamp;
    depth: Depth;
}
export type Lat = number;
export type Depth = number;
export interface backendInterface {
    clearLog(): Promise<void>;
    deleteLogEntry(id: EntryId): Promise<boolean>;
    exportLog(): Promise<Array<LogEntry>>;
    getPendingCount(): Promise<bigint>;
    getSyncStatus(): Promise<SyncStatus>;
    getTelemetry(): Promise<TelemetrySnapshot | null>;
    logCatch(input: CatchInput): Promise<EntryId>;
    logPosition(input: PositionInput): Promise<EntryId>;
    markEntrySynced(entryId: EntryId): Promise<void>;
    queryLog(fromTime: Timestamp, toTime: Timestamp): Promise<Array<LogEntry>>;
    updateTelemetry(input: TelemetryInput): Promise<void>;
}
