// Derive the grade from the rounds already kept in this profile.
export const GRADES=Object.freeze(Array.from({length:31},(_,step)=>Object.freeze({
 label:step===30?'初段':(30-step)+'級',
 minScore:step*40
})));
export function gradeForRun(run){
 if(!Number.isSafeInteger(run?.score)||run.score<0||!Number.isSafeInteger(run.questionCount)||run.questionCount<1||
    !Number.isSafeInteger(run.firstCorrect)||run.firstCorrect<0||run.firstCorrect>run.questionCount)return null;
 // The speed is already in tenths; the displayed value and thresholds use the same rounding.
 const points=Math.floor(run.score*run.firstCorrect/run.questionCount);
 const step=Math.min(30,Math.floor(points/40));
 return {step,label:GRADES[step].label,points,next:GRADES[step+1]??null};
}
export function bestGrade(runs,excludeId=null){
 let best=null;
 for(const run of runs??[]){
  if(run.mode!=='normal'||run.usedHint||run.id===excludeId)continue;
  const g=gradeForRun(run);
  if(g&&(!best||g.points>best.points))best=g;
 }
 return best;
}
