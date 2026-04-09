import Time "mo:core/Time";
import List "mo:core/List";
import Common "../types/common";
import LogTypes "../types/log";
import SyncTypes "../types/sync";
import LogLib "../lib/log";
import SyncLib "../lib/sync";

mixin (
  log : List.List<LogTypes.LogEntry>,
  logState : { var nextId : Common.EntryId },
  syncQueue : List.List<SyncTypes.SyncItem>
) {
  public func logCatch(input : LogTypes.CatchInput) : async Common.EntryId {
    let (entry, newId) = LogLib.addCatch(log, logState.nextId, input);
    logState.nextId := newId;
    SyncLib.enqueue(syncQueue, entry.id, Time.now());
    entry.id;
  };

  public func logPosition(input : LogTypes.PositionInput) : async Common.EntryId {
    let (entry, newId) = LogLib.addPosition(log, logState.nextId, input);
    logState.nextId := newId;
    SyncLib.enqueue(syncQueue, entry.id, Time.now());
    entry.id;
  };

  public query func queryLog(fromTime : Common.Timestamp, toTime : Common.Timestamp) : async [LogTypes.LogEntry] {
    LogLib.queryByTimeRange(log, fromTime, toTime);
  };

  public func deleteLogEntry(id : Common.EntryId) : async Bool {
    LogLib.deleteById(log, id);
  };

  public func clearLog() : async () {
    LogLib.clearAll(log);
  };

  public query func exportLog() : async [LogTypes.LogEntry] {
    LogLib.exportAll(log);
  };
};
