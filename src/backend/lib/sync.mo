import List "mo:core/List";
import Common "../types/common";
import SyncTypes "../types/sync";

module {
  /// Enqueue a log entry ID for cloud sync
  public func enqueue(
    queue : List.List<SyncTypes.SyncItem>,
    entryId : Common.EntryId,
    now : Common.Timestamp
  ) : () {
    queue.add({ entryId; enqueuedAt = now; synced = false });
  };

  /// Mark a specific entry as synced; records the sync time
  public func markSynced(
    queue : List.List<SyncTypes.SyncItem>,
    entryId : Common.EntryId
  ) : () {
    queue.mapInPlace(func(item : SyncTypes.SyncItem) : SyncTypes.SyncItem {
      if (item.entryId == entryId) { { item with synced = true } } else { item }
    });
  };

  /// Count items that have not yet been confirmed as synced
  public func pendingCount(queue : List.List<SyncTypes.SyncItem>) : Nat {
    queue.filter(func(item : SyncTypes.SyncItem) : Bool { not item.synced }).size();
  };

  /// Return overall sync status
  public func getStatus(
    queue : List.List<SyncTypes.SyncItem>,
    lastSyncTime : ?Common.Timestamp
  ) : SyncTypes.SyncStatus {
    {
      pendingCount = pendingCount(queue);
      lastSyncTime;
    };
  };
};
