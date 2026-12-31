# Playing together

Use the same multiplayer build as your friend. Join a shared Hideout or match, press **M** and check the status above **Additional Settings**. No room code is needed.

| Wheel status | Meaning |
| --- | --- |
| Standby | Encore is waiting for a usable roster with at least two human players. Practice bots do not count. |
| Connecting | The HUD is joining a room based on the roster. |
| Connected | The relay is reachable. A number in parentheses counts other connected Encore players in the room. The time in ms is the relay round trip. |
| Reconnecting | The connection was interrupted. The HUD retries automatically. |

Look for a green **E** on the top bar for Encore users. If you both have Encore but cannot see each other, check that you have the same roster, different heroes and matching versions. A room can change when a player joins or leaves.

## Choose who sees and hears you

Open **Additional Settings**. Each row has separate **Teammates** and **Enemies** buttons. All four rows start enabled for both groups.

| Setting | What changes |
| --- | --- |
| Who sees my dances | Shares your dances with the selected groups. |
| Who hears my music | Adds music to the dances you share with these groups. |
| Whose dances I see | Filters animations on your screen. |
| Whose music I hear | Filters playback on your PC. |

Turning off dances for a group also silences its music and greys out the matching music button. Turning dances back on restores your previous music choice. This also applies to individual players in **Mute Players**.

To keep a dance visible and silence the track, turn off **Music** alone. Switch it back on during the same dance to hear the track at its current position. For a quiet match, turn **Others' Music** down to zero. Your own music stays at its current volume.

The list shows other Encore users in the room. Individual mutes stay on your PC and reset on room changes. Check the sharing controls again after a HUD reload.

## What leaves my PC?

The HUD loads a browser bridge at `https://relay.243521.xyz/bridge` when it detects a suitable roster. The bridge connects to the community relay over a secure WebSocket.

- **Room and player identifiers.** The HUD builds a room identifier locally from the sorted human roster. It uses names when available and includes hero IDs for matches or as a fallback. It sends a hash of the room key, your hero ID and a short hash of your display name when available.
- **Playback.** Your HUD chooses which Encore players to send each dance to. It sends the relay their hero IDs and name hashes when available, along with a dance-only or dance-with-music choice for each recipient. Updates include an emote ID or stop signal, a sequence number and the remaining time for single-play emotes. Each PC uses its own installed animations and audio.
- **Local controls.** Your mute list and volume levels stay local. The relay connection exposes ordinary network metadata, including your IP address, to the network services handling it. The [settings helper](HELP.md#where-are-my-settings) loads separately from GitHub Pages.
- **Launch version check.** Once per game launch, the HUD requests `https://relay.243521.xyz/version?v=2.2.1` to check if a newer release is available, then immediately closes that panel. It does not re-check during matches or Hideout transitions.

Your team settings stay on your PC. The relay forwards the dance ID only to the selected players. If you stop sharing with someone mid-dance, they receive a stop signal. Someone who receives a silent dance still knows its ID and could play the matching music locally with a modified client.

With **Who sees my dances** off for both groups, your HUD sends no active dance ID. You still join the room and can appear on the top bar. To avoid connecting to the relay, use the [single-player build](https://github.com/devvenheimer/DeadlockEncore/tree/singleplayer) or remove the multiplayer VPK.

[Back to the wheel](../README.md) · [Troubleshooting](HELP.md) · [Development and tests](BUILDING.md)
