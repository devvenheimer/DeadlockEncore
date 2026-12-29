const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const code=fs.readFileSync(process.argv[2] || __dirname+'/../src/encore.js','utf8');
const lobby=code.includes('CitadelHeroScenePanelNew');
const limitedRigs=code.includes('const limitedRigs = {"6":');
const elements=[], keys={}, entitySounds=[];
let failSceneCreation=false;
const namedOnly=code.includes('const firstSlotTarget=null;');
if(namedOnly)assert(!code.includes('!player'));
let expectedTarget=lobby?'hero':namedOnly?'hero_drifter':'!player';
const calls=[];
let focus=null; let now=0; const queue=[],commands=[];let graphResets=0;
const settingsScript=fs.readFileSync(__dirname+'/../docs/settings.js','utf8');
let stored=null, dropPage=false, legacyPage=false;
function browser(p) {
 const location={},document={},window={addEventListener:(name,cb)=>window[name]=cb};
 const localStorage={
   getItem(k){assert.equal(k,'deadlock.encore');return stored},
   setItem(k,v){assert.equal(k,'deadlock.encore');stored=v}
 };
 p.SetURL=url=>{
   assert(url.startsWith('https://devvenheimer.github.io/DeadlockEncore/settings.html?shortcuts=5#'));
   if(dropPage)return;
   location.hash=new URL(url).hash;
   if(window.hashchange)window.hashchange();
   else vm.runInNewContext(settingsScript,{location,document,window,localStorage});
   let title=document.title;
   if(legacyPage) {
     const response=JSON.parse(title.slice(4));
     if(response.prefs) {
       delete response.prefs.random;
       delete response.prefs.replay;
       delete response.prefs.stop;
       delete response.prefs.remoteVolume;
       delete response.prefs.hideWeapons;
       stored=JSON.stringify(response.prefs);
       title='FL1:'+JSON.stringify(response);
     }
   }
   $.Schedule(.005,()=>p.events.HTMLTitle(p,title));
 };
}
function panel(type,parent,id,attrs={}) {
  if(type==='Slider')assert.equal(attrs.direction,'horizontal');
  assert(!type.startsWith('Popup'));
  if (process.env.NO_MUSIC_PANEL && id==='EncoreMusic') throw new Error('test music panel unavailable');
  const p={type,paneltype:type,parent,id,style:{},visible:true,valid:true,classes:new Set(),
    SetAcceptsFocus(v){this.focusable=v;if(!v && focus===this) focus=null},
    SetFocus(){assert(this.focusable && this.visible);focus=this},
    IsValid(){return this.valid}, GetParent(){return parent},
    Children(){return elements.filter(e=>e.valid && e.parent===this)},
    FindChildTraverse(n){if(type==='CitadelHudTopBarPlayer'||id==='EncoreModBadge')return this.Children().find(e=>e.id===n);return elements.find(e=>e.id===n&&e.valid)},
    DeleteAsync(){
      this.valid=false;
      for(const child of elements) if(child.parent===this && child.valid) child.DeleteAsync();
    }, AddClass(c){this.classes.add(c)}, BHasClass(c){return this.classes.has(c)},
    events:{},SetPanelEvent(n,fn){this.events[n]=fn},SetImage(uri){this.uri=uri}};
  if(type===(lobby?'CitadelHeroScenePanelNew':'CitadelScenePanel')) {
    if(failSceneCreation)throw new Error('test scene unavailable');
    assert.equal(id,'EncoreController');
    assert.equal(parent.id,'EncoreSceneHost');
    assert(!attrs.map);
    if(lobby){
      assert.equal(attrs.use_game_map,undefined);
      assert.equal(attrs.heroscenestyle,'Shop');
      p.heroid=Number(attrs.heroid);
    }else{
      assert.equal(attrs.use_game_map,'true');
      assert.equal(attrs.camera,'default_camera');
    }
    p.SetAG2ControlParameterSymbol=function(target,key,value){
      calls.push([target,expectedTarget]);assert.equal(target,expectedTarget);assert.equal(key,lobby?'hero_action':'emote');
      assert.match(value,/^footlights_(dance\d+|move\d+|wdance\d+|wmove\d+|stop|hold|lock|unlock|whide|whide_m|wshow)$/);
      assert(!this.hittest && !this.hittestchildren);
      if(!accepted) throw new Error('test unavailable');
      if(dropStop && value==='footlights_stop') return;
      const symbol=value.slice('footlights_'.length);
      assert.equal(this.parent.style.opacity,'0');
      if (symbol==='dance14' && process.env.ENCORE_SWITCH_CASE) {
        tidyTimes.push(now);
        const t=now-tidyTimes[0];
        if (t<windowStart || t>=windowStart+windowLength) return;
      }
      if (/^(dance|move)/.test(symbol) && now<rejectUntil) return false;
      if (now<ignoreUntil) return;
      if (symbol==='stop') observed='idle';
      if (/^(dance|move)/.test(symbol)) observed=symbol;
      writes.push(symbol);
    };
    p.PlayEntitySoundEvent=(target,name)=>entitySounds.push([target,name]);
  }
  if(type==='CitadelHTMLPanel'){
    if(id==='EncorePair'||id==='EncoreVersionCheck'){
      p.sent=[];
      p.SetURL=url=>p.sent.push(new URL(url));
    }else browser(p);
  }
  elements.push(p);
  if(type==='CitadelBinding') keys[attrs.action]=p;
  return p;
}
const hud=panel("Panel",null,"WindowRoot"), core=panel("Panel",hud,"HudCore"),host=panel("Panel",core,"DataFeed");
hud.classes.add("connectedToHideout");
hud.classes.add("view_is_in_eye");
const top=panel('CitadelHudTopBar',core,'TopBar');
function addPlayer(parent,slot,hero){
 const row=panel('CitadelHudTopBarPlayer',parent,'TopBarPlayer'+slot);
 row.badge=panel('CitadelHeroBadge',row,'HeroBadge');row.badge.heroid=hero;
 return row;
}
const first=addPlayer(top,0,64);
first.classes.add('LocalPlayer');
const team=panel("TeamChatStatus",core,"teamChatStatus");
const party=panel("CitadelParty",core,"CitadelParty");
const sounds=[], logs=[], traces=[], bindings={};
const shop=panel("CitadelHudHeroShop",core,"CitadelHudHeroShop");
shop.visible=false;
Object.freeze(shop.style);
Object.freeze(shop);
const writes=[];
const tidyTimes=[];
let windowStart=0, windowLength=Infinity;
function sequence(name) {return [...Array(39).fill(name),'hold'];}
const sequenceLength=sequence('dance0').length;
let observed='idle',ignoreUntil=0,rejectUntil=0;
const localImage=panel("CitadelHeroImage",panel("Panel",core,"PlayerLevel"),"HeroImage");
localImage.heroid=limitedRigs?31:64;
let accepted=true,autoLoad=true,dropStop=false;
const telemetry=panel("Panel",core,"net_quality_in_graph");telemetry.visible=false;
const $={RegisterEventHandler:(name,p,fn)=>{
 p.events[name]=fn;
 if(!lobby && name==='GameScenePanelSceneUnloaded') $.Schedule(.005,fn);
 if(autoLoad && name==='GameScenePanelSceneLoaded') $.Schedule(.03,fn);
},RegisterKeyBind:(context,key,callback)=>{
 if(context!==''){
    assert.equal(context.id,'EncoreListen');
    assert.equal(context,focus);
    (context.localKeys??={})[key]=callback;
 }else{assert.match(key,/^key_[a-z0-9]+$/);bindings[key]=callback;}
},Msg:m=>logs.push(m),DispatchEvent:(name,id)=>{if(name==='CitadelConCommand'){if(id==='cl_hud_telemetry_net_quality_graph_show 0'){graphResets++;telemetry.visible=false;}else commands.push(id)}else {assert.equal(name,'PlaySoundEffect');sounds.push(id)}},GetContextPanel:()=>host,CreatePanel:panel,Schedule:(interval,cb)=>{queue.push({at:now+interval*1000,cb});queue.sort((a,b)=>a.at-b.at)}};
const gains=[],released=[],levels=[],levelStops=[];
const context=vm.createContext({$,Date:{now:()=>now},
 PlayUISoundEvent(name){
   if (/^Encore\.(Local|Remote)Vol\./.test(name))return -levels.push(name);
   gains.push(name);return gains.length;
 },
 StopUISoundEvent(handle){if(handle<0)levelStops.push(-handle);else released.push(handle)}});
