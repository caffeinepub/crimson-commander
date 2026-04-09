import TelemetryTypes "../types/telemetry";

module {
  /// Update the in-memory telemetry snapshot; returns the new snapshot
  public func update(
    _snapshot : ?TelemetryTypes.TelemetrySnapshot,
    input : TelemetryTypes.TelemetryInput
  ) : TelemetryTypes.TelemetrySnapshot {
    {
      waterTemp = input.waterTemp;
      salinity = input.salinity;
      engineLoad = input.engineLoad;
      speed = input.speed;
      heading = input.heading;
      depth = input.depth;
      timestamp = input.timestamp;
    };
  };

  /// Return the current telemetry snapshot (null before first update)
  public func getCurrent(
    snapshot : ?TelemetryTypes.TelemetrySnapshot
  ) : ?TelemetryTypes.TelemetrySnapshot {
    snapshot;
  };
};
