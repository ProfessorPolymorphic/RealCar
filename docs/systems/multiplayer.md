# Multiplayer and offline play

[Architecture](../architecture.md) · [Competition rules](competition-rules.md)

## Local first

Once the application and assets are locally available, allow the garage, test course, local competition and single-player modes to run without accounts or network access. Package the physics module, models, fonts and audio with the build or provide a versioned local cache. Test loading with the network disabled.

One world can host many occupants. Map device to local player, player to station, station to permitted controls. A second player can drive another car or operate a turret on the first. Only the assigned player should command a station. Decide whether to pause or offer an AI replacement on disconnect.

| Players | Candidate layout |
| --- | --- |
| 1 | Full viewport |
| 2 | Horizontal or vertical split |
| 3 | One large and two small, or quadrants with a rules-approved fourth view |
| 4 | Equal quadrants |

The [local duel](controls-and-cameras.md#local-duel) uses a vertical divider. Each driver has an independent camera and instruments. Both views draw the same interpolated poses from one match. A disconnect pauses the round and leaves the other controller in its assigned slot. The automated offline check uses synthetic controllers. Test four local views with mixed crews in v0.6. Prevent a spare view from exposing forbidden tactical information.

## Connected sessions

For LAN and private online games, the server owns match time, build validation, AI, physical state, hits, damage and results. Clients send sequenced station commands and render permitted snapshots. Evaluate interpolation for remote vehicles and prediction with correction for local driving. One client may represent several local players.

Recompute cost, mass and part capabilities from the approved catalog. Validate ownership, input bounds and action timing. Reject incompatible versions with a useful message. Test duplicate commands, delay, interrupted connections, a failed rejoin and spectator visibility. Measure correction size, bandwidth and perceived steering lag before settling on transport.

Dedicated services, public matchmaking and asynchronous leagues can follow demonstrated demand. Keep the offline route independent.
