const context=globalThis.AudioContext||globalThis.webkitAudioContext;
const manifestURL=new URL('../../assets/audio/manifest.json?v=1.2.18',import.meta.url);
const appURL=new URL('../../',import.meta.url);
let ctx, musicBus, effectBus, deck, scene='island', generation=0;
let opts={bgm:0.34,sfx:0.40,bgmIsland:'bgm-01',bgmPlay:'bgm-04',muteMusic:false,muteEffects:false,keyEffects:true};
const clips=new Map(),fx=[];
export let soundCatalog={assets:[]};
export const catalogReady=fetch(manifestURL).then(r=>{if(!r.ok)throw Error('no manifest');return r.json();}).then(o=>soundCatalog=o).catch(()=>soundCatalog);
const vol=n=>Math.min(1,Math.max(0,Number(n)||0));
const find=id=>soundCatalog.assets.find(x=>x.id===id);
export function configureAudio(settings){
 Object.assign(opts,settings);
 if(musicBus){musicBus.gain.value=opts.muteMusic?0:vol(opts.bgm);effectBus.gain.value=opts.muteEffects?0:vol(opts.sfx);}
 if(ctx&&ctx.state==='running')planMusic();
}
export async function allowAudio(){
 if(!context)return;
 try{
  if(!ctx){ctx=new context();musicBus=ctx.createGain();effectBus=ctx.createGain();musicBus.connect(ctx.destination);effectBus.connect(ctx.destination);}
  if(ctx.state==='suspended')await ctx.resume();
  configureAudio(opts);
 }catch(e){document.body.dataset.audio='unavailable';}
}
function stop(){
 if(deck){try{deck.src.stop();}catch(e){}deck=null;}
 delete document.body.dataset.audioTrack;
 document.body.dataset.audio='silent';
}
async function buffer(a){
 if(!a)return null;
 if(!clips.has(a.id))clips.set(a.id,fetch(new URL(a.src,appURL)).then(r=>{if(!r.ok)throw Error('missing audio');return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).catch(e=>{clips.delete(a.id);throw e;}));
 return clips.get(a.id);
}
async function planMusic(){
 if(!ctx||ctx.state!=='running')return;
 const intended=scene==='island'?opts.bgmIsland:scene==='play'?opts.bgmPlay:null;
 if(!intended||document.hidden||opts.muteMusic||!vol(opts.bgm)){generation++;stop();return;}
 if(deck?.id===intended)return;
 const gen=++generation;
 try{
  await catalogReady;
  const asset=find(intended),b=await buffer(asset);
  if(!b||gen!==generation||document.hidden||deck?.id===intended)return;
  stop();
  const src=ctx.createBufferSource();src.buffer=b;src.loop=true;
  src.loopStart=asset.loop.startSeconds;src.loopEnd=Math.min(b.duration,asset.loop.endSeconds);
  const gain=ctx.createGain();gain.gain.value=asset.gain||0.7;src.connect(gain).connect(musicBus);
  src.start();deck={id:intended,src};document.body.dataset.audio='music';document.body.dataset.audioTrack=intended;
 }catch(e){if(gen===generation){stop();document.body.dataset.audio='unavailable';}}
}
export function audioScene(value){
 if(scene===value)return;
 scene=value;planMusic();
}
export async function sfx(id){
 if(!ctx||ctx.state!=='running'||opts.muteEffects||!vol(opts.sfx)||document.hidden||(id==='sfx-key'&&!opts.keyEffects))return;
 try{
  await catalogReady;
  const a=find(id), b=await buffer(a);if(!b||document.hidden)return;
  if(id==='jingle-launch'&&scene!=='count')return;
  while(fx.length>=3){try{fx.shift().stop();}catch(e){}}
  const src=ctx.createBufferSource();src.buffer=b;
  const gain=ctx.createGain();gain.gain.value=a.gain||0.6;src.connect(gain).connect(effectBus);
  src.onended=()=>{const index=fx.indexOf(src);if(index>=0)fx.splice(index,1);};
  src.start();fx.push(src);
 }catch(e){}
}
globalThis.document?.addEventListener('visibilitychange',()=>{
 if(document.hidden){++generation;stop();while(fx.length){try{fx.shift().stop();}catch(e){}}}
 else planMusic();
});
