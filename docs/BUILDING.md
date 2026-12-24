# Development

See [Installation](../README.md#installation) for multiplayer build availability. To contribute a dance, see [Contributing](../CONTRIBUTING.md).

| Path | Purpose |
| --- | --- |
| [src/encore.js](../src/encore.js) | The HUD script shipped in the VPK. Its dance list sets the wheel order. |
| [src/visibility.hlsl](../src/visibility.hlsl) | DX11 vertex shader logic for showing a remote dancer and hiding the standing model. The builder supplies the register slots and pass definitions. |
| [emotes/](../emotes/) | Editable dances, music, icons and timing. |
| [tools/](../tools/) | A sample dance generator and submission validator. |
| [tests/](../tests/) | Automated tests for the wheel and submissions. |
| [docs/settings.html](settings.html) and [settings.js](settings.js) | The browser helper served by GitHub Pages from this folder. Keep these URLs stable for installed wheels. |

## Run the checks

Use Python 3.11 or newer and Node.js 22 or newer from the repository root.

```sh
python -m pip install -r tools/requirements.txt
python tools/validate.py
python tests/test_dances.py
node tests/test_native.cjs
node tests/test_multiplayer.cjs
```

The multiplayer simulation runs the shipped HUD with a mock relay. It checks room changes, stale messages, badges, per-player mutes, volume, sharing preferences and single-play timing. It needs no server or account.

The validator checks each dance, recording and icon. The HUD tests simulate the game, including first setup, changing keys, saving settings and stopping playback on death.

## Review a dance before merging

Build the proposed dance and play it in a solo and a shared Hideout. Select it from the wheel, watch at least two loops, and listen for drift. Check the hands, feet and weapon pose. Switch to another dance, try moving, then use Force stop. Confirm that other players keep their normal animations.

Record the hero, mode and result on the pull request. Wait for a successful in-game test before merging. Repeat the test if the dance or its timing changes.

## Release builds

The maintainer's local builder fits dances to Deadlock's hero rigs and packages them with the HUD, music and icons. It depends on version-specific game extracts and tools outside this repository. A clean clone supports editing and testing. It cannot produce the complete VPK by itself.

Before release, test in a solo Hideout, a shared Hideout and a bot match with two human players. Verify the default shortcut, saved settings, a looping dance, a single-play dance and Force stop. Have the other player check Ivy's wings. Switch heroes and rooms, then check badges, team controls, individual mutes and reconnection with sharing disabled.

The relay service runs separately. This branch contains its [client and protocol overview](MULTIPLAYER.md) and offline tests.
