import Common "common";

module {
  /// Latest telemetry snapshot from sensors (real or mock NMEA)
  public type TelemetrySnapshot = {
    waterTemp : Float;
    salinity : Float;
    engineLoad : Float;
    speed : Float;
    heading : Common.Heading;
    depth : Common.Depth;
    timestamp : Common.Timestamp;
  };

  /// Input payload for updating telemetry state
  public type TelemetryInput = {
    waterTemp : Float;
    salinity : Float;
    engineLoad : Float;
    speed : Float;
    heading : Common.Heading;
    depth : Common.Depth;
    timestamp : Common.Timestamp;
  };
};
