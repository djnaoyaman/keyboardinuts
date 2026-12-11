export const RULE_VERSION='readings-v1';
export const LEVEL_TARGET=600;
export const nfcReading=s=>String(s).normalize('NFKC').normalize('NFC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
export const isReading=s=>/^[ぁ-ゖー]+$/u.test(nfcReading(s));
export const countReading=s=>[...nfcReading(s)].length;
export const kanaDisplay=(s,script='hiragana')=>script==='katakana'?nfcReading(s).replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)):nfcReading(s);
export function checkReading(candidate,q){
 const x=nfcReading(candidate);
 if(!x)return {ok:false,error:'empty'};
 if(!isReading(x))return {ok:false,error:'format'};
 return [q.answer,...q.alternatives].map(nfcReading).includes(x)?{ok:true}:{ok:false,error:'wrong'};
}
export function score10(chars,milliseconds){
 if(!Number.isSafeInteger(chars)||chars<1||!Number.isSafeInteger(milliseconds)||milliseconds<1)throw new RangeError('Invalid score inputs');
 return Math.floor(600000*chars/milliseconds);
}
export const showScore=x=>(x/10).toFixed(1);
export const ticketTarget=previous=>Math.max(LEVEL_TARGET,Number.isSafeInteger(previous)?previous:0)+1;
export function resultRule({mode,previous,score}){
 const normal=mode==='normal',hasPrevious=Number.isSafeInteger(previous);
 return {newBest:normal&&(!hasPrevious||score>previous), right:normal&&score>=ticketTarget(previous)};
}
export function recordKey(p){return JSON.stringify([p.course,p.input,p.scope,p.difficulty,p.ruleVersion,p.mode]);}
export function draw(pool,count,random=Math.random){
 if(!Number.isSafeInteger(count)||count<1)throw new RangeError('Invalid count');
 const a=[...pool],ids=new Set(),readings=new Set(),out=[];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 for(const q of a){
  const aliases=new Set([q.answer,...q.alternatives].map(nfcReading));
  if(ids.has(q.id)||[...aliases].some(x=>readings.has(x)))continue;
  ids.add(q.id);for(const x of aliases)readings.add(x);out.push(q);
  if(out.length===count)return out;
 }
 throw new RangeError('問題が不足しています。挑戦は始まりません。');
}
export const rankList=rows=>[...rows].sort((a,b)=>b.score-a.score||a.elapsed-b.elapsed||a.finishedAt-b.finishedAt||a.id.localeCompare(b.id)).map((x,i,a)=>({...x,rank:a.findIndex(y=>y.score===x.score)+1}));
