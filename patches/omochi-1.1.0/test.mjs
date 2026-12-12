import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]??'_site');
const src=path=>import(pathToFileURL(resolve(root,path)).href);
const {birdPicturePool,BIRD_PICTURE_COUNT,BIRD_PICTURE_ID,BIRD_GUIDE}=await src('src/data/bird-picture.mjs');
const {countReading,checkReading,draw,isReading}=await src('src/core/model.mjs');
const credits=JSON.parse(readFileSync(resolve(root,'assets/birds-omochi/credits.json'),'utf8'));
assert.equal(BIRD_PICTURE_COUNT,10);
assert.equal(credits.guide,BIRD_GUIDE);
assert.equal(credits.birds.length,36);
assert.equal(birdPicturePool.length,36);
assert.equal(new Set(birdPicturePool.map(x=>x.id)).size,36);
assert.equal(new Set(birdPicturePool.map(x=>x.answer)).size,36);
let seed=20261212;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const reachable=new Set();
for(let i=0;i<100;i++){const ids=draw(birdPicturePool,10,random).map(x=>x.id);assert.equal(new Set(ids).size,10);for(const id of ids)reachable.add(id);}
assert.equal(reachable.size,36);
const gloster=birdPicturePool.find(q=>q.id==='omochi-gloster-canary');
const {romanResolve}=await src('src/input/reading.mjs');
assert.equal(romanResolve('gurosuta-kanaria',{finish:true}).kana,gloster.answer);
assert.equal(checkReading('かなりあ',gloster).ok,false);
for(const q of birdPicturePool){
 const c=credits.birds.find(x=>q.id==='omochi-'+x.id);
 assert(c);
 assert.equal(c.name,q.displayName);assert.equal(c.picture,q.picture);
 assert(!/カラス科|タカ科|ハヤブサ科|フクロウ科|メンフクロウ科|ミサゴ科|サギ科/.test(c.family));
 assert(c.artUrl.startsWith('https://djnaoyaman.github.io/buncho-ureshi/game-art/'));
 assert.equal(q.course,BIRD_PICTURE_ID);
 assert.equal(q.answerChars,countReading(q.answer));
 assert(isReading(q.answer));
 assert.equal(checkReading(q.answer,q).ok,true);
 for(const alt of q.alternatives){assert(isReading(alt));assert.equal(checkReading(alt,q).ok,true);}
 assert(!q.alt.includes(q.displayName));assert(!q.alt.includes(q.answer));
 const bytes=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
}
console.log('36 source illustrations, readings, hashes and 100 unique 10-question samples checked.');

const {sharkPicturePool,sharkStarterPool,sharkMediumPool,sharkAdvancedPool,sharkLevels,SHARK_MEDIUM_SCOPE,SHARK_ADVANCED_SCOPE,SHARK_PICTURE_ID,SHARK_PICTURE_COUNT,SHARK_PICTURE_SCOPE,SHARK_STARTER_SCOPE}=await src('src/data/shark-picture.mjs');
const {resultRule,recordKey}=await src('src/core/model.mjs');
const sharkArt=JSON.parse(readFileSync(resolve(root,'assets/sharks/credits.json'),'utf8')).items;
assert.equal(SHARK_PICTURE_COUNT,10);
assert.equal(sharkStarterPool.length,3);
assert(sharkStarterPool.every(q=>q.scope===SHARK_STARTER_SCOPE));
assert.deepEqual(sharkStarterPool.map(q=>q.id),sharkPicturePool.slice(0,3).map(q=>q.id));
assert.equal(new Set(sharkPicturePool.map(x=>x.answer)).size,10);
assert.equal(new Set(sharkPicturePool.map(x=>x.id)).size,10);
assert.equal(sharkArt.length,30);
const roman=['jinbeezame','hohojirozame','akashumokuzame','nokogirizame','itachizame','megamausuzame','rabuka','mitsukurizame','ubazame','nekozame'];
for(const [i,q] of sharkPicturePool.entries()){
 const c=sharkArt[i],bytes=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(q.course,SHARK_PICTURE_ID);
 assert.equal(q.scope,SHARK_PICTURE_SCOPE);
 assert.equal(c.name,q.displayName);
 assert.equal(q.answerChars,countReading(q.answer));
 assert.equal(romanResolve(roman[i],{finish:true}).kana,q.answer);
 assert.equal(checkReading(q.answer,q).ok,true);
 assert.equal(checkReading(sharkPicturePool[(i+1)%10].answer,q).ok,false);
 assert(!q.alt.includes(q.displayName)&&!q.alt.includes(q.answer));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
}
for(let i=0;i<100;i++){assert.equal(new Set(draw(sharkPicturePool,10,random).map(q=>q.id)).size,10);assert.equal(new Set(draw(sharkStarterPool,3,random).map(q=>q.id)).size,3);}
assert.equal(resultRule({mode:'practice',previous:null,score:99999}).right,false);
const game=readFileSync(resolve(root,'src/ui/game.mjs'),'utf8');
assert(game.includes("if(quick&&sharkCourse())mode='practice';"));
assert(game.includes("SHARK_PICTURE_ID,'サメの絵あて'"));
const newStorage=readFileSync(resolve(root,'src/storage/store.mjs'),'utf8');
assert(newStorage.includes("r.questionCount===questionCountFor(r)"));
assert(newStorage.includes("SHARK_STARTER_COUNT:sharkLevelFromScope(r.scope)?SHARK_PICTURE_COUNT"));
assert(newStorage.includes("if(quickShark(r)||active?.mode"));
assert.equal(resultRule({mode:'normal',previous:null,score:99999}).right,true);
console.log('10 shark images, exact romaji, two compatible round lengths, no duplicate questions and separate ticket rules checked.');