vm.runInContext(code,context);
assert(!hud.FindChildTraverse('EncoreNative'));



function advance(ms){
 const end=now+ms;
 while(queue.length && queue[0].at<=end){
  const event=queue.shift();now=Math.max(now,event.at);event.cb();
 }
 now=end;
}
advance(90);assert.deepEqual(writes,[]);
assert.deepEqual(commands.splice(0),['bind M "cl_hud_telemetry_net_quality_graph_show 2"']);
assert.equal(graphResets,1);
assert.deepEqual(JSON.parse(stored),{key:'M',volume:50,move:false,random:'',replay:'',stop:'',remoteVolume:50,hideWeapons:false});
assert.deepEqual(Object.keys(bindings),['key_m']);
const wheel=hud.FindChildTraverse("EncoreWheel"), root=hud.FindChildTraverse("EncoreNative"), title=hud.FindChildTraverse("EncoreName");
const capture=hud.FindChildTraverse("EncoreInput");
const wheelCaption=hud.FindChildTraverse('EncoreHint');
const timingHints={4:'Once 8.2s',7:'Once 8.6s'};
const images=elements.filter(e=>e.type==="Image");
assert.equal(wheel.visible,false);
assert.equal(images.length,3);
assert.equal(root.hittestchildren,false);
const moves=['MoveForward','MoveRight','MoveBackwards','MoveLeft'];
const names=['Orange Justice','True Heart','Take the L','Infinite Dab','Dance Moves','Wiggle','Squat Kick',"Breakin'"];
function press(...actions){
 Object.entries(keys).forEach(([a,p])=>p.classes=new Set(actions.includes(a)?['IsPressed']:[]));
}

assert.equal(root.parent,hud);
assert(hud.FindChildTraverse('EncoreReady').visible);
function toggle(){
 telemetry.visible=true;advance(150);assert(!telemetry.visible);
}

assert.deepEqual(Object.keys(keys).sort(),[...moves].sort());
function get(x,y) {
 return elements.find(p=>{
  if(p.parent!==wheel||!p.hittest||!p.events.onmousedown)return false;
  const [a,b]=p.style.position.split(' ').map(parseFloat);
  return x>=a && x<a+parseFloat(p.style.width) && y>=b && y<b+parseFloat(p.style.height);
 });
}
function center(i,r=198,off=0){
 const a=(i+off)*Math.PI/4;
 return get(270+r*Math.sin(a),270-r*Math.cos(a));
}
function checkOpen(){
 assert.equal(focus,capture);assert(capture.visible && capture.hittest && capture.hittestchildren);
 assert(wheel.visible && wheel.hittestchildren && root.hittestchildren);
 assert.equal(wheel.style.horizontalAlign,'center');assert.equal(wheel.style.verticalAlign,'center');
 assert.equal(commands.filter(c=>c.startsWith('hud_free_cursor')).at(-1),'hud_free_cursor 1');
}
function checkHidden(){
 assert(!capture.visible && focus===null);
 assert(!wheel.visible && !root.hittestchildren);
 assert.equal(commands.filter(x=>x.startsWith('hud_free_cursor')).at(-1),'hud_free_cursor 0');
}
function click(p){
 p.events.onmouseover();assert(p.events.onmousedown());advance(35);assert(p.events.onmouseup());
 assert(p.events.onactivate());advance(30);checkOpen();advance(30);
}
function checkNoScene(){
 if(!lobby)assert(!elements.some(p=>p.valid && (p.id==='EncoreController'||p.id==='EncoreSceneHost')));
}
function activeScene(){
 const scenes=elements.filter(p=>p.valid && p.id==='EncoreController');
 assert.equal(scenes.length,1);
 assert(scenes[0].parent.valid);
 return scenes[0];
}
// The relay suite drives the same simulated wheel and clock in a fresh process.
if(require.main!==module){
 module.exports={hud,top,first,addPlayer,panel,advance,toggle,click,center,levels,logs,writes,context};
 return;
}
assert(!hud.FindChildTraverse('EncoreMusic'));
toggle();checkOpen();
checkNoScene();

const replayButton=hud.FindChildTraverse('EncoreReplay');
assert.equal(replayButton.style.position, lobby ? '768px 468px 0px' : '844px 350px 0px');
assert.equal(hud.FindChildTraverse('EncoreReplayText').text,'Replay Last');
click(replayButton);checkOpen();checkNoScene();
assert.deepEqual(writes,[]);assert.deepEqual(gains,[]);

