import List "mo:core/List";
import LogTypes "types/log";
import TelemetryTypes "types/telemetry";
import SyncTypes "types/sync";
import Common "types/common";
import LogApi "mixins/log-api";
import TelemetryApi "mixins/telemetry-api";
import SyncApi "mixins/sync-api";

actor {
  // --- Navigation log state ---
  let log = List.empty<LogTypes.LogEntry>();
  let logState = { var nextId : Common.EntryId = 0 };

  // --- Telemetry state ---
  let telemetryState = { var snapshot : ?TelemetryTypes.TelemetrySnapshot = null };

  // --- Cloud sync state ---
  let syncQueue = List.empty<SyncTypes.SyncItem>();
  let lastSyncTimeState = { var value : ?Common.Timestamp = null };

  // --- Mixin composition ---
  include LogApi(log, logState, syncQueue);
  include TelemetryApi(telemetryState);
  include SyncApi(syncQueue, lastSyncTimeState);
};