assert.deepEqual(sharkLevels.map(l=>l.id),['beginner','intermediate','advanced']);
assert.equal(sharkMediumPool.length,10);
assert.equal(new Set([...sharkPicturePool,...sharkMediumPool].map(q=>q.id)).size,20);
const medRoman=['shirowani','aozame','yoshikirizame','oomejirozame','torafuzame','nishiondenzame','maonaga','tsumaguro','nemuribuka','remonzame'];
for(const [i,q] of sharkMediumPool.entries()){
 const c=sharkArt[i+10],b=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(q.scope,SHARK_MEDIUM_SCOPE);
 assert.equal(q.course,SHARK_PICTURE_ID);
 assert.equal(c.name,q.displayName);
 assert.equal('shark-'+c.id,q.id);
 assert(/^https:\/\//.test(c.identificationSource));
 assert.equal(romanResolve(medRoman[i],{finish:true}).kana,q.answer);
 assert.equal(checkReading(q.answer,q).ok,true);
 assert.equal(checkReading(sharkMediumPool[(i+1)%10].answer,q).ok,false);
 assert(!q.alt.includes(q.displayName)&&!q.alt.includes(q.answer));
 assert.equal(b.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);
}
for(let i=0;i<100;i++){assert.equal(new Set(draw(sharkMediumPool,10,random).map(q=>q.id)).size,10);}
assert.notEqual(recordKey({...sharkMediumPool[0],input:'roma',mode:'normal'}),recordKey({...sharkPicturePool[0],input:'roma',mode:'normal'}));
assert(newStorage.includes('fullSharkArt.get(a.scope)'));
assert(game.includes("query.get('level')"));
const ogp=readFileSync(resolve(root,'index.html'),'utf8');
assert(ogp.includes('property="og:image"')&&ogp.includes('src/ui/game.mjs?v=1.2.18'));
console.log('Intermediate 10 validated; scope rankings stay separate and OGP preserved.');

const {buildQuizDeck,remixQuiz}=await src('src/data/quiz.mjs');
const {prefectures}=await src('src/data/prefectures.mjs');
const {fish}=await src('src/data/first-fish.mjs');
const {glossaryCandidate}=await src('src/data/glossary.mjs');
const {drawKanji50,kanjiQuota}=await src('src/data/kanji-draw.mjs');
const {kanjiBank}=await src('src/data/kanji-bank.mjs');
const {officialSchoolGrades,schoolKanjiPool,schoolScopeText,schoolQuestionContext,SCHOOL_KANJI_COUNT}=await src('src/data/kanji-school.mjs');
assert.equal(SCHOOL_KANJI_COUNT,642);
assert.deepEqual(officialSchoolGrades.map(g=>g.length),[80,160,200,202]);
const schoolBank=schoolKanjiPool();
for(let grade=1;grade<=4;grade++){
 assert.deepEqual(new Set(schoolBank.filter(q=>q.grade===grade).map(q=>q.target)),new Set(officialSchoolGrades[grade-1]));
}
assert(schoolScopeText('埼玉と長崎'));
assert(!schoolScopeText('雨が降る'));
assert(kanjiBank.find(q=>q.id==='kanji-96e8').context.includes('降'));
assert.equal(schoolQuestionContext(kanjiBank.find(q=>q.id==='kanji-96e8')),'雨の日に、頭の上に広げるもの。');
assert.throws(()=>schoolKanjiPool([{...kanjiBank[0],display:'一億円を貯める'},...kanjiBank.slice(1)]),RangeError);
assert.throws(()=>schoolKanjiPool(kanjiBank.slice(0,641)),RangeError);
const kanjiReachable=new Set();
const quota=(jobs)=>kanjiQuota.map(([g,l,d,n])=>jobs.filter(q=>q.grade===g&&q.lengthBand===l&&q.difficulty===d).length);
for(let i=0;i<360;i++){
 const pick=drawKanji50(schoolBank,random);
 assert.equal(pick.length,50);
 assert.equal(new Set(pick.map(q=>q.id)).size,50);
 assert.deepEqual(quota(pick),kanjiQuota.map(q=>q[3]));
 for(const q of pick)kanjiReachable.add(q.id);
}
assert.equal(kanjiReachable.size,642);
const fiftyA=buildQuizDeck({course:'kanji',pool:kanjiBank,random});
const fiftyB=buildQuizDeck({course:'kanji',pool:kanjiBank,random});
assert.notDeepEqual(fiftyA.map(x=>x.question.id),fiftyB.map(x=>x.question.id));
assert(game.includes("button('quiz-start',quiz.course==='kanji'?'新しい50問':'新しい10問')"));
assert.deepEqual(quota(fiftyA.map(x=>x.question)),kanjiQuota.map(q=>q[3]));
console.log('Kanji: 642 official grade targets, complete seeded reachability, grade-balanced random 50 with no repeats, hints in scope.');
const {createMathRound,MATH_UNITS,gradeMath}=await src('src/data/math.mjs');
const {kanaDisplay}=await src('src/core/model.mjs');
const {flagsPool,FLAGS_ID,FLAGS_COUNT,FLAGS_SCOPE,flagFromId}=await src('src/data/flags.mjs');
const qp={flagpic:flagsPool,pref:prefectures,math:createMathRound(MATH_UNITS.map(u=>u.id)).questions,kanji:kanjiBank,fish,bug:glossaryCandidate.filter(x=>x.course==='bug'),bird:glossaryCandidate.filter(x=>x.course==='bird'),plant:glossaryCandidate.filter(x=>x.course==='plant'),birdpic:birdPicturePool,sharkpic:sharkPicturePool};
for(const [course,pool] of Object.entries(qp)){
 const picked=new Set();
 for(let i=0;i<100;i++){
  const deck=buildQuizDeck({course,pool,scriptFn:v=>kanaDisplay(v,i%2?'katakana':'hiragana'),random});
  const count=course==='kanji'?50:10;
  assert.equal(deck.length,count);
  assert.equal(new Set(deck.map(x=>x.question.id)).size,count);
  assert.deepEqual(new Set(remixQuiz(deck.slice(0,2),random).map(x=>x.question.id)),new Set(deck.slice(0,2).map(x=>x.question.id)));
  for(const {question:q,choices,correctLabel} of deck){
   if(course==='kanji')assert(choices.every(x=>schoolScopeText(x.label))&&schoolScopeText(q.display)&&schoolScopeText(q.context));
   picked.add(q.id);assert.equal(choices.length,4);assert.equal(new Set(choices.map(x=>x.label)).size,4);assert.equal(new Set(choices.map(x=>x.id)).size,4);
   assert.deepEqual(choices.filter(x=>x.correct).map(x=>x.label),[correctLabel]);
   if(course!=='math')assert.deepEqual(choices.filter(x=>x.correct).map(x=>x.id),[q.id]);
   else assert(choices.every(x=>gradeMath(q,{format:q.canonical.format,values:x.values}).ok===x.correct));
  }
 }
 if(course!=='kanji')assert.equal(picked.size,pool.length,course);
}
assert.equal(buildQuizDeck({course:'sharkpic',pool:sharkMediumPool,random}).length,10);
console.log('All ten quiz courses, complete source pool coverage, distinct questions and choices, correct options and review subsets checked.');

assert.equal(sharkAdvancedPool.length,10);
assert.equal(new Set([...sharkPicturePool,...sharkMediumPool,...sharkAdvancedPool].map(q=>q.id)).size,30);
const advRoman=['inuzame','dochizame','hoshizame','kasuzame','oose','nanukazame','kagurazame','mejirozame','yogore','darumazame'];
for(const [i,q] of sharkAdvancedPool.entries()){
 const c=sharkArt[i+20],b=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(q.scope,SHARK_ADVANCED_SCOPE);
 assert.equal(q.course,SHARK_PICTURE_ID);
 assert.equal(c.name,q.displayName);
 assert.equal('shark-'+c.id,q.id);
 assert.equal(romanResolve(advRoman[i],{finish:true}).kana,q.answer);
 assert.equal(checkReading(q.answer,q).ok,true);
 for(const alt of q.alternatives){assert(isReading(alt));assert.equal(checkReading(alt,q).ok,true);}
 assert.equal(checkReading(sharkAdvancedPool[(i+1)%10].answer,q).ok,false);
 assert(!q.alt.includes(q.displayName)&&!q.alt.includes(q.answer));
 assert.equal(b.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);
}
assert.equal(checkReading('やじぶか',sharkAdvancedPool[7]).ok,true);
for(let i=0;i<100;i++){assert.equal(new Set(draw(sharkAdvancedPool,10,random).map(q=>q.id)).size,10);}
assert.notEqual(recordKey({...sharkMediumPool[0],input:'roma',mode:'normal'}),recordKey({...sharkAdvancedPool[0],input:'roma',mode:'normal'}));
console.log('Advanced 10 validated; 30 unique sharks and three scoped score pools.');

assert.equal(buildQuizDeck({course:'sharkpic',pool:sharkAdvancedPool,random}).length,10);

const fxManifest=JSON.parse(readFileSync(resolve(root,'assets/audio/manifest.json'),'utf8'));
const retry=fxManifest.assets.find(a=>a.id==='sfx-quiz-retry');
assert(retry&&retry.kind==='sfx'&&retry.durationSeconds===0.23&&retry.src.endsWith('sfx-quiz-buzzer.wav')&&retry.peakDbfs<-12);
const pcm=readFileSync(resolve(root,retry.src));
assert.equal(pcm.toString('ascii',0,4),'RIFF');
assert.equal(pcm.toString('ascii',8,12),'WAVE');
assert.equal(pcm.readUInt16LE(22),1);
assert.equal(pcm.readUInt32LE(24),24000);
assert.equal(pcm.readUInt16LE(34),16);
assert.equal(pcm.readUInt32LE(40),retry.frames*2);
assert.equal(pcm.length,retry.bytes);
assert.equal(pcm.readInt16LE(44),0);
const pulseData=i=>pcm.readInt16LE(44+2*i);
const pulseIntervals=[[0,2040],[3120,5160]];
for(const [left,right] of pulseIntervals){
 assert(Array.from({length:right-left},(_,i)=>Math.abs(pulseData(left+i))).some(n=>n>4000));
}
assert(Array.from({length:1080},(_,i)=>pulseData(2040+i)).every(n=>n===0));
assert(Array.from({length:360},(_,i)=>pulseData(5160+i)).every(n=>n===0));
assert(Math.abs(pcm.readInt16LE(pcm.length-2))<2);
assert.equal(createHash('sha256').update(pcm).digest('hex'),retry.sha256);
const chooseSrc=game.split('function chooseQuiz(i){')[1].split('function nextQuiz(){')[0];
assert(chooseSrc.indexOf("quiz.chosen!==null")<chooseSrc.indexOf("sfx("));
assert.equal(chooseSrc.match(/sfx\(/g).length,1);
assert(chooseSrc.includes("correct?'sfx-correct':'sfx-quiz-retry'"));
assert(game.includes("if(!t.startsWith('quiz-choice-')){void allowAudio();sfx('sfx-menu');}"));
assert(game.includes("chooseQuiz(Number(e.key)-1)"));
assert(game.includes("sfx('sfx-incorrect');play.errors++"));
assert(readFileSync(resolve(root,'src/audio/engine.mjs'),'utf8').includes('manifest.json?v=1.2.18'));
console.log('Quiz audio: guarded per-answer feedback, no simultaneous menu cue, preserved typing error, 230 ms two-pulse buzzer integrity verified.');

const flagCreditsJson=JSON.parse(readFileSync(resolve(root,'assets/flags/credits.json'),'utf8'));
assert.equal(flagsPool.length,30);
assert.equal(FLAGS_COUNT,10);
assert.equal(new Set(flagsPool.map(f=>f.iso)).size,30);
assert.deepEqual(Object.fromEntries([...new Set(flagsPool.map(x=>x.region))].map(r=>[r,flagsPool.filter(x=>x.region===r).length])),{'アジア':9,'ヨーロッパ':7,'アフリカ':4,'北中米・カリブ':4,'南米':3,'オセアニア':3});
assert.equal(flagCreditsJson.flags.length,30);
for(const f of flagsPool){
 const assets=flagCreditsJson.flags.find(x=>x.id===f.iso);
 assert.equal(f.course,FLAGS_ID);assert.equal(f.scope,FLAGS_SCOPE);assert.equal(flagFromId(f.id),f);
 assert(f.lon>=-180&&f.lon<=180&&f.lat>=-60&&f.lat<=85);
 assert(isReading(f.answer));assert.equal(f.answerChars,countReading(f.answer));
 for(const alias of f.alternatives){assert(isReading(alias));assert.equal(checkReading(alias,f).ok,true);}
 const bytes=readFileSync(resolve(root,'assets',f.picture));
 assert(bytes.toString().includes('<svg'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),assets.sha256);
 assert(assets.width>=assets.height&&assets.height>0);
}
const flagReach=new Set();
for(let i=0;i<100;i++){
 const ids=draw(flagsPool,FLAGS_COUNT,random).map(x=>x.id);assert.equal(new Set(ids).size,10);for(const id of ids)flagReach.add(id);
}
assert.equal(flagReach.size,30);
assert.equal((game.match(/\$\{relatedAfter\(/g)||[]).length,2);
assert(game.includes('https://djnaoyaman.github.io/bpc-site/'));
assert(game.includes('https://djnaoyaman.github.io/buncho-ureshi/game/'));
assert(game.includes('https://djnaoyaman.github.io/sakanamushi/'));
assert(game.includes('picPrompt(q)')&&game.includes('flagMiniMap(previousFlag)'));
assert(newStorage.includes('r.scope===FLAGS_SCOPE?FLAGS_COUNT'));
assert(readFileSync(resolve(root,'assets/flags/world-land.svg'),'utf8').includes('viewBox="0 0 720 290"'));
console.log('World flags: 30 original SVGs, six region counts, typing/quiz decks, related results links and map checked.');

const {needsKeyboardNotice}=await src('src/ui/device-notice.mjs');
const deskMedia=query=>query==='(any-pointer: fine)';
const touchMedia=query=>query==='(hover: none) and (pointer: coarse)';
const bothMedia=()=>true;
assert(needsKeyboardNotice({userAgent:'iPhone',maxTouchPoints:5},touchMedia));
assert(needsKeyboardNotice({userAgent:'Mozilla Macintosh',platform:'MacIntel',maxTouchPoints:5},deskMedia));
assert(needsKeyboardNotice({userAgent:'Mozilla Android Tablet',maxTouchPoints:5},touchMedia));
assert(needsKeyboardNotice({userAgent:'X11; Linux x86_64',maxTouchPoints:5},touchMedia));
assert(needsKeyboardNotice({userAgentData:{mobile:true}},deskMedia));
assert(!needsKeyboardNotice({userAgent:'Windows NT',maxTouchPoints:10},bothMedia));
assert(!needsKeyboardNotice({userAgent:'Windows NT',maxTouchPoints:0},deskMedia));
assert(!needsKeyboardNotice({userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:0},deskMedia));
assert(ogp.includes('id="keyboard-device-notice"')&&ogp.includes('パソコンのキーボードであそんでね！'));
assert(ogp.indexOf('id="keyboard-device-notice"')<ogp.indexOf('<main'));
assert(ogp.includes('src/ui/device-notice.mjs?v=1.2.8'));
console.log('Keyboard notice: mobile, touch-only tablet and iPad Desktop Mode; no notice on desktop PCs or touch laptops.');

const canonBase='https://djnaoyaman.github.io/keyboardinuts/';
const courseSlugs=['prefectures','math','kanji','fish','insects','birds','plants','bird-picture','shark-picture','world-flags'];
const courseIds=['pref','math','kanji','fish','bug','bird','plant','birdpic','sharkpic','flagpic'];
const manifests=JSON.parse(readFileSync(resolve(root,'manifest.webmanifest'),'utf8'));
assert.equal(manifests.start_url,'/keyboardinuts/');assert.equal(manifests.scope,'/keyboardinuts/');
assert.equal(manifests.icons.length,3);
assert(manifests.icons.some(x=>x.purpose==='maskable'&&x.sizes==='512x512'));
for(const item of manifests.icons)assert(readFileSync(resolve(root,item.src.replace('/keyboardinuts/',''))).length>1000);
const titleSet=new Set(),descSet=new Set(),imageSet=new Set(),urls=[canonBase,...courseSlugs.map(s=>canonBase+'courses/'+s+'/')];
for(const [i,route] of ['index.html',...courseSlugs.map(s=>'courses/'+s+'/index.html')].entries()){
 const html=readFileSync(resolve(root,route),'utf8');
 const get=k=>html.match(new RegExp('<meta (?:property|name)="'+k+'" content="([^"]+)">'))?.[1];
 const title=html.match(/<title>([^<]+)<\/title>/)?.[1], desc=get('description'),img=get('og:image');
 assert(title&&desc&&img,route);
 assert.equal(get('og:title'),title);assert.equal(get('og:description'),desc);assert.equal(get('og:url'),urls[i]);assert.equal(get('twitter:image'),img);
 assert(html.includes('rel="canonical" href="'+urls[i]+'"'));
 assert.equal(get('robots'),'index,follow,max-image-preview:large');
 assert.equal(get('referrer'),'strict-origin-when-cross-origin');
 assert(html.includes('rel="mask-icon"')&&html.includes('share-launch.mjs?v=1.2.10'));
 assert(html.includes('Content-Security-Policy'));
 assert.equal((html.match(/href="\/#project-keyboardinuts"/g)||[]).length,1,route);
 assert(html.includes('class="launch-mina-credit"')&&html.includes('keyboardinuts.css?v=1.2.18'),route);
 assert.equal(get('og:image:width'),'1200');assert.equal(get('og:image:height'),'630');
 assert(readFileSync(resolve(root,new URL(img).pathname.replace('/keyboardinuts/',''))).length>15000);
 const j=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 assert(j['@graph'].some(m=>m['@id']===canonBase+'#game'));
 if(i){assert(html.includes('data-course="'+courseIds[i-1]+'"'));assert(j['@graph'].some(m=>m.url===urls[i]));assert(html.includes('<base href="/keyboardinuts/">'));}
 titleSet.add(title);descSet.add(desc);imageSet.add(img);
}
assert.equal(titleSet.size,11);assert.equal(descSet.size,11);assert.equal(imageSet.size,11);
const map=readFileSync(resolve(root,'sitemap.xml'),'utf8');
assert.deepEqual([...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),urls);
assert(readFileSync(resolve(root,'llms.txt'),'utf8').includes(urls.at(-1)));
assert(readFileSync(resolve(root,'404.html'),'utf8').includes('href="/keyboardinuts/"'));
assert(readFileSync(resolve(root,'favicon.ico')).length>1000);
console.log('Launch Pack: 11 unique canonical pages and social cards, JSON-LD, sitemap, icons, manifest, and styled noindex 404.');

const {GRADES,gradeForRun,bestGrade}=await src('src/core/grade.mjs');
assert.equal(GRADES.length,31);
assert.equal(new Set(GRADES.map(x=>x.label)).size,31);
const run=(score,firstCorrect=10,mode='normal',id='a')=>({score,firstCorrect,questionCount:10,mode,id});
for(const [i,g] of GRADES.entries()){
 assert.equal(gradeForRun(run(g.minScore)).label,g.label);
 if(i)assert.equal(gradeForRun(run(g.minScore-1)).label,GRADES[i-1].label);
}
assert.equal(gradeForRun(run(600)).label,'15級');
assert.equal(gradeForRun(run(600,9)).points,540);
assert.equal(gradeForRun(run(600,9)).label,'17級');
assert.equal(gradeForRun(run(1800,0)).label,'30級');
assert.equal(gradeForRun(run(1800)).label,'初段');
assert.equal(gradeForRun(run(1200)).next,null);
assert.equal(gradeForRun(run(1200,11)),null);
assert.equal(bestGrade([]),null);
assert.equal(bestGrade([run(1200,10,'practice')]),null);
assert.equal(bestGrade([{...run(1200),usedHint:true}]),null);
const older=[run(600,10,'normal','old'),run(500,10,'normal','latest'),run(1500,10,'practice','practice')];
assert.equal(bestGrade(structuredClone(older)).label,'15級');
assert.equal(bestGrade(older,'old').label,'18級');
assert.equal(bestGrade([...older,run(800,10,'normal','higher')]).label,'10級');
assert.equal(bestGrade(JSON.parse(JSON.stringify(older))).label,'15級');
assert.equal(resultRule({mode:'normal',previous:null,score:600}).right,false);
assert.equal(resultRule({mode:'normal',previous:null,score:601}).right,true);
assert(game.includes('resultGrade(p)')&&game.includes('gradeGuide()')&&game.includes('homeGrade()'));
console.log('Player grade: all 31 exact thresholds, accuracy, lower rematches, practice/hints, old profiles and unchanged tickets checked.');

const outlineHashes=JSON.parse(readFileSync(resolve(root,'assets/maps/geometry-sha256.json'),'utf8'));
assert.equal(prefectures.length,47);
assert.equal(Object.keys(outlineHashes).length,47);
assert.equal(new Set(prefectures.map(q=>q.shape)).size,47);
for(const q of prefectures){
 const artwork=readFileSync(resolve(root,'assets',q.shape),'utf8');
 const [,,mapName]=q.shape.match(/^(maps)\/(shape-\d\d\.svg)$/);
 const parts=artwork.split('data-atlas-land="1"');assert.equal(parts.length,2);
 const viewport=artwork.match(/viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
 const [x,y,w,h]=viewport;
 assert(x>=0&&y>=0&&x+w<=400.001&&y+h<=260.001);
 assert.ok(Math.abs(w/h-400/260)<.0001);
 assert(parts[1].includes('fill-rule="evenodd"')&&parts[1].includes('fill="url(#land)"'));
 assert(!artwork.includes(q.name)&&!artwork.includes(q.answer));
 const land=[...parts[1].matchAll(/<path\s+d="([^"]+)"/g)].map(m=>m[1]);
 const inset=[...artwork.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(m=>m.slice(1).join(','));
 assert(land.length>0);
 const outlinePairs=land.flatMap(path=>[...path.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(m=>[Number(m[1]),Number(m[2])]));
 for(const d of inset){
  const [a,b,c,z]=d.split(',').map(Number);outlinePairs.push([a,b],[a+c,b+z]);
 }
 for(const [a,b] of outlinePairs)assert(a>=x-.01&&b>=y-.01&&a<=x+w+.01&&b<=y+h+.01,q.id);
 assert.equal(createHash('sha256').update(land.join('|')+'\n'+inset.join('|')).digest('hex'),outlineHashes[mapName],q.id);
 assert.equal(checkReading(q.answer,q).ok,true);
}
assert(game.includes('const prefectureFigure=')&&game.includes('prefecture-quiz')&&game.includes('prefecture-play'));
console.log('47 prefecture source outlines and insets, answer neutrality, shared atlas UI and spellings checked.');

const arcadeMusic=fxManifest.assets.filter(a=>a.kind==='bgm'||a.kind==='jingle');
assert.equal(arcadeMusic.filter(a=>a.kind==='bgm').length,13);
assert.equal(arcadeMusic.filter(a=>a.kind==='jingle').length,1);
assert.equal(fxManifest.assets.filter(a=>a.kind==='sfx').length,8);
assert.equal(fxManifest.defaultIsland,'bgm-01');
assert.equal(fxManifest.defaultPlay,'bgm-04');
for(const a of arcadeMusic){
 const bytes=readFileSync(resolve(root,a.src.split('?')[0]));
 assert.equal(bytes.length,a.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);
 assert.equal(a.sampleRate,32000);assert(a.peakDbfs<0);
 if(a.kind==='bgm'){
  assert.equal(bytes.toString('ascii',0,4),'fLaC');
  assert.equal(a.loop.endFrameExclusive,a.frames);
  assert.equal(a.loop.seamDeltaLsb,0);
 }else assert.equal(bytes.toString('ascii',0,4),'RIFF');
}
assert(game.includes('assets/audio/arrangement-notes.md'));
assert(arcadeMusic.every(a=>a.melodySource.startsWith('Original composition')));
console.log('Classic-free arcade BGM 13 tracks plus launch cue, hashes, seamless-loop endpoints, and fixed effect routing checked.');
