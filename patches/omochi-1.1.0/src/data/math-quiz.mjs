// Four choices use the same exact-value grading as ordinary calculation rounds.
import {gradeMath} from './math.mjs';

function label(format,[a,b,c]) {
  if (format==='mixed') return `${a} と ${b}/${c}`;
  if (format==='fraction') return `${a}/${b}`;
  if (format==='remainder') return `${a} あまり ${b}`;
  return a;
}

export function mathQuizAnswerLabel(q) {
  return label(q.canonical.format,q.canonical.values);
}

function fixedPoint(n,scale) {
  const s=String(n).padStart(scale+1,'0');
  return scale===0?s:(s.slice(0,-scale)+'.'+s.slice(-scale)).replace(/0+$/u,'').replace(/\.$/u,'');
}

export function mathQuizOptions(q,random=Math.random) {
  const {format,values}=q.canonical;
  const correct=mathQuizAnswerLabel(q);
  const wrong=[];
  const add=(...parts)=>{
    if(wrong.length>=3) return;
    const strs=parts.map(String);
    const evaluation=gradeMath(q,{format,values:strs});
    // Exclude equivalent answers and syntactically impossible formats.
    if(evaluation.code!=='incorrect') return;
    const text=label(format,strs);
    if(text!==correct && !wrong.some(x=>x.label===text)) wrong.push({id:'wrong-'+(wrong.length+1),label:text,correct:false,values:strs});
  };
  const [a,b,c]=values.map(Number);
  if(format==='remainder') {
    const d=q.divisor;
    if(b>0) add(a,0);  // forgetting the remainder
    if(b>0) add(a,b-1);
    if(b+1<d) add(a,b+1);
    if(a>0) add(a-1,b);
    add(a+1,b);
    add(a+2,b);
  } else if(format==='mixed') {
    if(b>1) add(a,b-1,c);
    if(b+1<c) add(a,b+1,c);
    if(a>1) add(a-1,b,c);
    add(a+1,b,c);
    add(a,b,c+1);
    add(a+2,b,c);
  } else if(format==='fraction') {
    if(a>1) add(a-1,b);
    if(a>=b || a+1<b) add(a+1,b);
    if(a>2) add(a-2,b);
    if(a>=b || a+2<b) add(a+2,b);
    add(a,b+1);
    if(b>2) add(a,b-1);
    add(a,b+2);
    add(a,b+3);
  } else if(format==='decimal') {
    // Use exact scaled integers; include the precision of the expression when the answer is a whole number.
    const scale=Math.max(1,...[values[0],...q.operands].map(s=>s.split('.')[1]?.length||0));
    const factor=10**scale;
    const n=Math.round(a*factor);
    for(const step of [1,-1,Math.max(2,factor/10),-Math.max(2,factor/10),2,3]) {
      if(n+step>=0) add(fixedPoint(n+step,scale));
    }
  } else {
    const step=q.unit==='int-mul'?Number(q.operands[1]):(q.unit==='int-add'||q.unit==='int-sub')&&a>=10?10:2;
    for(const delta of [1,-1,step,-step,2,3]) if(a+delta>=0) add(a+delta);
  }
  if(wrong.length!==3) throw new RangeError('Cannot build four distinct calculation choices: '+q.id);
  const choices=[{id:'correct',label:correct,correct:true,values:[...values]},...wrong];
  for(let i=choices.length-1;i>0;i--) {
    const r=random();
    if(!(r>=0&&r<1)) throw new RangeError('random must produce values in [0,1)');
    const j=Math.floor(r*(i+1));
    [choices[i],choices[j]]=[choices[j],choices[i]];
  }
  return choices;
}
