import type { backendInterface } from "../backend";

const now = BigInt(Date.now()) * BigInt(1_000_000);

export const mockBackend: backendInterface = {
  clearLog: async () => undefined,

  deleteLogEntry: async (_id) => true,

  exportLog: async () => [
    {
      id: BigInt(1),
      timestamp: now - BigInt(3_600_000_000_000),
      lat: 29.9511,
      lon: -90.0715,
      heading: 142,
      depth: 18.4,
      kind: { __kind__: "catch", catch: { species: "Speckled Trout", description: "4.2 lbs, live shrimp" } },
    },
    {
      id: BigInt(2),
      timestamp: now - BigInt(2_400_000_000_000),
      lat: 29.9498,
      lon: -90.0732,
      heading: 165,
      depth: 21.2,
      kind: { __kind__: "position", position: null },
    },
    {
      id: BigInt(3),
      timestamp: now - BigInt(1_200_000_000_000),
      lat: 29.9475,
      lon: -90.0748,
      heading: 178,
      depth: 23.9,
      kind: { __kind__: "catch", catch: { species: "Redfish", description: "6.8 lbs, cut mullet" } },
    },
    {
      id: BigInt(4),
      timestamp: now - BigInt(600_000_000_000),
      lat: 29.9461,
      lon: -90.0763,
      heading: 189,
      depth: 26.1,
      kind: { __kind__: "catch", catch: { species: "Black Drum", description: "9.1 lbs" } },
    },
    {
      id: BigInt(5),
      timestamp: now,
      lat: 29.9450,
      lon: -90.0780,
      heading: 195,
      depth: 27.5,
      kind: { __kind__: "position", position: null },
    },
  ],

  getPendingCount: async () => BigInt(2),

  getSyncStatus: async () => ({
    pendingCount: BigInt(2),
    lastSyncTime: now - BigInt(300_000_000_000),
  }),

  getTelemetry: async () => ({
    waterTemp: 72.4,
    salinity: 18.6,
    engineLoad: 0.61,
    speed: 8.3,
    heading: 195,
    depth: 27.5,
    timestamp: now,
  }),

  logCatch: async (_input) => BigInt(6),

  logPosition: async (_input) => BigInt(7),

  markEntrySynced: async (_entryId) => undefined,

  queryLog: async (_fromTime, _toTime) => [],

  updateTelemetry: async (_input) => undefined,
};