if(process.env.NO_MUSIC_PANEL){
 assert(logs.some(m=>m.includes('test music panel unavailable')));
 click(center(0));checkHidden();advance(1600);
 assert.deepEqual(writes,sequence('dance0'));
 assert.deepEqual(gains,['Encore.LocalMusic.D0']);
 toggle();checkOpen();toggle();checkHidden();
 console.log('Wheel opening and playback survive music panel initialization failure.');
 process.exit(0);
}
if(!lobby){
 // No previous dance to recover, so even Force stop needs no scene.
 click(hud.FindChildTraverse('EncoreStop'));checkHidden();checkNoScene();
 toggle();press('MoveForward');click(center(1));press();advance(550);checkHidden();checkNoScene();
 assert(!elements.some(p=>p.id==='EncoreController'));
 toggle();failSceneCreation=true;click(center(1));failSceneCreation=false;
 checkHidden();checkNoScene();
 assert(logs.some(m=>m.includes('Scene setup: Error: test scene unavailable')));
 // Abandon a cold load by reopening the menu or moving. Late events
 // from that panel must not start a song or interfere with the next load.
 autoLoad=false;
 toggle();click(center(0));const abandoned=activeScene();
 toggle();checkOpen();checkNoScene();
 click(center(1));const currentLoad=activeScene();
 abandoned.events.GameScenePanelSceneLoaded();
 abandoned.events.GameScenePanelSceneUnloaded();
 advance(150);assert.equal(activeScene(),currentLoad);
 press('MoveForward');advance(100);press();checkNoScene();
 currentLoad.events.GameScenePanelSceneLoaded();advance(200);
 assert.deepEqual(writes,[]);assert.deepEqual(gains,[]);
 autoLoad=true;commands.length=0;
 toggle();checkOpen();checkNoScene();
}
const slider=hud.FindChildTraverse('EncoreVolume'),percent=hud.FindChildTraverse('EncorePercent');
assert.equal(slider.type,'Slider');
assert.deepEqual([slider.min,slider.max,slider.value],[0,100,50]);
assert.equal(slider.parent.style.position,'844px 222px 0px');
assert.equal(percent.text,'50%');
function setLevel(value){
 const control=hud.FindChildTraverse('EncoreVolume');
 control.value=value;
 control.events.onvaluechanged();
}
assert.deepEqual(levels.slice(0,2),['Encore.RemoteVol.50','Encore.LocalVol.50']);
for (const value of [0,75,100,50]) {
 setLevel(value);advance(165);
 assert.equal(percent.text,value+'%');checkOpen();
 assert.equal(levels.at(-1),'Encore.LocalVol.'+value);
}
assert.deepEqual(gains,[]);
assert.deepEqual(released,[]);
assert.deepEqual(writes,[]);
for(const e of ['onmousedown','onmouseup','onactivate','oncontextmenu'])assert(capture.events[e]());
checkOpen();toggle();checkHidden();
assert(!get(270,270));assert(!get(0,0));
for(let i=0;i<8;i++){
 commands.length=0;toggle();advance(2200);checkOpen();
 assert.equal(title.text,'Pick a dance');
 for(const off of [-.38,0,.38])for(const r of [132,198,251]){
  const p=center(i,r,off);assert(p,'missing target '+i+' '+r);
  p.events.onmouseover();assert.equal(title.text,names[i]);
  assert.equal(wheelCaption.text,timingHints[i] || 'Loops');
  assert.equal(images[1].style.transform,'rotateZ('+45*i+'deg)');
  p.events.onmouseout();assert(!images[1].visible);
  assert.match(wheelCaption.text,/Click a pose/);
 }
 assert.deepEqual(commands,['hud_free_cursor 1']);
 sounds.length=0;
 writes.length=0;press('Attack');click(center(i));checkHidden();press();advance(5000);
 assert.deepEqual(commands,['hud_free_cursor 1','hud_free_cursor 0']);
 const burst=sequence('dance'+i);
 assert.deepEqual(writes,burst);
 assert.equal(hud.FindChildTraverse('EncoreReady').visible,false);
 assert.deepEqual(entitySounds,[]);assert.deepEqual(sounds,[]);traces.push(writes[0]);
 assert.equal(gains.at(-1),'Encore.LocalMusic.D'+i);
 toggle();checkOpen();assert.deepEqual(writes,burst);
 assert.equal(wheelCaption.text,'Pick another to switch');
 const hover=center(i);
 hover.events.onmouseover();
 assert.equal(wheelCaption.text,'Switch / '+(timingHints[i] || 'Loops'));
 hover.events.onmouseout();
 assert.equal(wheelCaption.text,'Pick another to switch');
 if (i===0) {
   // Slider events change the gain while the same song keeps playing.
   const before=gains.length, stops=released.length;
   for (const value of [0,100,75,50,60,70,50]) {
     setLevel(value);advance(25);
     assert.equal(levels.at(-1),'Encore.LocalVol.'+value);
   }
   advance(165);
   assert.equal(gains.length,before);
   assert.equal(released.length,stops);
 }
 assert.equal(title.text,names[i]);
 toggle();checkHidden();assert.deepEqual(writes,burst);
 checkNoScene();
 press(moves[0]);advance(100);press();advance(550);assert.deepEqual(writes,burst.concat(Array(5).fill('stop')));
 checkNoScene();
 assert.equal(released.at(-1),gains.length);
}
// Browse every actual page. Empty wedges must not select a previous pose.
const slots=JSON.parse(code.match(/const names = (?:\/\*SLOTS\*\/)?(\[.*?\]);/)[1]);
assert.deepEqual(slots.slice(0,8),names);
const soundIds=JSON.parse(code.match(/const recorded = (?:\/\*TRACKS\*\/)?(null|\[.*?\]);/)[1]);
// Click the actual button with deterministic draws across both wheel pages.
const randomButton=hud.FindChildTraverse('EncoreRandom');
assert.equal(randomButton.style.position, lobby ? '768px 408px 0px' : '844px 300px 0px');
assert.equal(hud.FindChildTraverse('EncoreRandomText').text,'Random Dance');
if (!lobby && !limitedRigs && slots.length>8) {
 const rng=vm.runInContext('Math',context);
 const originalRandom=rng.random;
 let draws=[8,8,4];
 rng.random=()=>{assert(draws.length);return (draws.shift()+0.5)/slots.length;};
 try {
  toggle();click(randomButton);checkHidden();advance(1800);
  assert.equal(observed,'dance8');
  toggle();click(hud.FindChildTraverse('EncoreStop'));advance(1800);
  toggle();click(replayButton);checkHidden();advance(1800);
  assert.equal(observed,'dance8');
  assert.equal(draws.length,2);
  toggle();click(randomButton);checkHidden();advance(1800);
  assert.equal(observed,'dance4');
  assert.equal(draws.length,0);
  draws=Array(51).fill(4);
  const count=gains.length;
  toggle();click(randomButton);checkOpen();
  assert.equal(draws.length,0);
  assert.equal(gains.length,count);
  assert.equal(observed,'dance4');
  click(hud.FindChildTraverse('EncoreStop'));advance(1800);checkHidden();
 } finally {
  rng.random=originalRandom;
 }
 const songsBeforeReplay=gains.length;
 toggle();click(replayButton);checkHidden();advance(1800);
 assert.equal(observed,'dance4');
 assert.equal(gains.length,songsBeforeReplay+1);
 advance(7500);
 toggle();click(replayButton);checkHidden();advance(1800);
 assert.equal(observed,'dance4');
 assert.equal(gains.length,songsBeforeReplay+2);
 toggle();click(hud.FindChildTraverse('EncoreStop'));advance(1800);
 console.log('Random Dance selection, repeat rejection and retry limit passed.');
 console.log('Replay Last passed with no history, after stop, across pages and after completion.');
}
const pages=Math.ceil(slots.length/8);
const indicator=hud.FindChildTraverse('EncorePage');
const prev=hud.FindChildTraverse('EncorePrev'),next=hud.FindChildTraverse('EncoreNext');
if (process.env.ENCORE_SWITCH_CASE) {
  toggle();click(next);click(center(5));advance(1800);
  assert.equal(observed,'dance13');
  const songs=gains.length;
  toggle();dropStop=true;
  if (process.env.ENCORE_SWITCH_CASE==='window') {
    // Sample one short receptive interval between the old 55 and 125 ms writes.
    windowStart=90; windowLength=20;
  } else windowStart=1390;
  click(center(6));
  assert.equal(tidyTimes.length,0);
  advance(200);
  assert.equal(tidyTimes.length,0);
  assert.equal(gains.length,songs);
  // Four exit pulses, a fresh scene and an accepted selector precede the song.
  for(let i=0;i<200 && !tidyTimes.length;i++)advance(1);
  assert.equal(tidyTimes.length,1);
  assert.equal(gains.length,songs+1);
  if (process.env.ENCORE_SWITCH_CASE==='stall') {
    advance(tidyTimes[0]+1235-now);
    // The old final selector and hold both become due during this one frame.
    now+=149;advance(0);
    assert.equal(logs.filter(m=>m.includes('Selector gap')).length,1);
  }
  advance(2400);
  console.log(process.env.ENCORE_SWITCH_CASE, 'observed:',observed, 'Tidy writes:',tidyTimes.length, 'new music events:',gains.length-songs);
  assert.equal(gains.length,songs+1);
  assert.equal(gains.at(-1),'Encore.LocalMusic.D14');
  assert.equal(observed,'dance14');
  assert.equal(writes.at(-1),'hold');
  assert.equal(tidyTimes.length,new Set(tidyTimes).size);
  process.exit(0);
}
if(pages===1)assert(!prev && !next);
else {
 writes.length=0;toggle();checkOpen();
 assert.equal(indicator.text,'PAGE 1 / '+pages);
 const oldTargets=names.map((n,i)=>center(i));
 click(prev);assert.equal(indicator.text,'PAGE '+pages+' / '+pages);
 click(next);assert.equal(indicator.text,'PAGE 1 / '+pages);
 for(let page=1;page<pages;page++){
  const before=writes.length;
  click(next);checkOpen();
  assert.equal(writes.length,before);
  assert.equal(indicator.text,'PAGE '+(page+1)+' / '+pages);
  assert(images[2].uri.endsWith('/poses_'+(page+1)+'.vsvg'));
  for(let i=0;i<8;i++){
   const j=page*8+i;
   if(j>=slots.length){
    assert(!center(i));
    const n=writes.length;
    click(oldTargets[i]);checkOpen();
    assert.equal(writes.length,n);assert(!images[1].visible);
    continue;
   }
   const p=center(i);p.events.onmouseover();assert.equal(title.text,slots[j]);
   if(j===12) assert.equal(wheelCaption.text,'Switch / Loops');
   assert.equal(images[1].style.transform,'rotateZ('+45*i+'deg)');
   const musicCount=gains.length;
   click(p);checkHidden();advance(1600);
   if(soundIds){
     assert.equal(gains.length,musicCount+Number(soundIds.includes(j)));
     if(soundIds.includes(j))assert.equal(gains.at(-1),'Encore.LocalMusic.D'+j);
   }
   assert.deepEqual(writes.slice(-sequenceLength),sequence('dance'+j));
   traces.push(writes.at(-2));
   toggle();checkOpen();assert.equal(title.text,slots[j]);
  }
 }
 click(next);assert.equal(indicator.text,'PAGE 1 / '+pages);
 assert(images[2].uri.endsWith('/poses.vsvg'));
 // One exit sequence per switch after the first selection on page two.
 assert.equal(writes.filter(x=>x==='stop').length,4*(slots.length-9));
 click(center(0));advance(1600);assert.equal(writes.at(-2),'dance0');
 press(moves[0]);advance(100);press();advance(550);checkHidden();checkNoScene();
}
// All four bindings are read-only. Cancel both before and long after the
// selector pulse is over. No delayed hold or selector may restart a dance.
for(const [i,move] of moves.entries()){
 for(const wait of [0,350,460,2500,19000,55000,185000]){
  writes.length=0;commands.length=0;
  toggle();checkOpen();click(center(i));checkHidden();
  if(!lobby)advance(50); // A cold selection now loads the game map after the click.
  advance(wait);
  assert.equal(writes[0],'dance'+i);
  if(wait>=1400)assert.equal(writes.at(-1),'hold');
  if(wait>60000)assert.notEqual(released.at(-1),gains.length);
 press(move);advance(wait>=1400 ? 100 : 40);
  assert.equal(writes.at(-1),'stop',move+' at '+wait);
  const firstStop=writes.indexOf('stop');
  press();advance(1500);
  // A loaded scene also accepts the initial stop before the five retries.
  assert.deepEqual(writes.slice(firstStop),Array(wait<1400?6:5).fill('stop'));
  checkNoScene();
  assert.deepEqual(commands,['hud_free_cursor 1','hud_free_cursor 0']);
  checkHidden();
 }
}
writes.length=0;press(...moves);advance(800);press();assert.deepEqual(writes,[]);
commands.length=0;toggle();click(hud.FindChildTraverse('EncoreCancel'));advance(500);checkHidden();
assert.deepEqual(commands,['hud_free_cursor 1','hud_free_cursor 0']);
const beforeBrowse=elements.filter(p=>p.id==='EncoreController').length;
for(let n=0;n<50;n++) {toggle();checkOpen();checkNoScene();toggle();checkHidden();checkNoScene()}
if(!lobby)assert.equal(elements.filter(p=>p.id==='EncoreController').length,beforeBrowse);
for(const modal of ['gShopOpen','gScoreboardOpen','gItemDraftOpen']){
 toggle();checkOpen();root.classes.add(modal);advance(100);checkHidden();
 toggle();checkHidden();root.classes.clear();advance(200);assert(!wheel.visible);
}
// A real shop open during the delayed mouse release cancels the queued choice.
toggle();checkOpen();
const pending=center(3);pending.events.onmousedown();pending.events.onmouseup();
writes.length=0;root.classes.add('gShopOpen');advance(150);checkHidden();
assert.deepEqual(writes,[]);root.classes.clear();advance(200);
const chat=panel('TextEntry',hud,'ChatInput');
chat.BHasKeyFocus=()=>true;toggle();checkHidden();chat.BHasKeyFocus=()=>false;
toggle();checkOpen();press(...moves,'CrouchToggle');advance(200);checkOpen();press();
center(2).events.onmousedown();center(1).events.onmouseup();checkOpen();
const beforeFailed=gains.length;
accepted=false;sounds.length=0;click(center(1));advance(1600);checkHidden();
assert.equal(gains.length,beforeFailed);
assert.equal(hud.FindChildTraverse('EncoreReady').text,'Animation control unavailable');
checkNoScene();
assert.equal(sounds.length,0);assert(logs.some(m=>m.includes('test unavailable')));accepted=true;
const moveButton=hud.FindChildTraverse('EncoreMove');
const force=hud.FindChildTraverse('EncoreStop');
const moveText=hud.FindChildTraverse('EncoreMoveText');
assert(moveButton.hittest && force.hittest && moveButton.parent.hittestchildren);
assert(moveText.text.endsWith('OFF'));
assert.equal(moveButton.parent.style.horizontalAlign,'center');
assert.equal(moveButton.parent.style.verticalAlign,'center');
for(const [i,p] of [moveButton,force].entries()){
 const [x,y]=p.style.position.split(' ').map(parseFloat);
 assert(x-parseFloat(p.parent.style.width)/2>270);
 assert.equal(y,34+48*i);
 assert(x+parseFloat(p.style.width)<=parseFloat(p.parent.style.width));
}
// The scene can silently miss a selector even when the audio call succeeds.
// Keep the observed graph state separate from the wheel's requested title.
if (!lobby && slots.length>=16) {
 for (const mobile of [false,true]) {
   toggle();if(moveText.text.endsWith('ON')!==mobile)click(moveButton);
   click(next);click(center(0));advance(1800);
   const mode=mobile?'move':'dance';
   assert.equal(observed,mode+'8');
   checkNoScene();
   toggle();writes.length=0;
   const before=gains.length;
   ignoreUntil=now+800;
   click(center(7));advance(1800);
   assert.equal(observed,mode+'15','Groove Jam must switch to Showstopper after dropped commands');
   checkNoScene();
   assert.equal(gains.length,before+1);
   assert.equal(gains.at(-1),'Encore.LocalMusic.D15');
   assert.equal(writes.at(-1),'hold');
   // A real rejection must defer the song until the selector can be sent.
   toggle();writes.length=0;rejectUntil=now+650;
   click(center(0));advance(420);
   assert.equal(released.at(-1),gains.length);
   assert.equal(gains.length,before+1);
   advance(1600);assert.equal(observed,mode+'8');
   assert.equal(gains.length,before+2);
   assert.equal(gains.at(-1),'Encore.LocalMusic.D8');
   toggle();click(prev);click(force);advance(1450);
 }
 toggle();click(moveButton);assert(moveText.text.endsWith('OFF'));
 click(center(1));advance(1600);toggle();
 const prior=gains.length;writes.length=0;
 click(center(3));advance(35);assert.equal(writes[0],'stop');
 assert.equal(gains.length,prior);
 press('MoveForward');advance(200);press();advance(1400);
 assert.equal(gains.length,prior);assert.equal(observed,'idle');
 toggle();click(center(1));advance(1600);toggle();
 click(center(3));toggle();click(center(6));advance(1800);
 assert.equal(observed,'dance6');assert.equal(gains.at(-1),'Encore.LocalMusic.D6');
 toggle();click(force);advance(1600);assert.equal(observed,'idle');
 // A forced stop while waiting for an accepted selector cancels the queued song too.
 toggle();click(center(1));advance(1600);toggle();
 const pendingSong=gains.length;
 rejectUntil=now+800;click(center(6));toggle();click(force);advance(1600);
 assert.equal(gains.length,pendingSong);assert.equal(observed,'idle');
 // Re-selecting the same dance lets the player recover from a missed start.
 toggle();click(center(3));advance(1600);toggle();writes.length=0;
 click(center(3));advance(1600);
 assert.deepEqual(writes,[...Array(4).fill('stop'),...sequence('dance3')]);
 assert.equal(gains.length,pendingSong+2);
 toggle();click(force);advance(1600);
 console.log('Groove Jam to Showstopper, delayed selectors, movement and rapid switches passed.');
}
writes.length=0;
toggle();click(center(7));advance(70);toggle();checkOpen();advance(1600);
assert.deepEqual(writes,sequence('dance7'));
click(center(3));advance(120);root.classes.add('gScoreboardOpen');advance(1600);
assert.deepEqual(writes.slice(sequenceLength),[...Array(4).fill('stop'),...sequence('dance3')]);checkHidden();
root.classes.clear();advance(500);
toggle();click(hud.FindChildTraverse('EncoreCancel'));advance(500);checkHidden();
assert.equal(writes.filter(x=>x==='stop').length,4);
toggle();click(moveButton);advance(55);checkOpen();assert(moveText.text.endsWith('ON'));
assert.equal(writes.at(-1),lobby?'hold':'unlock');
press(...moves);advance(2300);checkOpen();
click(center(1));checkHidden();advance(90);toggle();click(center(6));advance(1600);
assert.deepEqual(writes.slice(-sequenceLength),sequence('move6'));
assert.equal(writes.filter(x=>x==='stop').length,12);
if(pages>1){
 toggle();click(next);click(center(0));advance(1600);checkHidden();
 assert.deepEqual(writes.slice(-sequenceLength),sequence('move8'));
 toggle();click(prev);toggle();checkHidden();assert.equal(writes.filter(x=>x==='stop').length,16);
}
// Crossing the former one-minute limit must not stop or restart playback.
const settled=writes.length;
for (const d of moves){press(d);advance(45000)}
assert.equal(writes.length,settled);
assert.equal(writes.at(-1),'hold');
toggle();checkOpen();click(force);checkHidden();advance(500);
assert.deepEqual(writes.slice(-3),['stop','stop','stop']);
press();writes.length=0;
toggle();click(center(2));advance(1600);toggle();click(moveButton);advance(55);checkOpen();
assert(moveText.text.endsWith('OFF'));assert.equal(writes.at(-1),lobby?'hold':'lock');
advance(600);press(moves[1]);advance(100);press();assert.equal(writes.at(-1),'stop');
checkOpen();click(force);checkHidden();advance(500);
assert.deepEqual(writes.slice(-3),['stop','stop','stop']);
toggle();click(center(5));toggle();click(force);checkHidden();advance(500);
assert.deepEqual(writes.slice(-3),['stop','stop','stop']);
// Simulate missed animation writes while the audio engine stays available.
if(!lobby){
 for (const mobile of [true,false]){
   toggle();if(moveText.text.endsWith('ON')!==mobile)click(moveButton);
   click(center(3));advance(550);
   // A silent drop returns the same value as a successful write.
   toggle();accepted=mobile;dropStop=mobile;click(force);
   // The old selector is allowed until Force stop actually activates.
   writes.length=0;
   assert.equal(released.at(-1),gains.length);
   advance(470);assert.deepEqual(writes,[]);
   accepted=true;dropStop=false;advance(850);
   checkNoScene();
   assert(writes.length>0 && writes.every(x=>x==='stop'),'stop must outlast a busy animation controller');
   const end=writes.length;advance(1200);assert.equal(writes.length,end);
 }
 // Replacing a dance during the retry window cancels every remaining stop.
 toggle();click(center(0));advance(550);toggle();click(force);
 const stoppingScene=activeScene();
 toggle();writes.length=0;click(center(1));advance(1500);
 assert(!stoppingScene.valid);checkNoScene();
 assert(writes.includes('dance1'));
 assert.deepEqual(writes.slice(writes.indexOf('dance1')),sequence('dance1'));
 // Report a fully rejected stop after the bounded retry window.
 toggle();writes.length=0;accepted=false;click(force);advance(1400);
 checkNoScene();
 assert.match(hud.FindChildTraverse('EncoreReady').text,/could not stop/i);
 accepted=true;
 console.log('Delayed and rejected stops, both movement modes and immediate dance replacement passed.');
}
// Only the two finite emotes clear their titles without a stop command.
for(const mobile of [false,true]){
 for(const [slot,ms] of [[4,8167],[7,8567]]){
  toggle();checkOpen();
  if(moveText.text.endsWith('ON')!==mobile)click(moveButton);
  writes.length=0;click(center(slot));advance(ms-600);
  toggle();checkOpen();assert.equal(title.text,names[slot]);
  advance(700);assert.equal(title.text,'Pick a dance');
  checkNoScene();
  assert.equal(released.at(-1),gains.length);
  assert.deepEqual(writes,[...sequence((mobile?'move':'dance')+slot),...(lobby?['stop']:[])]);
  toggle();checkHidden();
 }
}
toggle();click(moveButton);assert(moveText.text.endsWith('OFF'));
click(center(7));advance(6300);toggle();click(center(1));advance(1500);
toggle();assert.equal(title.text,names[1]);click(force);advance(1350);
// Stationary dances stay active until cancellation or a scene change.
writes.length=0;toggle();click(center(0));advance(60100);
assert.deepEqual(writes,sequence('dance0'));
assert.notEqual(released.at(-1),gains.length);
checkNoScene();
const controller=elements.filter(p=>p.id==='EncoreController').at(-1);
toggle();click(force);advance(1400);checkNoScene();
autoLoad=false;
controller.events.GameScenePanelSceneUnloaded();
checkNoScene();
writes.length=0;toggle();
checkNoScene();
click(center(5));
const stalled=lobby?controller:activeScene();
if(!lobby)assert.notEqual(stalled,controller);
advance(lobby?5200:1650);checkHidden();
checkNoScene();
assert.deepEqual(writes,[]);
assert.equal(hud.FindChildTraverse('EncoreReady').text,'Scene load unconfirmed');
toggle();click(center(6));advance(100);checkHidden();
assert.deepEqual(writes,[]);
const rebound=hud.FindChildTraverse('EncoreController');
if(!lobby){
 assert(rebound && rebound!==stalled);
 controller.events.GameScenePanelSceneLoaded();
 stalled.events.GameScenePanelSceneLoaded();
 advance(100);assert.deepEqual(writes,[]);
}
autoLoad=true;
rebound.events.GameScenePanelSceneLoaded();advance(1600);
assert.deepEqual(writes,sequence('dance6'));
bindings.key_m();advance(150);checkOpen();bindings.key_m();advance(150);checkHidden();
if(!lobby){
 const songsBeforeUnload=gains.length;
 writes.length=0;toggle();click(center(2));advance(35);
 activeScene().events.GameScenePanelSceneUnloaded();
 checkNoScene();
 // Unloading during the exit pulse cancels the next selection.
 advance(1600);assert.deepEqual(writes,['stop']);
 assert.equal(gains.length,songsBeforeUnload);
 toggle();checkOpen();
 assert.equal(title.text,'Pick a dance');
 rebound.events.GameScenePanelSceneUnloaded();checkOpen();
 rebound.events.GameScenePanelSceneLoaded();
 writes.length=0;click(center(3));advance(1600);
 assert.deepEqual(writes,sequence('dance3'));
}else{
 assert.equal(controller.heroid,64);
 assert.equal(controller.parent.style.opacity,'1');
 writes.length=0;toggle();click(center(1));controller.events.GameScenePanelSceneUnloaded();
 advance(550);assert.deepEqual(writes,['dance1']);
 assert.notEqual(controller.parent.style.opacity,'1');
 localImage.heroid=31;toggle();checkOpen();
 const latest=()=>elements.filter(e=>e.id==='EncoreController').at(-1);
 assert.equal(latest().heroid,31);
 controller.events.GameScenePanelSceneUnloaded();checkOpen();
 hud.FindChildTraverse('EncoreHeroNext').events.onactivate();
 assert.notEqual(latest().heroid,31);
 hud.FindChildTraverse('EncoreHeroAuto').events.onactivate();
 assert.equal(latest().heroid,31);
 advance(120);toggle();checkHidden();
 assert(!elements.some(p=>p.type==='CitadelScenePanel'));
}
if(!lobby){
 press(moves[0]);advance(100);press();
 team.classes.add('InParty');party.classes.add('HasParty');
 const table=JSON.parse(code.match(/const heroNames=(?:\/\*HERO_NAMES\*\/)?(\{.*?\});/)[1]);
 const replay=process.env.FOOTLIGHTS_REPLAY;
 const frames={};
 if(replay) {
   for(const line of fs.readFileSync(replay,'utf8').trim().split(/\r?\n/)){
     const [tick,slot,id,pawn,target]=line.split(/\s+/);
     assert.equal(table[id],target);
     (frames[tick]??=[]).push({slot:+slot,id:+id,pawn:+pawn,target});
   }
   assert(Object.keys(frames).length);
 }
 if(Object.keys(table).length) {
   assert.equal(table[6],"hero_atlas");
   assert.equal(table[50],"hero_synth");
   frames.sample=[{slot:0,id:64,target:'hero_drifter'},{slot:3,id:6,target:'hero_atlas'}];
 }
 function blocked(){
   const saved=gains.length;
   writes.length=0;toggle();click(center(0));advance(700);checkHidden();
   assert.deepEqual(writes,[]);assert.equal(gains.length,saved);
 }
 writes.length=0;toggle();click(center(0));advance(1600);
 const oldCount=writes.length;
 first.classes.add('Dead');advance(550);
 assert.equal(released.at(-1),gains.length);
 assert.equal(writes.length,oldCount);
 blocked();
 first.classes.delete('Dead');advance(550);
 assert.deepEqual(writes,[]);
 checkNoScene();
 if(namedOnly){
   assert(logs.some(m=>m.includes('Hero-name targeting active')));
   const abrams=addPlayer(top,1,6),infernus=addPlayer(top,2,1);
   first.badge.heroid=63;expectedTarget='hero_vampirebat';
   writes.length=0;toggle();click(center(6));advance(1600);
   assert.deepEqual(writes,sequence('dance6'));
   assert(logs.some(m=>m.includes('Local TopBarPlayer0 hero 63 target hero_vampirebat matching 1 unknown 0')));
   toggle();click(force);advance(1350);
   assert.deepEqual(writes.slice(-3),['stop','stop','stop']);
   // A temporary duplicate makes the selector unsafe. Only retry on the same unique hero.
   toggle();click(center(6));advance(1600);toggle();writes.length=0;
   abrams.badge.heroid=63;click(force);advance(550);assert.deepEqual(writes,[]);
   abrams.badge.heroid=6;advance(800);
   assert(writes.length>0 && writes.every(x=>x==='stop'));
   // Losing the roster during playback also needs to stop the animation on recovery.
   toggle();click(center(6));advance(1600);writes.length=0;
   abrams.badge.heroid=63;advance(280);assert.deepEqual(writes,[]);
   assert.equal(released.at(-1),gains.length);
   abrams.badge.heroid=6;advance(1350);
   assert(writes.length>0 && writes.every(x=>x==='stop'));
   // Beyond the short automatic retry window, recover with an explicit Force stop.
   toggle();click(center(6));advance(1600);writes.length=0;
   abrams.badge.heroid=63;advance(600);assert.deepEqual(writes,[]);
   assert.equal(released.at(-1),gains.length);
   abrams.badge.heroid=6;advance(1350);assert.deepEqual(writes,[]);
   toggle();click(force);advance(1400);
   assert(writes.length>0 && writes.every(x=>x==='stop'));
   toggle();click(center(6));advance(1600);toggle();writes.length=0;
   click(force);first.badge.heroid=50;writes.length=0;advance(1400);
   assert.deepEqual(writes,[]);first.badge.heroid=63;
   toggle();click(center(6));advance(1600);toggle();click(force);
   const stopping=activeScene();
   advance(30);stopping.events.GameScenePanelSceneUnloaded();writes.length=0;
   stopping.events.GameScenePanelSceneLoaded();advance(1400);assert.deepEqual(writes,[]);
   checkNoScene();
   abrams.badge.heroid=63;blocked();
   abrams.badge.heroid=6;infernus.badge.heroid=0;blocked();
   infernus.badge.heroid=1;first.badge.heroid=0;blocked();
   console.log('Solo slot 0 used hero_vampirebat with two bots. Ambiguous and missing heroes blocked.');
 }
 let checks=0;
 for(const [tick,roster] of Object.entries(frames)){
   if(tick!=='sample'){
     assert.equal(new Set(roster.map(r=>r.pawn)).size,roster.length);
     assert(roster.length>1);
     hud.classes.delete('connectedToHideout');
   }else hud.classes.add('connectedToHideout');
   assert.equal(new Set(roster.map(r=>r.slot)).size,roster.length);
   assert.equal(new Set(roster.map(r=>r.target)).size,roster.length);
   for(const row of top.Children()) row.DeleteAsync();
   const group=panel('Panel',top,'PlayersContainer');
   for(const r of roster.slice().reverse()) r.row=addPlayer(group,r.slot,r.id);
   for(const r of roster){
     r.row.classes.add('LocalPlayer');
     expectedTarget=r.slot===0&&!namedOnly?'!player':r.target;
     writes.length=0;toggle();click(center(6));advance(1600);checkHidden();
     assert.deepEqual(writes,sequence('dance6'));
     toggle();click(moveButton);advance(55);click(moveButton);click(force);advance(1350);
     assert.deepEqual(writes.slice(sequenceLength,sequenceLength+2),['unlock','lock']);
     assert(writes.length>=sequenceLength+5 && writes.slice(sequenceLength+2).every(x=>x==='stop'));
     r.row.classes.clear();
     if(tick!=='sample')checks++;
   }
 }
 if(replay)console.log(checks+' replay slot checks passed against controller-owned pawn names.');
 if(frames.sample){
   const [other,me]=frames.sample.map(r=>r.row);
   blocked();
   me.classes.add('LocalPlayer');expectedTarget='hero_atlas';
   for(const c of ['watching_broadcast','replay_playback']){
     hud.classes.add(c);blocked();hud.classes.delete(c);
   }
   other.classes.add('LocalPlayer');blocked();other.classes.clear();
   me.classes.add('Disconnected');blocked();me.classes.delete('Disconnected');
   for(const id of [0,999,64]){me.badge.heroid=id;blocked()}
   me.badge.heroid=6;other.badge.heroid=0;blocked();other.badge.heroid=64;
   writes.length=0;toggle();click(center(1));advance(50);
   assert.deepEqual(writes,['dance1']);
   me.badge.heroid=50;advance(700);
   assert.deepEqual(writes,['dance1']);assert.equal(released.at(-1),gains.length);
   expectedTarget='hero_synth';toggle();click(center(3));advance(1600);
   const count=writes.length;
   me.classes.clear();other.classes.add('LocalPlayer');advance(700);
   assert.equal(writes.length,count);assert.equal(released.at(-1),gains.length);
   advance(1400);checkNoScene();
   assert.equal(writes.length,count);
   other.classes.clear();
   me.classes.add('LocalPlayer');
   autoLoad=false;
   const saved=gains.length;
   toggle();click(center(2));advance(100);
   me.badge.heroid=6;
   activeScene().events.GameScenePanelSceneLoaded();advance(700);
   autoLoad=true;
   checkNoScene();
   assert.equal(writes.length,count);assert.equal(gains.length,saved);
   me.classes.clear();
 }else{
   first.classes.clear();blocked();
 }
 writes.length=0;toggle();click(force);advance(1350);assert.deepEqual(writes,[]);
 assert(!shop.visible);assert(!code.includes('PopupSettings'));
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(traces));
assert(commands.every(c=>/^hud_free_cursor [01]$/.test(c)));
// Exercise a real page script and the HUD on both sides of the title event.
toggle();checkOpen();
const menu=hud.FindChildTraverse('EncoreBind');
const keyLabel=()=>hud.FindChildTraverse('EncoreBindText').text;
assert.equal(menu.style.position,'844px 172px 0px');
assert.match(keyLabel(),/Menu key +M$/);
function pressKey(code) {
 const panel=hud.FindChildTraverse('EncoreListen');
 assert(panel && panel===focus && panel.localKeys[code],code);
 panel.localKeys[code]();
}
click(menu);
assert.match(keyLabel(),/Press a key/);
const stale=focus.localKeys.key_k;
pressKey('key_escape');
stale();
checkOpen();
click(menu);pressKey('key_m');checkOpen();
click(menu);
for (const key of ['w','a','s','d']) {
 pressKey('key_'+key);
 assert.match(keyLabel(),/Press a key/);
 assert.match(hud.FindChildTraverse('EncoreNote').text,/movement/);
}
pressKey('key_q');pressKey('key_q');
assert.match(keyLabel(),/Use Q/);
assert.match(hud.FindChildTraverse('EncoreNote').text,/replace/);
pressKey('key_escape');checkOpen();
click(menu);advance(10100);checkOpen();
assert(!hud.FindChildTraverse('EncoreListen'));
assert(!commands.some(c=>c.startsWith('bind ')||c.startsWith('unbind ')));
click(menu);pressKey('key_k');
assert.deepEqual(commands.slice(-2),['bind K "cl_hud_telemetry_net_quality_graph_show 2"','unbind M']);
assert.match(keyLabel(),/Menu key +K$/);
checkOpen();
bindings.key_m();advance(150);assert(wheel.visible);
if(!moveText.text.endsWith('ON'))click(moveButton);
setLevel(65);
const rSlider=hud.FindChildTraverse('EncoreRemoteVolume');
rSlider.value=32;rSlider.events.onvaluechanged();
advance(600);
assert.deepEqual(JSON.parse(stored),{key:'K',move:true,volume:65,random:'',replay:'',stop:'',remoteVolume:30,hideWeapons:false});
bindings.key_k();advance(150);checkHidden();
bindings.key_k();advance(150);assert(wheel.visible);
host.valid=false;delete hud.__encoreExtraPrefs;advance(21000);assert(!root.valid&&!queue.length);
function restart(expectedCommands=[], resets=0) {
  host.valid=true;commands.length=0;graphResets=0;
  vm.runInContext(code,context);advance(100);
  assert.deepEqual(commands.splice(0),expectedCommands);assert.equal(graphResets,resets);
}
restart();
bindings.key_m();advance(150);assert(!hud.FindChildTraverse('EncoreWheel').visible);
bindings.key_k();advance(150);assert(hud.FindChildTraverse('EncoreWheel').visible);
assert.equal(hud.FindChildTraverse('EncorePercent').text,'65%');
assert.equal(hud.FindChildTraverse('EncoreRemotePercent').text,'30%');
assert.equal(levels.filter(l=>l.startsWith('Encore.RemoteVol.')).at(-1),'Encore.RemoteVol.30');
assert.match(hud.FindChildTraverse('EncoreMoveText').text,/ON$/);
assert.match(keyLabel(),/Menu key +K$/);
assert.match(hud.FindChildTraverse('EncoreHint').text,/K exit/);
host.valid=false;advance(13000);
dropPage=true;restart();advance(13000);toggle();
assert.match(keyLabel(),/Retry/);
assert(hud.FindChildTraverse('EncoreWheel').visible);
setLevel(0);
dropPage=false;advance(900);
assert.deepEqual(JSON.parse(stored),{key:'K',move:true,volume:0,random:'',replay:'',stop:'',remoteVolume:30,hideWeapons:false});
assert.match(keyLabel(),/Menu key +K$/);
host.valid=false;advance(13000);
stored=JSON.stringify({key:'D',move:true,volume:75});
restart();advance(600);
assert.deepEqual(JSON.parse(stored),{key:'M',move:true,volume:75,random:'',replay:'',stop:'',remoteVolume:50,hideWeapons:false});
assert.deepEqual(commands,[]);
toggle();assert.match(keyLabel(),/Menu key +M$/);
assert.equal(hud.FindChildTraverse('EncorePercent').text,'75%');
assert.match(hud.FindChildTraverse('EncoreMoveText').text,/ON$/);
host.valid=false;advance(13000);
stored=JSON.stringify({key:'K;quit',move:true,volume:999});
restart();toggle();assert.match(keyLabel(),/Menu key +M$/);
assert.equal(hud.FindChildTraverse('EncorePercent').text,'50%');
assert.deepEqual(commands,['hud_free_cursor 1']);
const latestMenu=hud.FindChildTraverse('EncoreBind');
function startCapture(){
 latestMenu.events.onactivate();advance(70);
}
startCapture();pressKey('key_3');assert.match(keyLabel(),/Use 3/);
startCapture();assert.equal(JSON.parse(stored).key,'3');
startCapture();pressKey('key_pageup');assert.equal(JSON.parse(stored).key,'PGUP');
startCapture();const lateKey=focus.localKeys.key_j;
hud.FindChildTraverse('EncoreNative').classes.add('gScoreboardOpen');advance(60);lateKey();
assert(!hud.FindChildTraverse('EncoreListen'));
assert.equal(JSON.parse(stored).key,'PGUP');
host.valid=false;advance(13000);
console.log('Wheel key, confirmation, cancel, storage, reload, offline retry and invalid settings passed.');

