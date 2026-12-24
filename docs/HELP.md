# Deadlock Encore help

### How do I open the wheel?

Press **M**. To change it, click **Menu key** above Music and press a spare key. Esc cancels. WASD is reserved for movement. Some keys ask for confirmation.

First setup assigns M. Encore can't check every custom binding, so even a key that needs no confirmation can replace an existing shortcut.

### Random Dance, Replay Last and Stop shortcuts

All three start unbound. Open **Additional Settings** and click **Random key**, **Replay key** or **Stop key**. Press a spare key, then click the same button again if asked to confirm. **Esc** cancels. **Backspace** clears the selected shortcut.

Random Dance skips the current dance. Replay Last needs a dance to have played in this session. These shortcuts work with the wheel closed. They write actual game bindings and can replace another action. Clear the shortcut in Encore before restoring that action in Deadlock. Random and Stop use the frame time display, Random also uses the network quality graph, and Replay uses detailed network statistics.

### Recover a shortcut

**If the wheel still opens**, use **Menu key** to move Encore to a spare key first. Then restore the original action in Deadlock's keybind settings. Changing the wheel key unbinds the previous one, so the order matters. Encore doesn't keep a backup of overwritten shortcuts.

**If the key won't open the wheel**, you can trigger it once without assigning another key.

1. With Encore installed, enter the Hideout and close the shop, chat, scoreboard and pause menu.
2. Open the developer console (F7 if enabled), run the command below and close the console.

   ```text
   cl_hud_telemetry_net_quality_graph_show 2
   ```

3. In the wheel, click **Menu key** and choose a different, unused key. Try it once to confirm it works.
4. Restore the displaced action in Deadlock's keybind settings. For a custom console bind, reapply your original command.

### Why does Encore change the network quality graph?

During gameplay, Deadlock can intercept key presses before the wheel sees them. Encore binds your shortcut to briefly show the network quality graph. The wheel sees the graph appear, opens or closes, then turns the graph off.

This changes a **HUD display setting**. It leaves the graph off, even if you previously had it on. Another mod using the same graph can conflict. The setting is `cl_hud_telemetry_net_quality_graph_show`.

### Where are my settings?

Encore saves settings on your PC. On Windows, check these two locations.

| What | Where |
| --- | --- |
| Actual wheel shortcut | `<Steam>\userdata\<account ID>\1422450\local\cfg\user_keys_0_slot0.vcfg` for the first slot. A synced copy can also appear in `1422450\remote\user_keys.vcfg`. |
| Menu key label, emote shortcuts, music volume and Move & dance | Steam's browser storage under `%LOCALAPPDATA%\Steam\htmlcache\Default\Local Storage\leveldb` |

If you forget the shortcut, open the keybind file in a text editor and search for `cl_hud_telemetry_net_quality_graph_show 2`. The key on that line opens the wheel. Use the game to change it.

Multiplayer sharing controls, the Stop key label and Others' Music volume are held by the current HUD. Check them again after reloading. Game bindings can outlast the HUD. Individual mutes reset when you enter a different room.

The browser entry is called `deadlock.encore` under `https://devvenheimer.github.io`.

Encore needs an internet connection to load its [settings page](settings.html) from GitHub Pages. The [page code](settings.js) reads and writes preferences locally without sending them to GitHub.

### Why won't the wheel open?

Check that addon loading is enabled and only one copy of the VPK is installed. Close chat, the shop and the scoreboard. On first setup, make sure GitHub Pages is reachable.

### Who can see my dance?

Other players with multiplayer Encore in the same room can see it when both players' settings allow it. Open **Additional Settings** to choose who sees and hears you, or **Mute Players** to change what you see and hear from one person. [Connection status and sharing controls](MULTIPLAYER.md)

### My music plays but my hero stands still

Try **Force stop**, then pick a looping dance while standing still. If two people picked the same hero in the Hideout, try different heroes. Encore skips local playback when it cannot identify a unique target.

If the problem continues, report the hero, game mode, approximate frame rate, **Move & dance** setting and whether a friend saw the animation.

### How do I stop a dance?

With **Move & dance** off, moving stops your dance. **Force stop** retries the stop for your hero. If another animation is stuck, click **Force stop all** twice. This clears other players' playback on your screen without stopping their own dances.

### How do I remove it?

1. Clear any optional Random, Replay and Stop shortcuts with **Backspace** in **Additional Settings**. Note the wheel key. If you forgot it, [look it up in the keybind file](#where-are-my-settings).
2. Close Deadlock. Uninstall Encore through the same mod manager you used to install it. For a manual install, remove only Encore's VPK from `Deadlock/game/citadel/addons/` (normally `pak89_dir.vpk`).
3. Relaunch Deadlock. Restore the original action for the wheel key and any other shortcut Encore replaced. If the wheel key was previously unused and is still bound to Encore, run `unbind M` in the console, replacing `M` with your actual wheel key. Skip this if you've already reassigned it.
4. If you used the optional shortcuts, restore your preferred frame time and detailed network displays. Restore your previous network quality graph setting in Deadlock or use the corresponding command below.

| Display | Console command |
| --- | --- |
| Never | `cl_hud_telemetry_net_quality_graph_show 0` |
| Only in poor conditions | `cl_hud_telemetry_net_quality_graph_show 1` |
| Always | `cl_hud_telemetry_net_quality_graph_show 2` |

#### Remove saved preferences too

The saved preferences are inactive once you remove Encore. If you have access to developer tools for Steam's embedded browser, open the [settings page](https://devvenheimer.github.io/DeadlockEncore/settings.html) there. In **Local Storage**, select `https://devvenheimer.github.io` and delete only `deadlock.encore`. Your regular web browser has separate storage.

Steam's [Delete Web Browser Data](https://steamcommunity.com/discussions/forum/2/3801650943419196523/?l=english) option under **Settings → In Game** can also reset these preferences. It clears data for other sites and can sign you out of them. **Don't delete the shared `leveldb` folder or the game's keybind files.**

If you clear Encore's preferences and reinstall, first setup will bind M again.

[Report a problem](https://github.com/devvenheimer/DeadlockEncore/issues/new) with your game version, hero and what happened.
