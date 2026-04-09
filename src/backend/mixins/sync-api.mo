import Time "mo:core/Time";
import List "mo:core/List";
import Common "../types/common";
import SyncTypes "../types/sync";
import SyncLib "../lib/sync";

mixin (
  syncQueue : List.List<SyncTypes.SyncItem>,
  lastSyncTime : { var value : ?Common.Timestamp }
) {
  public func markEntrySynced(entryId : Common.EntryId) : async () {
    SyncLib.markSynced(syncQueue, entryId);
    lastSyncTime.value := ?Time.now();
  };

  public query func getPendingCount() : async Nat {
    SyncLib.pendingCount(syncQueue);
  };

  public query func getSyncStatus() : async SyncTypes.SyncStatus {
    SyncLib.getStatus(syncQueue, lastSyncTime.value);
  };
};
