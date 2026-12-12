import {flagFromId,FLAGS_ID,FLAGS_COUNT,FLAGS_SCOPE} from '../data/flags.mjs?v=1.2.7';
import {MATH_FORMATS,MATH_UNITS} from '../data/math.mjs';
import {SHARK_STARTER_SCOPE,SHARK_STARTER_COUNT,SHARK_PICTURE_COUNT,sharkLevels,sharkStarterPool,sharkLevelFromScope} from '../data/shark-picture.mjs?v=1.2.4';
import {rankList,recordKey,resultRule,score10} from '../core/model.mjs';
export const BACKUP_ID='djnaoyaman.keyboardinuts';
export const DB_NAME=BACKUP_ID+'.state';
const FORMAT=1,STORE='game',STATE='current';
const kinds=new Set(['mom','dad']);
const identifier=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const initial=()=>({app:BACKUP_ID,format:FORMAT,profileId:crypto.randomUUID(),runs:[],rights:[],tickets:[],settings:{input:'roma',script:'hiragana',reduced:false,bgm:0.34,sfx:0.4},active:null,actives:[]});
const checked=(ok,msg='このバックアップは読み込めません。')=>{if(!ok)throw new TypeError(msg);};
const waitOpen=()=>{
 return new Promise((res,rej)=>{
  const req=indexedDB.open(DB_NAME,1);
  req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE);};
  req.onerror=()=>rej(req.error);
  req.onblocked=()=>rej(new Error('ほかのタブを閉じてから、もう一度ひらいてください。'));
  req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();res(req.result);};
 });
};
const courses=Object.freeze({pref:47,math:20,kanji:50,fish:10,bug:10,bird:10,plant:10,birdpic:10});
const sharkRow=r=>r.course==='sharkpic';
const quickShark=r=>sharkRow(r)&&r.scope===SHARK_STARTER_SCOPE;
const questionCountFor=r=>r.course===FLAGS_ID?(r.scope===FLAGS_SCOPE?FLAGS_COUNT:null):sharkRow(r)?(quickShark(r)?SHARK_STARTER_COUNT:sharkLevelFromScope(r.scope)?SHARK_PICTURE_COUNT:null):Object.hasOwn(courses,r.course)?courses[r.course]:null;
const fullSharkArt=new Map(sharkLevels.map(l=>[l.scope,new Map(l.pool.map(q=>[q.id,q.picture]))]));
const quickSharkArt=new Map(sharkStarterPool.map(q=>[q.id,q.picture]));
const validFormat=x=>typeof x==='string'&&Object.hasOwn(MATH_FORMATS,x);
const validUnit=x=>MATH_UNITS.some(u=>u.id===x);
const positive=(x)=>Number.isSafeInteger(x)&&x>0;
const nonnegative=(x)=>Number.isSafeInteger(x)&&x>=0;
const isTimestamp=x=>positive(x)&&x<=8640000000000000;
const suitsCourse=r=>typeof r.course==='string'&&questionCountFor(r)!==null&&(['normal','practice'].includes(r.mode))&&(!quickShark(r)||r.mode==='practice')&&(r.course==='math'?r.input==='number':['roma','jis'].includes(r.input));
const string=(v,max=256)=>typeof v==='string'&&v.length<=max;
const activeQuestionsOK=a=>a.questions.length===questionCountFor(a)&&(!(sharkRow(a)||a.course===FLAGS_ID)||new Set(a.questions.map(q=>q?.id)).size===a.questions.length)&&a.questions.every(q=>{
 if(!q||!string(q.id,128)||!positive(q.answerChars)||q.answerChars>100)return false;
 if(a.course==='math')return string(q.display)&&validFormat(q.defaultFormat)&&Array.isArray(q.formats)&&q.formats.length<=5&&q.formats.includes(q.defaultFormat)&&q.formats.every(validFormat)&&q.canonical?.format===q.defaultFormat&&Array.isArray(q.canonical.values)&&MATH_FORMATS[q.defaultFormat].fields.length===q.canonical.values.length&&q.canonical.values.every(x=>typeof x==='string'&&/^[0-9]+(?:[.][0-9]+)?$/.test(x));
 if(a.course==='birdpic'&&(!/^birds-omochi\/[a-z0-9-]+\.webp$/.test(q.picture)||!string(q.displayName,80)))return false;
 if(a.course==='sharkpic'&&((quickShark(a)?quickSharkArt:fullSharkArt.get(a.scope))?.get(q.id)!==q.picture||!string(q.displayName,80)))return false;
 if(a.course===FLAGS_ID){const original=flagFromId(q.id);if(!original||q.picture!==original.picture||q.answer!==original.answer||q.displayName!==original.displayName||q.answerChars!==original.answerChars)return false;}
 if(a.course==='pref'&&!/^maps\/shape-(0[1-9]|[1-3][0-9]|4[0-7])\.svg$/.test(q.shape))return false;
 return (a.course==='pref'||string(q.display))&&typeof q.answer==='string'&&/^[ぁ-ゖー]+$/u.test(q.answer)&&Array.isArray(q.alternatives)&&q.alternatives.every(x=>typeof x==='string'&&/^[ぁ-ゖー]+$/u.test(x));
});
const activeOK=a=>a&&identifier(a.id)&&suitsCourse(a)&&Array.isArray(a.questions)&&nonnegative(a.index)&&a.index<a.questions.length&&nonnegative(a.prior)&&nonnegative(a.errors)&&Array.isArray(a.wrongQuestions)&&typeof a.usedHint==='boolean'&&['hiragana','katakana'].includes(a.script)&&activeQuestionsOK(a);
const settingsOK=s=>s&&['roma','jis'].includes(s.input)&&['hiragana','katakana'].includes(s.script)&&typeof s.reduced==='boolean'&&['bgm','sfx'].every(k=>s[k]===undefined||typeof s[k]==='number'&&Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1)&&['keyEffects','muteMusic','muteEffects','seenIntro'].every(k=>s[k]===undefined||typeof s[k]==='boolean')&&['bgmIsland','bgmPlay'].every(k=>s[k]===undefined||typeof s[k]==='string'&&/^bgm-(0[1-9]|1[0-3])$/.test(s[k]))&&(s.mathUnits===undefined||Array.isArray(s.mathUnits)&&s.mathUnits.length<=12&&s.mathUnits.every(validUnit)&&new Set(s.mathUnits).size===s.mathUnits.length);