if (!lobby && !limitedRigs) {
 // Upgrade an old profile without changing the existing menu key or other settings.
 for(const row of top.Children()) row.DeleteAsync();
 addPlayer(top,0,64).classes.add('LocalPlayer');
 expectedTarget=namedOnly?'hero_drifter':'!player';
 stored=JSON.stringify({key:'K',move:false,volume:50});
 restart();
 const find=id=>hud.FindChildTraverse('Encore'+id);
 const activate=id=>{find(id).events.onactivate();advance(80);};
 const assign=(id,key)=>{activate(id);pressKey('key_'+key);advance(200);};
 toggle();activate('ExtraToggle');
 for(const id of ['RandomKey','ReplayKey']) assert.match(find(id+'Text').text,/Unbound$/);
 assign('RandomKey','h');
 assert.match(find('RandomKeyText').text,/ H$/);
 activate('ReplayKey');
 for (const key of ['h','k','w']) {
   pressKey('key_'+key);
   assert.match(find('Note').text,/assigned|movement/);
 }
 bindings.key_h();advance(200);assert(find('Listen'));
 pressKey('key_escape');
 assign('ReplayKey','i');
 assert.deepEqual(JSON.parse(stored),{key:'K',move:false,volume:50,random:'H',replay:'I',stop:'',remoteVolume:50,hideWeapons:false});
 const randomBind='bind H "cl_hud_telemetry_net_quality_graph_show 2; cl_hud_telemetry_frametime_show 2"';
 const resetFrame='cl_hud_telemetry_frametime_show 0';
 const replayBind='bind I "toggle cl_hud_telemetry_net_detailed 2 0"';
 assert.deepEqual([...new Set(commands)],['hud_free_cursor 1',randomBind,resetFrame,replayBind]);
 const staleRandom=bindings.key_h;
 toggle();host.valid=false;advance(21000);restart([randomBind,resetFrame,replayBind],1);
 assert.notEqual(staleRandom,bindings.key_h);
 writes.length=0;
 staleRandom();bindings.key_i();advance(200);
 chat.BHasKeyFocus=()=>true;bindings.key_h();advance(200);chat.BHasKeyFocus=()=>false;
 find('Native').classes.add('gScoreboardOpen');bindings.key_h();advance(200);
 find('Native').classes.delete('gScoreboardOpen');assert.deepEqual(writes,[]);
 const rng=vm.runInContext('Math',context), originalRandom=rng.random;
 rng.random=()=>0;
 try { bindings.key_h();advance(1700); } finally { rng.random=originalRandom; }
 assert.deepEqual(writes,sequence('dance0'));
 assert(!find('Wheel').visible);assert.deepEqual(commands,[]);
 toggle();activate('Stop');advance(1500);writes.length=0;
 bindings.key_i();advance(1700);
 assert.deepEqual(writes,sequence('dance0'));assert(!find('Wheel').visible);
 toggle();activate('Stop');advance(1500);toggle();activate('ExtraToggle');
 assign('RandomKey','l');
 assign('ReplayKey','backspace');
 assert.deepEqual(JSON.parse(stored),{key:'K',move:false,volume:50,random:'L',replay:'',stop:'',remoteVolume:50,hideWeapons:false});
 assert.match(find('ReplayKeyText').text,/Unbound$/);
 assign('RandomKey','backspace');
 toggle();writes.length=0;
 bindings.key_h();bindings.key_i();bindings.key_l();advance(1800);
 assert.deepEqual(writes,[]);
 assert.deepEqual([...new Set(commands.filter(c=>/^(un)?bind /.test(c)))],
   ['unbind H',randomBind.replace('bind H','bind L'),replayBind,'unbind I','unbind L']);
 // The Stop shortcut must also work during playback with the wheel closed.
 toggle();activate('ExtraToggle');
 assert(find('ExtraPanel').visible);
 assert.deepEqual(['RandomKey','ReplayKey','StopKey'].map(id=>find(id).parent.id),
   Array(3).fill('EncoreExtraPanel'));
 assign('StopKey','h');
 assert.match(find('StopKeyText').text,/ H$/);
 assert(commands.includes('bind H "cl_hud_telemetry_frametime_show 2"'));
 toggle();
 assert(!find('ExtraPanel').visible);
 toggle();activate('Replay');advance(1800);
 assert.equal(observed,'dance0');
 bindings.key_h();advance(1600);
 assert.equal(observed,'idle');
 assert(!find('Wheel').visible);
 assert.equal(released.at(-1),gains.length);
 toggle();activate('ExtraToggle');assign('StopKey','backspace');
 assert.match(find('StopKeyText').text,/Unbound$/);
 assert.equal(commands.filter(c=>c==='unbind H').length,2);
 toggle();
 host.valid=false;advance(21000);
 stored=JSON.stringify({key:'K',move:false,volume:50,random:'W',replay:'K'});
 restart();toggle();activate('ExtraToggle');
 for(const id of ['RandomKey','ReplayKey']) assert.match(find(id+'Text').text,/Unbound$/);
 legacyPage=true;
 assign('RandomKey','h');
 assert.match(find('Ready').text,/session only/);
 assert.match(find('RandomKeyText').text,/ H$/);
 assert.equal(find('ReplayKeyText').text.includes('Unbound'),true);
 assert.deepEqual(JSON.parse(stored),{key:'K',move:false,volume:50});
 legacyPage=false;
 toggle();host.valid=false;advance(21000);
 {
  stored=JSON.stringify({key:'M',move:false,volume:50,random:'',replay:'',stop:'',remoteVolume:50,hideWeapons:false});
  restart();toggle();
  assert.equal(find('HideWeaponsText').text,'Hide weapons   OFF');
  activate('HideWeapons');
  assert.equal(find('HideWeaponsText').text,'Hide weapons   ON');
  advance(700);
  assert.equal(JSON.parse(stored).hideWeapons,true);
  writes.length=0;
  const w0=elements.find(e=>e.valid && e.parent===find('Wheel') && e.style && e.style.backgroundColor==='#ffffff01');
  w0.events.onmousedown();w0.events.onmouseup();advance(1600);
  assert(writes.filter(w=>/^wdance\d+$/.test(w)).length>=20);
  assert.equal(writes.at(-1),'hold');
  toggle();writes.length=0;
  activate('HideWeapons');advance(500);
  assert.equal(find('HideWeaponsText').text,'Hide weapons   OFF');
  assert.equal(writes.filter(w=>w==='wshow').length,1);
  activate('Move');advance(300);
  writes.length=0;
  activate('HideWeapons');advance(500);
  assert.equal(find('HideWeaponsText').text,'Hide weapons   ON');
  assert.equal(writes.filter(w=>w==='whide_m').length,1);
  writes.length=0;
  w0.events.onmousedown();w0.events.onmouseup();advance(1900);
  assert(writes.filter(w=>/^wmove\d+$/.test(w)).length>=20);
  activate('Stop');advance(800);
  host.valid=false;advance(21000);
  restart();toggle();
  assert.equal(find('HideWeaponsText').text,'Hide weapons   ON');
  toggle();host.valid=false;advance(21000);
 }
 console.log('Optional shortcuts passed assignment, conflicts, reload, gameplay, replay, clearing and stale key checks.');
}

for(const [actual,expected] of calls)assert.equal(actual,expected);
assert.deepEqual(levelStops,levels.map((_,i)=>i+1));
assert.deepEqual(released,gains.map((_,i)=>i+1));
assert.equal(commands.at(-1),'hud_free_cursor 0');
assert(!logs.some(s=>s.includes('failed')||s.includes('input:')));
console.log('HUD simulation with mocked Panorama scene method passed. all '+slots.length+' slots across '+pages+' pages, 50 reopen cycles, 28 movement cancellations through 185 seconds, live switches, movement toggle, force stop, no unrelated gameplay commands, failed selection silent, cursor released.');
