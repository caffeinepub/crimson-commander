import TelemetryTypes "../types/telemetry";
import TelemetryLib "../lib/telemetry";

mixin (
  telemetry : { var snapshot : ?TelemetryTypes.TelemetrySnapshot }
) {
  public func updateTelemetry(input : TelemetryTypes.TelemetryInput) : async () {
    telemetry.snapshot := ?TelemetryLib.update(telemetry.snapshot, input);
  };

  public query func getTelemetry() : async ?TelemetryTypes.TelemetrySnapshot {
    TelemetryLib.getCurrent(telemetry.snapshot);
  };
};
