import Common "common";

module {
  public type EntryKind = {
    #catch_ : {
      species : Text;
      description : ?Text;
    };
    #position;
  };

  /// Unified log entry covering both catch events and navigation position fixes
  public type LogEntry = {
    id : Common.EntryId;
    timestamp : Common.Timestamp;
    lat : Common.Lat;
    lon : Common.Lon;
    heading : Common.Heading;
    depth : Common.Depth;
    kind : EntryKind;
  };

  /// Input payload for recording a catch event
  public type CatchInput = {
    timestamp : Common.Timestamp;
    heading : Common.Heading;
    lat : Common.Lat;
    lon : Common.Lon;
    depth : Common.Depth;
    species : Text;
    description : ?Text;
  };

  /// Input payload for recording a navigation position fix
  public type PositionInput = {
    timestamp : Common.Timestamp;
    lat : Common.Lat;
    lon : Common.Lon;
    heading : Common.Heading;
    depth : Common.Depth;
  };
};
