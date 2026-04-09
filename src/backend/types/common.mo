module {
  /// Millisecond-accurate timestamp (Int nanoseconds from Time.now())
  public type Timestamp = Int;

  /// Auto-incrementing entry identifier
  public type EntryId = Nat;

  /// Latitude in decimal degrees
  public type Lat = Float;

  /// Longitude in decimal degrees
  public type Lon = Float;

  /// Vessel heading in degrees (sub-degree resolution via Float)
  public type Heading = Float;

  /// Depth in meters
  public type Depth = Float;
};
