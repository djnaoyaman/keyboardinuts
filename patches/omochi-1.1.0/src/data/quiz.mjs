import {mathQuizOptions,mathQuizAnswerLabel} from './math-quiz.mjs';
import {drawKanji50} from './kanji-draw.mjs';
import {schoolKanjiPool} from './kanji-school.mjs';
export const QUIZ_LIMIT=10;
function draw(values,count,random){
 const list=[...values];
 for(let i=list.length-1;i>0;i--){
  const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw RangeError('抽選値が範囲外です。');
  const j=Math.floor(n*(i+1));[list[i],list[j]]=[list[j],list[i]];
 }
 return list.slice(0,count);
}
const normal=text=>String(text).normalize('NFKC').normalize('NFC').trim().replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96));
export const quizLabel=(q,course,scriptFn=x=>x)=>course==='pref'?q.name:(q.picture?q.displayName:scriptFn(q.answer));
const length=s=>[...s].length;
function namedChoices(q,pool,course,scriptFn,random){
 const label=quizLabel(q,course,scriptFn);
 const excluded=new Set([label,q.answer,...(q.alternatives??[])].filter(Boolean).map(normal));
 const options=draw(pool,pool.length,random).filter(o=>o.id!==q.id&&o.answer&&quizLabel(o,course,scriptFn)&&!excluded.has(normal(quizLabel(o,course,scriptFn)))&&!excluded.has(normal(o.answer)));
 const weight=o=>Math.abs(length(quizLabel(o,course,scriptFn))-length(label))+((course==='pref'||course==='flagpic')&&q.region!==o.region?2:0);
 options.sort((a,b)=>weight(a)-weight(b));
 const distractors=[],seen=new Set(excluded);
 for(const o of options){const name=quizLabel(o,course,scriptFn),key=normal(name);if(seen.has(key))continue;seen.add(key);distractors.push({id:o.id,label:name,correct:false});if(distractors.length===3)break;}
 if(distractors.length!==3)throw new Error('4択にできる名前が足りません。');
 return draw([{id:q.id,label,correct:true},...distractors],4,random);
}
export function buildQuizDeck({course,pool,scriptFn=x=>x,random=Math.random}){
 if(pool.length<4&&course!=='kanji')return [];
 const questions=course==='kanji'?drawKanji50(schoolKanjiPool(pool),random):draw(pool,Math.min(pool.length,QUIZ_LIMIT),random);
 // Kanji uses the same balanced, random 50-question round as typing, never a second sample of ten.
 const distractorPool=course==='kanji'?questions:pool;
 return questions.map(q=>{
  const choices=course==='math'?mathQuizOptions(q,random):namedChoices(q,distractorPool,course,scriptFn,random);
  return {question:q,choices,correctLabel:course==='math'?mathQuizAnswerLabel(q):quizLabel(q,course,scriptFn)};
 });
}
export function remixQuiz(items,random=Math.random){return draw(items,items.length,random).map(a=>({...a,choices:draw(a.choices,4,random)}));}