function normalizeActives(o){
 if(!Array.isArray(o.actives))o.actives=o.active?[o.active]:[];
 o.active=o.actives[0]||null;
 return o;
}
const schema=(o)=>{
 checked(o?.app===BACKUP_ID&&o.format===FORMAT&&identifier(o.profileId));
 checked(Array.isArray(o.runs)&&Array.isArray(o.rights)&&Array.isArray(o.tickets)&&settingsOK(o.settings));
 for(const r of o.runs)checked(identifier(r.id)&&suitsCourse(r)&&positive(r.rank)&&r.questionCount===questionCountFor(r)&&nonnegative(r.firstCorrect)&&r.firstCorrect<=r.questionCount&&Number.isSafeInteger(r.score)&&r.score>=0&&Number.isSafeInteger(r.elapsed)&&r.elapsed>0&&isTimestamp(r.finishedAt)&&typeof r.course==='string'&&typeof r.input==='string'&&typeof r.scope==='string'&&typeof r.difficulty==='string'&&typeof r.ruleVersion==='string'&&Array.isArray(r.problemIds));
 for(const r of o.rights)checked(identifier(r.playId)&&typeof r.claimed==='boolean'&&o.runs.some(x=>x.id===r.playId&&x.mode==='normal'));
 for(const t of o.tickets)checked(identifier(t.id)&&t.id===t.playId&&kinds.has(t.kind)&&isTimestamp(t.createdAt)&&(t.usedAt===null||isTimestamp(t.usedAt))&&o.rights.some(x=>x.playId===t.playId&&x.claimed));
 for(const x of [o.runs.map(r=>r.id),o.rights.map(r=>r.playId),o.tickets.map(t=>t.id)])checked(new Set(x).size===x.length);
 checked(o.rights.every(r=>!r.claimed||o.tickets.some(t=>t.playId===r.playId)));
 checked(o.active===null||activeOK(o.active));
 checked(o.actives===undefined||(Array.isArray(o.actives)&&o.actives.every(activeOK)&&new Set(o.actives.map(a=>a.id)).size===o.actives.length));
 return normalizeActives(o);
};
function readValidated(s) {
 const o=typeof s==='string'?JSON.parse(s):structuredClone(s);
 return schema(o);
}
export async function store(){
 if(!globalThis.indexedDB)throw new Error('このブラウザーでは記録を保存できません。');
 const db=await waitOpen();
 const edit=fn=>new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite'),os=tx.objectStore(STORE);let value,thrown;
  tx.oncomplete=()=>resolve(value);
  tx.onerror=e=>{if(!thrown)thrown=e.target.error;};
  tx.onabort=()=>reject(thrown||tx.error||new Error('保存できませんでした。'));
  const read=os.get(STATE);
  read.onsuccess=()=>{
   try{
    const state=read.result||initial();
    checked(state.app===BACKUP_ID&&state.format===FORMAT,'保存形式が新しいため、データを変更しませんでした。');
    normalizeActives(state);
    const result=fn(state);
    const next=result?.next||state;
    value=structuredClone(result?.value??next);
    if(result?.write!==false||!read.result)os.put(next,STATE);
   }catch(e){thrown=e;tx.abort();}
  };
 });
 const read=()=>edit(()=>({write:false}));
 const putSettings=patch=>edit(s=>{const next={...s.settings,...patch};checked(settingsOK(next),'設定が正しくありません。');s.settings=next;return {value:s.settings};});
 const saveActive=(a)=>edit(s=>{
  if(a&&s.runs.some(r=>r.id===a.id))return {value:null,write:false};
  if(!activeOK(a))throw new TypeError('途中の記録が不正です。');
  const before=s.actives.find(x=>x.id===a.id);
  const usedHint=a.usedHint||before?.usedHint||false;
  const mode=usedHint||a.mode==='practice'||before?.mode==='practice'?'practice':'normal';
  const farthest=before&&before.index>a.index?before:a;
  const entry={...farthest,usedHint,mode,practiceReason:before?.practiceReason||a.practiceReason,updatedAt:Date.now()};
  s.actives=[entry,...s.actives.filter(x=>x.id!==a.id)];normalizeActives(s);return {value:s.active};
 });
 const finishInState=(s,r)=>{
  if(!r||!identifier(r.id))throw new TypeError('結果ファイルの回を確認できません。');
  const same=s.runs.find(x=>x.id===r.id);
  if(same)return {value:same,write:false};
  const active=s.actives.find(a=>a.id===r.id);
  if(quickShark(r)||active?.mode==='practice'||active?.usedHint||r.usedHint)r={...r,mode:'practice',practiceReason:active?.practiceReason||r.practiceReason};
  const peers=s.runs.filter(x=>recordKey(x)===recordKey(r));
  const previous=peers.length?Math.max(...peers.map(p=>p.score)):null;
  const feedback=resultRule({mode:r.mode,previous,score:r.score});
  const saved={...r,...feedback,previous,rank:rankList([...peers,r]).find(p=>p.id===r.id).rank};
  s.runs.push(saved);
  if(saved.right)s.rights.push({playId:saved.id,claimed:false});
  s.actives=s.actives.filter(a=>a.id!==saved.id);normalizeActives(s);
  return {value:saved};
 };
 const complete=(r)=>edit(s=>finishInState(s,r));
 const exportRecovery=(r,profileId)=>JSON.stringify({app:BACKUP_ID,format:FORMAT,type:'pending-result',profileId,run:r},null,2);
 const recover=(payload)=>edit(s=>{
  checked(payload?.app===BACKUP_ID&&payload.format===FORMAT&&payload.type==='pending-result'&&s.profileId===payload.profileId,'このプロフィールの結果ファイルではありません。');
  const r=payload.run;
  checked(r&&identifier(r.id)&&['normal','practice'].includes(r.mode)&&typeof r.usedHint==='boolean','結果が読み込めません。');
  const existing=s.runs.find(x=>x.id===r.id);
  if(existing)return {value:{added:0,recovered:existing},write:false};
  const a=s.actives.find(x=>x.id===r.id);
  checked(a&&activeOK(a)&&a.index===a.questions.length-1,'この結果に対応する最後の途中記録が見つかりません。別の記録は変更していません。');
  const benchmark=a.questions.reduce((z,q)=>z+q.answerChars,0);
  const ids=a.questions.map(q=>q.id);
  checked(positive(r.elapsed)&&r.elapsed>=Math.max(1,a.prior)&&r.benchmark===benchmark&&r.score===score10(benchmark,r.elapsed)&&r.questionCount===ids.length&&Array.isArray(r.problemIds)&&JSON.stringify(r.problemIds)===JSON.stringify(ids)&&nonnegative(r.firstCorrect)&&r.firstCorrect<=ids.length&&nonnegative(r.errors)&&isTimestamp(r.finishedAt),'結果ファイルと途中記録が一致しません。');
  // Rank and eligibility are recalculated against the current state; never import them from a pending result.
  const saved=finishInState(s,{id:a.id,course:a.course,scope:a.scope,difficulty:a.difficulty,input:a.input,script:a.script,ruleVersion:a.ruleVersion,dataVersion:a.dataVersion,mode:a.mode==='practice'||r.mode==='practice'||a.usedHint||r.usedHint?'practice':'normal',problemIds:ids,benchmark,elapsed:r.elapsed,finishedAt:r.finishedAt,score:r.score,questionCount:ids.length,firstCorrect:r.firstCorrect,errors:r.errors,usedHint:a.usedHint||r.usedHint,practiceReason:a.practiceReason,finalExplanation:a.questions.at(-1)?.picture?a.questions.at(-1).displayName+'：'+(a.questions.at(-1).explanation||''):(a.questions.at(-1)?.explanation||'')});
  return {value:{added:1,recovered:saved.value}};
 });
 const claim=(id,kind,at=Date.now())=>edit(s=>{
  if(!kinds.has(kind))throw new TypeError('Invalid ticket kind');
  const right=s.rights.find(x=>x.playId===id);
  if(!right)return {value:{status:'not-eligible'},write:false};
  const t=s.tickets.find(x=>x.playId===id);
  if(t||right.claimed)return {value:{status:'already-claimed',ticket:t},write:false};
  const run=s.runs.find(x=>x.id===id);
  const ticket={id,playId:id,kind,course:run?.course,createdAt:at,usedAt:null};
  right.claimed=true;s.tickets.push(ticket);return {value:{status:'claimed',ticket}};
 });
 const use=(id,at=Date.now())=>edit(s=>{
  const ticket=s.tickets.find(x=>x.id===id);
  if(!ticket||ticket.usedAt!==null)return {value:{status:'not-available'},write:false};
  ticket.usedAt=at;return {value:{status:'used',ticket}};
 });
 const exportData=async()=>{const state=await read();return JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2);};
 const restore=(payload)=>{
  const parsed=typeof payload==='string'?JSON.parse(payload):structuredClone(payload);
  if(parsed?.type==='pending-result')return recover(parsed);
  const inData=readValidated(parsed);
  return edit(s=>{
   const empty=s.runs.length===0&&s.tickets.length===0&&s.rights.length===0&&!s.active;
   checked(s.profileId===inData.profileId||empty,'別のプロフィールのバックアップです。今の記録は変更していません。');
   if(empty&&s.profileId!==inData.profileId)return {next:inData,value:{added:inData.runs.length,merged:false}};
   let added=0;
   for(const p of inData.runs)if(!s.runs.some(r=>r.id===p.id)){s.runs.push(p);added++;}
   for(const r of inData.rights){const item=s.rights.find(x=>x.playId===r.playId);if(!item)s.rights.push(r);else item.claimed||=r.claimed;}
   for(const t of inData.tickets){const item=s.tickets.find(x=>x.id===t.id);if(!item)s.tickets.push(t);else if(item.usedAt===null&&t.usedAt!==null)item.usedAt=t.usedAt;}
   for(const a of inData.actives)if(!s.actives.some(x=>x.id===a.id)&&!s.runs.some(x=>x.id===a.id))s.actives.push({...a,mode:'practice'});
   normalizeActives(s);
   schema(s);return {value:{added,merged:true}};
  });
 };
 return {read,putSettings,saveActive,complete,claim,use,exportData,exportRecovery,restore,close:()=>db.close()};
}
