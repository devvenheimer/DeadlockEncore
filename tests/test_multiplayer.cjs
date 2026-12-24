// All browser navigation stays in memory. This test never contacts the relay.
const assert = require('node:assert/strict');
const {hud, top, first, panel, addPlayer, advance, toggle, click, center, levels, logs} = require('./test_native.cjs');
const find = id => hud.FindChildTraverse('Encore' + id);
const activate = id => { find(id).events.onactivate(); advance(80); };
const last = bridge => bridge.sent.at(-1).hash.slice(1).split(':');
const report = (bridge, message) => bridge.events.HTMLTitle(bridge, 'ENR:1:' + message);
const name = (row, value) => {
  const label = panel('Label', row, 'Name');
  label.classes.add('PlayerName');
  label.text = value;
};

name(first, 'Local Tester');
const dummy = addPlayer(top, 1, 6);
dummy.classes.add('Bot');
advance(500);
assert(!find('Pair'));
toggle();
assert.match(find('RelayStatusText').text, /Standby/);

const peer = addPlayer(top, 2, 63);
peer.classes.add('Friendly');
advance(500);
const bridge = find('Pair');
assert(bridge && bridge.sent.length === 1);
const [room, hero, , dance, recipients, tag] = last(bridge);
assert.match(room, /^[0-9a-f]{32}$/);
assert.match(tag, /^[0-9a-f]{8}$/);
assert.deepEqual([hero, dance, recipients], ['64', '-1', '@']);
assert(!decodeURIComponent(bridge.sent[0].href).includes('Local Tester'));
report(bridge, 'OK:1:1:45');
assert.match(find('RelayStatusText').text, /Connected \(1\).*45 ms/);
report(bridge, 'PR:63:u,6:u,64:o:' + tag);
assert.equal(peer.FindChildTraverse('EncoreModBadge').Children()[0].text, 'E');
assert.equal(first.FindChildTraverse('EncoreModBadge').Children()[0].text, 'EO');
assert(!dummy.FindChildTraverse('EncoreModBadge'));

activate('ExtraToggle');
activate('MuteToggle');
assert.equal(find('MuteList').Children().length, 1);
assert.equal(find('MuteRow0Badge').text, 'E');
const sent = bridge.sent.length;
const audio = () => logs.flatMap(line => {
  const m = /Roster hero 63 signal (audio_\w+|amute|aunmute) /.exec(line);
  return m ? [m[1]] : [];
});
report(bridge, 'EV:63:1:5:0:15');
report(bridge, 'EV:63:2:5:0:3');
report(bridge, 'EV:63:3:5:0:15');
assert.deepEqual(audio(), ['aunmute', 'audio_5', 'amute', 'aunmute'], 'music switches only change gain');
activate('Toggle_seeDanceTeam');
assert.equal(find('Toggle_hearMusicTeam').enabled, false);
assert.equal(audio().at(-1), 'amute');
activate('Toggle_seeDanceTeam');
assert.equal(audio().at(-1), 'aunmute');
activate('MuteRow0Music');
assert.equal(find('MuteRow0MusicText').text, 'Music OFF');
assert.equal(find('MuteRow0DanceText').text, 'Dance ON');
activate('MuteRow0Dance');
assert.equal(find('MuteRow0DanceText').text, 'Dance OFF');
assert.equal(find('MuteRow0Music').enabled, false);
activate('MuteRow0Dance');
assert.equal(find('MuteRow0MusicText').text, 'Music OFF');
activate('MuteRow0Music');
report(bridge, 'EV:63:4:5:0:12');
assert.equal(audio().at(-1), 'amute', 'legacy music-only events stay silent');
report(bridge, 'EV:63:5:-1:0:0');
const slider = find('RemoteVolume');
slider.value = 32;
slider.events.onvaluechanged();
assert.equal(find('RemotePercent').text, '30%');
assert.equal(levels.at(-1), 'Encore.RemoteVol.30');
assert.equal(bridge.sent.length, sent, 'local mutes and volume must stay local');

// A finite dance includes its duration. Turning off all sharing sends a stop.
click(center(4));
advance(1600);
assert.deepEqual(last(bridge).slice(3), ['4', '@63..b', tag, '8167']);
toggle();
activate('ExtraToggle');
activate('Toggle_shareDanceEnemy');
assert.equal(find('Toggle_shareMusicEnemy').enabled, false);
assert.equal(find('Toggle_shareMusicTeam').enabled, true);
assert.equal(last(bridge)[4], '@63..b');
activate('Toggle_shareMusicTeam');
assert.equal(last(bridge)[4], '@63..d');
activate('Toggle_shareDanceTeam');
assert.deepEqual(last(bridge).slice(3), ['-1', '@', tag, '0']);
activate('Toggle_shareMusicTeam'); // An event on a locked button must have no effect.

// A new room must respect the sharing settings while a local dance is active.
hud.classes.delete('connectedToHideout');
advance(500);
const match = find('Pair');
assert(!bridge.valid && match !== bridge);
assert.notEqual(last(match)[0], room);
assert.deepEqual(last(match).slice(3), ['-1', '@', tag, '0']);
report(match, 'OK:1:1:20');
report(bridge, 'OK:99:2:999');
assert.match(find('RelayStatusText').text, /Connected \(1\).*20 ms/);
activate('Toggle_shareDanceTeam');
assert.equal(last(match)[3], '-1', 'wait for a fresh Encore roster');
report(match, 'PR:63:u');
assert.deepEqual(last(match).slice(3,6), ['4', '@63..d', tag]);
assert(+last(match)[6] > 0 && +last(match)[6] < 8167);
advance(8500);
assert.equal(last(match)[3], '-1');

// Reuse a name control between scans, but always read its current text.
const localName = first.FindChildTraverse('Name');
const hasClass = localName.BHasClass;
let reads = 0;
localName.BHasClass = function (cls) {
  if (cls === 'PlayerName') ++reads;
  return hasClass.call(this, cls);
};
advance(1000);
assert.equal(reads, 4, 'one label check per idle roster scan');
localName.text = 'Different Player';
advance(500);
const renamed = find('Pair');
assert.notEqual(last(renamed)[5], tag);
localName.DeleteAsync(0);
name(first, 'Local Tester');
advance(500);
assert.equal(last(find('Pair'))[5], tag, 'replaced name control is rediscovered');
assert(!logs.some(line => /input:|Relay unavailable|Relay unreachable/.test(line)));
console.log('Relay rooms, badges, local mutes, sharing, stale events and single-play timing passed.');
