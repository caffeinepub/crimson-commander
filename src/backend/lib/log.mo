import List "mo:core/List";
import Int "mo:core/Int";
import Common "../types/common";
import LogTypes "../types/log";

module {
  /// Add a catch event to the log; returns the new entry and incremented nextId
  public func addCatch(
    log : List.List<LogTypes.LogEntry>,
    nextId : Nat,
    input : LogTypes.CatchInput
  ) : (LogTypes.LogEntry, Nat) {
    let entry : LogTypes.LogEntry = {
      id = nextId;
      timestamp = input.timestamp;
      lat = input.lat;
      lon = input.lon;
      heading = input.heading;
      depth = input.depth;
      kind = #catch_ { species = input.species; description = input.description };
    };
    log.add(entry);
    (entry, nextId + 1);
  };

  /// Add a navigation position fix to the log; returns the new entry and incremented nextId
  public func addPosition(
    log : List.List<LogTypes.LogEntry>,
    nextId : Nat,
    input : LogTypes.PositionInput
  ) : (LogTypes.LogEntry, Nat) {
    let entry : LogTypes.LogEntry = {
      id = nextId;
      timestamp = input.timestamp;
      lat = input.lat;
      lon = input.lon;
      heading = input.heading;
      depth = input.depth;
      kind = #position;
    };
    log.add(entry);
    (entry, nextId + 1);
  };

  /// Query entries within a time range, returned sorted by timestamp descending
  public func queryByTimeRange(
    log : List.List<LogTypes.LogEntry>,
    fromTime : Common.Timestamp,
    toTime : Common.Timestamp
  ) : [LogTypes.LogEntry] {
    let filtered = log.filter(func(e : LogTypes.LogEntry) : Bool {
      e.timestamp >= fromTime and e.timestamp <= toTime
    });
    let arr = filtered.toArray();
    arr.sort(func(a : LogTypes.LogEntry, b : LogTypes.LogEntry) : { #less; #equal; #greater } {
      Int.compare(b.timestamp, a.timestamp)
    });
  };

  /// Delete a single entry by ID; returns true if found and removed
  public func deleteById(
    log : List.List<LogTypes.LogEntry>,
    id : Common.EntryId
  ) : Bool {
    let sizeBefore = log.size();
    let remaining = log.filter(func(e : LogTypes.LogEntry) : Bool { e.id != id });
    log.clear();
    log.append(remaining);
    log.size() < sizeBefore;
  };

  /// Clear all log entries
  public func clearAll(log : List.List<LogTypes.LogEntry>) : () {
    log.clear();
  };

  /// Export all entries as an immutable array
  public func exportAll(log : List.List<LogTypes.LogEntry>) : [LogTypes.LogEntry] {
    log.toArray();
  };
};
