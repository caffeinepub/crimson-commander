import Common "common";

module {
  /// Status of the cloud-sync queue
  public type SyncStatus = {
    pendingCount : Nat;
    lastSyncTime : ?Common.Timestamp;
  };

  /// A sync queue item wraps a log entry ID awaiting upload confirmation
  public type SyncItem = {
    entryId : Common.EntryId;
    enqueuedAt : Common.Timestamp;
    synced : Bool;
  };
};
