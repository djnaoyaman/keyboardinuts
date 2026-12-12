import {GRADES,gradeForRun,bestGrade} from '../core/grade.mjs?v=1.2.15';
import {flagsPool,flagFromId,FLAGS_ID,FLAGS_COUNT} from '../data/flags.mjs?v=1.2.7';
import {buildQuizDeck,remixQuiz} from '../data/quiz.mjs?v=1.2.12';
import {allowAudio,audioScene,configureAudio,soundCatalog,sfx} from '../audio/engine.mjs?v=1.2.17';
import {store} from '../storage/store.mjs?v=1.2.7';
import {birdPicturePool,BIRD_PICTURE_ID,BIRD_PICTURE_COUNT,BIRD_GUIDE} from '../data/bird-picture.mjs?v=1.1.1';
import {sharkPicturePool,sharkStarterPool,SHARK_PICTURE_ID,SHARK_PICTURE_COUNT,SHARK_STARTER_SCOPE,sharkLevels,sharkLevelFromScope} from '../data/shark-picture.mjs?v=1.2.4';
import {MATH_UNITS,DEFAULT_MATH_UNITS,MATH_FORMATS,createMathRound,gradeMath} from '../data/math.mjs';
import {glossaryCandidate} from '../data/glossary.mjs';
import {prefectures, DATA_VERSION as PREF_VERSION} from '../data/prefectures.mjs';
import {drawKanji50} from '../data/kanji-draw.mjs';
import {kanjiBank} from '../data/kanji-bank.mjs';
import {schoolKanjiPool,schoolQuestionContext} from '../data/kanji-school.mjs';
import {fish,DATA_VERSION} from '../data/first-fish.mjs';
import {score10,showScore,kanaDisplay,checkReading,draw,rankList,recordKey,ticketTarget,RULE_VERSION} from '../core/model.mjs?v=1.0.1';
import {erase,romanPush,romanPreview,kanaPush,finalize} from '../input/reading.mjs?v=1.0.0';
const main=document.querySelector('#main');
const allFacilities=[
 ['pref','都道府県',47,29,25],['math','計算',20,49,21],['kanji','漢字の読み',50,68,26],['fish','魚',10,83,41],
 ['bug','虫',10,84,59],['bird','鳥',10,73,73],['plant','植物',10,51,81],
 [BIRD_PICTURE_ID,'鳥の絵あて',BIRD_PICTURE_COUNT,28,74],[SHARK_PICTURE_ID,'サメの絵あて',SHARK_PICTURE_COUNT,15,61],[FLAGS_ID,'世界の国旗',FLAGS_COUNT,15,39]
];
const available=new Set(['pref','math','kanji','fish','bug','bird','plant',FLAGS_ID,...(birdPicturePool.length>=BIRD_PICTURE_COUNT?[BIRD_PICTURE_ID]:[]),...(sharkPicturePool.length>=SHARK_PICTURE_COUNT?[SHARK_PICTURE_ID]:[])]);
const sprites={pref:'pref',math:'math',kanji:'book',fish:'fish',bug:'bug',bird:'bird',plant:'plant',birdpic:'bird',sharkpic:'fish',soon3:'soon'};
const summaries={pref:'輪郭を見て、名前を当てよう。',math:'習った計算から20問。数字を打とう。',kanji:'小学1〜4年で習う642字から、毎回ランダムに50問。',fish:'水の中の生き物。漢字の読みを打とう。',bug:'虫へんを中心に、漢字の読みを打とう。',bird:'空や水辺の鳥。名前の読みを打とう。',plant:'花や木の名前を、漢字から読んでみよう。',birdpic:`おもちの文鳥ぐらしとコラボ。庭の鳥図鑑など、全部で${birdPicturePool.length}項目。毎回10問、絵を見て名前を打とう。`,flagpic:'世界の国旗 はじめの30。旗を見て国の名前を答えよう。',sharkpic:'海のサメを、模様や頭、ひれの形から見分けよう。初級・中級・上級の各10種。絵を見て名前を打とう。'};
const miniIsland=(i,n)=>{const theta=i/n*2*Math.PI-Math.PI/2;return `<div class="mini-island" aria-hidden="true"><img src="assets/island-terrain.webp" alt=""><span style="left:${50+34*Math.cos(theta)}%;top:${50+30*Math.sin(theta)}%"></span></div>`;};
const courseName=id=>allFacilities.find(x=>x[0]===id)?.[1]||id;
const poolFor=id=>id==='pref'?prefectures.map(q=>({...q,scope:'jp-47',dataVersion:PREF_VERSION})):id==='fish'?fish:id===BIRD_PICTURE_ID?birdPicturePool:id===FLAGS_ID?flagsPool:id===SHARK_PICTURE_ID?sharkPicturePool:glossaryCandidate.filter(q=>q.course===id);
let mathUnitSet=new Set(DEFAULT_MATH_UNITS),mathFormat=null,mathAnswer={};
const T=['ママへのおねだりチケット','パパからぎゅっとチケット'];
const deskTabs=[['settings','せってい'],['records','きろく帳'],['tickets','チケット帳']];
function desk(kind,title,description,content){
 const tab=deskTabs.findIndex(([id])=>id===kind)+1;
 return `<div class="desk"><header class="deskbar">
 <img src="assets/approved-logo.png" alt="すいのキーボードーナッツ" class="desk-logo">
 <nav aria-label="島の案内所">${deskTabs.map(([id,label])=>`<button type="button" class="desk-tab" data-act="${id}"${id===kind?' aria-current="page"':''}>${label}</button>`).join('')}</nav>
 ${button('home','島へもどる','desk-home')}</header>
 <section class="desk-board desk-${kind}" aria-labelledby="desk-title"><header class="desk-hero">
 <div><p class="desk-kicker">ドーナッツ島の案内所 <span>0${tab}</span></p><h1 id="desk-title" tabindex="-1">${title}</h1><p class="desk-lead">${description}</p></div><span class="desk-sticker" aria-hidden="true"></span></header>
 ${content}</section></div>`;
}
const showDate=v=>new Intl.DateTimeFormat('ja-JP',{dateStyle:'short'}).format(new Date(v));
const safe=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const button=(a,v,css='')=>`<button type="button" class="btn ${css}" data-act="${a}">${v}</button>`;
const top=(small=false)=>`<header class="chrome"><img class="logo" src="assets/approved-logo.png" alt="すいのキーボードーナッツ">${small?'':'<div class="tools">'+button('records','きろく')+button('tickets','チケット')+button('settings','せってい')+'</div>'}</header>`;
const sharkCourse=()=>selected===SHARK_PICTURE_ID;
const pictureCreature=q=>q.course===FLAGS_ID?'国':q.course===SHARK_PICTURE_ID?'サメ':'鳥';
const picPrompt=q=>q.course===FLAGS_ID?'この国旗はどの国？':'この'+pictureCreature(q)+'の名前は？';
function flagMiniMap(q){
 const f=flagFromId(q?.id);
 if(!f)return '';
 const x=100*(f.lon+180)/360,y=100*(85-f.lat)/145;
 return `<figure class="flag-world"><div class="flag-world-plot"><img src="assets/flags/world-land.svg" width="720" height="290" alt="世界の陸地"><span aria-hidden="true" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"></span></div><figcaption><strong>${safe(f.displayName)}</strong> · ${safe(f.region)} <small>● おおよその場所</small></figcaption></figure>`;
}
const relatedWorks=Object.freeze([
 ['road','ROAD TALK','パパの旅と英語','https://djnaoyaman.github.io/bpc-site/','assets/flag-course.svg'],
 ['bird','おもちの文鳥ぐらし','すいにつくったゲームだよ','https://djnaoyaman.github.io/buncho-ureshi/game/','assets/birds-omochi/java-sparrow.webp'],
 ['nature','花鳥風月','すいに作ったクイズだよ','https://djnaoyaman.github.io/sakanamushi/','assets/plant-house.webp']
]);
const relatedAfter=course=>{
 const first=course===FLAGS_ID?'road':course===BIRD_PICTURE_ID||course==='bird'?'bird':['fish','bug','plant'].includes(course)?'nature':'';
 const cards=first?[...relatedWorks.filter(x=>x[0]===first),...relatedWorks.filter(x=>x[0]!==first)]:relatedWorks;
 return `<aside class="related-after" aria-label="ほかの遊び"><h2>このあと、どこへ行く？</h2><div class="related-cards">${cards.map(([key,title,line,href,art])=>`<a class="related-card related-${key}" href="${href}"><img src="${art}" alt="" loading="lazy"><span><strong>${safe(title)}</strong><small>${safe(line)}</small></span><span class="related-arrow" aria-hidden="true">›</span></a>`).join('')}</div></aside>`;
};
const flagCredits='<p class="small flag-credits">国旗：<a href="assets/flags/credits.json">Flagpedia.net</a> ／ 地図：<a href="assets/flags/world-land-source.json">Natural Earth</a></p>';

const query=new URLSearchParams(location.search);
const directCourse=document.body.dataset.course || query.get('course');
const requestedCourse=available.has(directCourse)?directCourse:null;
let sharkLevel=sharkLevels.find(l=>l.id===query.get('level'))??sharkLevels[0];
const playCourseName=p=>courseName(p.course)+(p.course===SHARK_PICTURE_ID?'・'+(p.scope===SHARK_STARTER_SCOPE?'おためし':sharkLevelFromScope(p.scope)?.label??'初級'):'');
const sharkLevelPanel=()=>`<fieldset><legend>サメのレベル</legend>${sharkLevels.map(l=>`<label><input type="radio" name="shark-level" value="${l.id}" ${l===sharkLevel?'checked':''}> ${l.label}（10種）</label>`).join('')}</fieldset>`;
const apple=()=>({kana:'',pending:''});
let database,snapshot,phase='home',selected=requestedCourse??'fish',play=null,settings={input:'roma',script:'hiragana',reduced:false},ready=apple(),answer=apple(),lastResult=null,temporaryResult=null;
let clockLoop=0,lockedEnter=false,lockedEsc=false,composing=false,notice='',readFailure=null,compositionEat=false,countVersion=0,starting=false,previousExplanation='',previousFlag=null;
const originActive=()=>phase==='play';const elapsed=()=>Math.max(0,(play?.prior||0)+(originActive()?performance.now()-play.segment:0));
const setMarkup=(next,body)=>{if(starting&&phase!==next)countVersion++;phase=next;document.body.dataset.phase=next;document.body.dataset.activeCourse=next==='prep'?selected:'';main.innerHTML=body;audioScene(next==='play'?'play':next==='count'?'count':['home','prep','settings','tickets','records'].includes(next)?'island':'silent'); document.body.classList.toggle('reduced',!!settings.reduced);};
const getAct=n=>main.querySelector('[data-act="'+n+'"]');
const focusAct=n=>getAct(n)?.focus({preventScroll:true});
const output=()=>main.querySelector('#typed');
const shownReading=(state,mode)=>{const x=mode==='roma'?romanPreview(state):state;return kanaDisplay(x.kana,settings.script)+x.pending;};
const outputAnswer=()=>{const x=output();if(x){x.value=shownReading(answer,play.input);x.setSelectionRange(x.value.length,x.value.length);}};
const baseTryHelp='パソコンの入力を半角英数にしてください。';
const romanHelp='「ん」は N を2回。ことばの最後なら N のあとで Enter でも入力できます。';
const basePlayHelp='Enterで答える · Escで止める';
const ticketTip='<p class="small">チケットをねらうなら「きろくに挑戦」。ヒントを見たり、途中で止めたりすると、その回はれんしゅうになります。</p>';
const practiceMessages={hint:'ヒントを見たので、この回はれんしゅうです。',pause:'一時停止したので、この回はれんしゅうです。',away:'途中でゲーム画面を離れたので、この回はれんしゅうです。',resume:'途中から再開したので、この回はれんしゅうです。',practice:'「れんしゅう」で始めた回です。'};
function markPractice(reason){
 play.mode='practice';if(!play.practiceReason)play.practiceReason=reason;
}
function ticketMessage(p,right){
 if(p.scope===SHARK_STARTER_SCOPE)return 'この3問はれんしゅうです。通常の記録とチケットは変わりません。';
 if(right)return 'チケットを1枚えらべます。いま選ばなくても、チケット帳から受け取れます。';
 if(p.right)return 'この回のチケットは受け取り済みです。チケット帳で見られます。';
 if(p.mode==='practice')return (practiceMessages[p.practiceReason]||'この回はれんしゅうです。')+' チケットは「きろくに挑戦」でねらおう。';
 const target=ticketTarget(p.previous);
 return '今回は、1分に'+showScore(p.score)+'文字。チケットまであと'+showScore(target-p.score)+'文字／分です。次は同じコース・打ち方'+(p.course==='math'?'・計算の種類':'')+'で'+showScore(target)+'文字／分以上をねらおう。';
}
function playerGrade(){return bestGrade(snapshot?.runs);}
const gradeTarget=g=>g?.next?'次は '+g.next.label+'（評価 '+showScore(g.next.minScore)+' から）':'いちばん上の階級！';
function homeGrade(){
 const best=playerGrade();
 return `<p class="player-grade-mini" aria-label="プレイヤーの階級"><span>あなたの階級</span><strong>${best?.label??'未認定'}</strong></p>`;
}
function resultGrade(p){
 const grade=gradeForRun(p);
 if(!grade)return '';
 const practice=p.mode!=='normal'||p.usedHint,best=playerGrade(),before=bestGrade(snapshot?.runs,p.id);
 const promoted=!practice&&before&&grade.step>before.step&&grade.step===best?.step;
 const first=!practice&&!before&&best;
 return `<section class="player-grade" aria-label="今回の階級"><div class="grade-seal"><span>${practice?'れんしゅうのめやす':'今回の階級'}</span><strong>${grade.label}</strong></div><div class="grade-copy">
 ${promoted?'<p class="grade-news">昇級！</p>':first?'<p class="grade-news">はじめての階級！</p>':''}
 <p>評価 <b>${showScore(grade.points)}</b> <span class="small">（速さ × 一回で正解した割合）</span></p>
 <p>あなたの最高：<strong>${best?.label??'未認定'}</strong></p>
 <p class="small">${practice?'れんしゅうでは、最高階級は変わりません。':gradeTarget(best)}</p>
 </div></section>`;
}
function gradeGuide(){
 const best=playerGrade();
 return `<section class="player-grade player-grade-status" aria-label="プレイヤーの階級"><div class="grade-seal"><span>あなたの最高階級</span><strong>${best?.label??'未認定'}</strong></div><div class="grade-copy"><p>${best?gradeTarget(best):'「きろくに挑戦」でゴールすると、階級がつきます。'}</p>
 <details class="grade-guide"><summary>階級の決まり（30級〜初段）</summary><p>1分に入力した文字数に、一回で正解した割合をかけます。たとえば60文字／分で、10問中9問を一回で正解したら、評価は54.0です。</p><p>階級は全31段階。いちど取った最高階級は下がりません。れんしゅうや4択では更新しません。</p><ol class="grade-steps" aria-label="階級ごとの必要な評価">${GRADES.map(g=>`<li><b>${g.label}</b> ${showScore(g.minScore)}〜</li>`).join('')}</ol></details>
 </div></section>`;
}
function titlePage(){
 setMarkup('title',`<section class="title-card"><img class="title-logo" src="assets/approved-logo.png" alt="すいのキーボードーナッツ"><h1 class="sr-only">${requestedCourse?safe(courseName(requestedCourse))+" | ":""}すいのキーボードーナッツ</h1><img class="title-island" src="assets/island-terrain.webp" alt="" fetchpriority="high"><div class="title-controls">${button('enter-island','はじめる','primary')}${button('title-settings','音のせってい')}</div></section>`);
 focusAct('enter-island');
}
function home(){
 const exhibit=allFacilities.find(r=>r[0]===selected)||allFacilities[3];
 const best=[...(snapshot?.runs||[])].filter(r=>r.course===exhibit[0]&&r.mode==='normal').reduce((x,r)=>x===null||r.score>x?r.score:x,null);
 setMarkup('home',`<div class="map-layout"><div class="island-map" aria-label="ドーナッツ島"><img class="terrain" src="assets/island-terrain.webp" alt="">
 ${allFacilities.map(([id,label,n,x,y])=>`<button class="facility" type="button" data-facility="${id}" aria-pressed="${id===selected}" ${n?'':'aria-disabled="true" tabindex="-1"'} style="left:${x}%;top:${y}%">${id===BIRD_PICTURE_ID?'<img alt="" src="assets/birds-omochi/java-sparrow.webp">':id===SHARK_PICTURE_ID?'<img class="shark-map-art" alt="" src="assets/sharks/whale-shark.webp">':id===FLAGS_ID?'<img alt="" src="assets/flag-course.svg">':sprites[id]?'<img alt="" src="assets/'+sprites[id]+'-house.webp">':'<span class="facility-art" aria-hidden="true">'+(n?'· · ·':'⚒')+'</span>'}<span class="label">${label}</span></button>`).join('')}</div>${top()}<aside class="guide card"><span class="tag">ドーナッツ島</span>${homeGrade()}<h1>${exhibit[1]}</h1><p class="count">${exhibit[2]||'－'} もん</p><p>${summaries[selected]||'このコースは制作中です。'}</p>${available.has(selected)?'<p class="small">このコース全体の最高：'+(best===null?'まだありません':showScore(best)+'文字／分')+'</p>':''}${available.has(selected)?button('prep','あそぶ','primary'):''}${snapshot?.actives?.length?button('saved','つづきから（練習）'):''}</aside></div>`);
}
const mathUnitPanel=()=>`<fieldset><legend>習った計算をえらぶ</legend><div class="math-units">${MATH_UNITS.map(u=>`<label><input type="checkbox" data-math-unit="${u.id}" ${mathUnitSet.has(u.id)?'checked':''}> ${safe(u.label)}</label>`).join('')}</div></fieldset><p id="test-msg" class="prompt">答えに上の数字キーとテンキーの両方を使えます。</p>`;
function prep(){
 ready=apple();
 let curr=allFacilities.find(x=>x[0]===selected);
 if(selected==='math'){setMarkup('prep',top(true)+`<div class="shell card"><span class="tag">計算・20もん</span><h1>どの計算であそぶ？</h1>${mathUnitPanel()}${ticketTip}<div class="controls">${button('start','きろくに挑戦','primary')}${button('practice','れんしゅう')}${button('quiz-start','4択クイズ','quiz-entry')}${button('home','島へ')}</div></div>`);focusAct('start');return;}
 setMarkup('prep',top(true)+`<div class="shell card"><span class="tag">${curr[1]}・${curr[2]}もん</span><h1>打ち方をえらぼう</h1><p>${selected==='pref'?'形を見て、都道府県の名前を入力しよう。離れた島は、別の縮尺で表示します。':selected==='kanji'?'小学1〜4年で習う642字から、タイピングも4択も毎回ランダムに50問。言葉ぜんぶの読みを答えよう。':selected===BIRD_PICTURE_ID?`絵を見て、鳥の名前を打とう。飼育品種もふくむ全${birdPicturePool.length}項目の中から、毎回ランダムで10問が出ます。同じ回に同じ鳥は出ません。`:selected===FLAGS_ID?'世界の国旗 はじめの30。六つの地域の30か国から、毎回ちがう10問。国名を打つか、4択で選んで覚えよう。':sharkCourse()?'図鑑風の絵を見て、サメの名前を打とう。えらんだレベルから10種がランダムな順で1回ずつ登場します。「おためし3問」は初級から。':'読みを打って、Enterで答えよう。'}</p>
 ${sharkCourse()?sharkLevelPanel():''}<div class="settings-grid"><fieldset><legend>キーボード</legend><label><input type="radio" name="input" value="roma" ${settings.input==='roma'?'checked':''}> ローマ字</label><label><input type="radio" name="input" value="jis" ${settings.input==='jis'?'checked':''}> JISかな</label></fieldset><fieldset><legend>表示する文字</legend><label><input type="radio" name="script" value="hiragana" ${settings.script==='hiragana'?'checked':''}> ひらがな</label><label><input type="radio" name="script" value="katakana" ${settings.script==='katakana'?'checked':''}> カタカナ</label></fieldset></div>
 <label for="try">ためし打ち</label><input id="try" readonly class="answer" autocomplete="off" placeholder="ここでためそう"><p id="test-msg" class="prompt">${baseTryHelp}${settings.input==='roma'?' '+romanHelp:''}</p>
  ${ticketTip}<div class="controls">${button('start','きろくに挑戦','primary')}${button('practice',sharkCourse()?'10問をれんしゅう':'れんしゅう')}${sharkCourse()?button('shark-quick','おためし3問'):''}${button('quiz-start','4択クイズ','quiz-entry')}${button('home','島へ')}</div></div>`);focusAct('start');
}
let quiz=null;
function runQuiz(again=null){
 try{
  if(again)quiz={course:quiz.course,scope:quiz.scope,deck:remixQuiz(again),index:0,answers:[],chosen:null};
  else {
   const pool=selected==='math'?createMathRound([...mathUnitSet]).questions:selected==='kanji'?kanjiBank:sharkCourse()?sharkLevel.pool:poolFor(selected);
   const deck=buildQuizDeck({course:selected,pool,scriptFn:x=>kanaDisplay(x,settings.script)});
   if(!deck.length)throw Error('4択にできる問題が足りません。');
   quiz={course:selected,scope:sharkCourse()?sharkLevel.scope:null,deck,index:0,answers:[],chosen:null};
  }
  showQuiz();
 }catch(error){const p=main.querySelector('#test-msg');if(p)p.textContent=selected==='math'&&mathUnitSet.size===0?'計算の種類を一つ以上えらぼう。':error.message;}
}
const quizTopic=()=>playCourseName(quiz);
const prefectureHeading='この形はどの都道府県？';
const prefectureFigure=q=>`<figure class="prefecture-atlas"><div class="prefecture-atlas__window"><img class="prefecture-atlas__map" src="assets/${safe(q.shape)}?v=atlas-1" alt="${safe(q.alt||'都道府県の輪郭')}" width="400" height="260"></div><figcaption><span class="prefecture-atlas__key"><i aria-hidden="true"></i> 都道府県の輪郭</span><span class="prefecture-atlas__north" aria-label="北が上">↑ 北</span></figcaption></figure>`;
function showQuiz(){
 const item=quiz.deck[quiz.index],q=item.question;
 const n=quiz.index+1,total=quiz.deck.length,answered=quiz.chosen!==null,chosen=item.choices[quiz.chosen];
 const prompt=q.picture?picPrompt(q):q.shape?prefectureHeading:quiz.course==='math'?'答えをえらぼう':'どう読む？';
 const visual=q.shape?prefectureFigure(q):q.picture?`<figure class="quiz-art ${q.course===FLAGS_ID?'flag-picture':''}"><img src="assets/${safe(q.picture)}" alt="${safe(q.alt||prompt)}"></figure>`:`<p class="quiz-word">${safe(q.display)}</p>`;
 const choiceHtml=item.choices.map((x,i)=>{
  const status=!answered?'':x.correct?' is-correct':i===quiz.chosen?' is-missed':'';
  return `<button type="button" class="btn quiz-choice${status}" data-act="quiz-choice-${i}" ${answered?'disabled':''}><span class="quiz-number" aria-hidden="true">${i+1}</span><span>${safe(x.label)}</span>${answered&&x.correct?'<span class="quiz-mark">正解</span>':answered&&i===quiz.chosen?'<span class="quiz-mark">えらんだ答え</span>':''}</button>`;
 }).join('');
 const explanation=q.explanation||q.region&&('地方：'+q.region)||schoolQuestionContext(q)||'';
 const verdict=answered?`<div id="quiz-feedback" class="quiz-feedback${chosen.correct?' correct':' missed'}" role="status"><strong>${chosen.correct?'せいかい！':'正解は '+safe(item.correctLabel)+' です。'}</strong>${chosen.correct?'<span>答え：'+safe(item.correctLabel)+'</span>':''}${explanation?'<p>'+safe(explanation)+'</p>':''}${q.course===FLAGS_ID?flagMiniMap(q):''}</div>`:'<p class="small quiz-keys">クリック、または数字の 1〜4 でえらべます。</p>';
 const question=`<h1 id="quiz-title" tabindex="-1">${prompt}</h1>${visual}`;
 const answers=`<div class="quiz-choices" role="group" aria-label="4つの答え">${choiceHtml}</div>${verdict}
 <div class="controls">${answered?button('quiz-next',n===total?'結果を見る':'次の問題','primary'):''}${button('prep','もどる')}</div>`;
 setMarkup('quiz',top(true)+`<section class="shell card quiz-shell${q.shape?' prefecture-quiz':''}" aria-labelledby="quiz-title"><div class="quiz-top"><span class="tag">4択クイズ · ${safe(quizTopic())}</span><span>${n} / ${total} もん</span></div>
 <progress class="progress" aria-label="クイズの進みぐあい" value="${quiz.index+Number(answered)}" max="${total}"></progress>
 ${q.shape?`<div class="prefecture-round"><div class="prefecture-question">${question}</div><div class="prefecture-response"><p class="prefecture-response__label">名前をえらぼう</p>${answers}</div></div>`:question+answers}</section>`);
 if(answered){
  const next=getAct('quiz-next');
  if(next){
   const bottom=next.getBoundingClientRect().bottom;
   if(bottom>window.innerHeight-8)window.scrollBy({top:bottom-window.innerHeight+12,behavior:'instant'});
  }
  focusAct('quiz-next');
 }else{
  window.scrollTo({top:0,behavior:'instant'});
  main.querySelector('#quiz-title')?.focus({preventScroll:true});
 }
}
function chooseQuiz(i){
 if(phase!=='quiz'||quiz.chosen!==null||!Number.isInteger(i)||i<0||i>3)return;
 quiz.chosen=i; const item=quiz.deck[quiz.index],correct=item.choices[i].correct;quiz.answers.push({item,correct});
 void allowAudio().then(()=>sfx(correct?'sfx-correct':'sfx-quiz-retry'));
 showQuiz();
}
function nextQuiz(){
 if(phase!=='quiz'||quiz.chosen===null)return;
 quiz.index++;quiz.chosen=null;
 if(quiz.index<quiz.deck.length){showQuiz();return;}
 const missed=quiz.answers.filter(x=>!x.correct),total=quiz.deck.length,correct=total-missed.length;
 const review=missed.length?`<h2>もう一度、名前と答えを見てみよう</h2><ul class="quiz-review">${missed.map(({item})=>{const q=item.question;return `<li>${q.picture||q.shape?`<img src="assets/${safe(q.picture||q.shape)}${q.shape?'?v=atlas-1':''}" alt="">`:''}<div>${!q.picture&&!q.shape?'<p>'+safe(q.display)+'</p>':''}<strong>${safe(item.correctLabel)}</strong>${q.explanation?'<p>'+safe(q.explanation)+'</p>':''}</div></li>`;}).join('')}</ul>`:'<p>全問正解！</p>';
 setMarkup('quiz-result',top(true)+`<section class="shell card quiz-shell" aria-labelledby="quiz-result-title"><span class="tag">4択クイズ · ${safe(quizTopic())}</span><h1 id="quiz-result-title">クイズの結果</h1><p class="quiz-score"><strong>${correct} / ${total}</strong> 問正解</p><p class="small">4択はれんしゅうです。タイピングの記録・階級・チケットは変わりません。</p>${review}<div class="controls">${missed.length?button('quiz-review','まちがえた問題だけ','primary'):''}${button('quiz-start',quiz.course==='kanji'?'新しい50問':'新しい10問')}${button('prep','コースへ')}${button('home','島へ')}</div>${quiz.course===FLAGS_ID?flagCredits:''}${relatedAfter(quiz.course)}</section>`);
 focusAct(missed.length?'quiz-review':'quiz-start');
}

function resetAnswer(){answer=apple();mathAnswer={};mathFormat=play?.questions[play.index]?.defaultFormat||null;}
function mathFields(q){
 const fm=MATH_FORMATS[mathFormat||q.defaultFormat];
 return `<div class="answer-wrap"><p class="answers-help">${safe(fm.label)}${q.formats.length>1?` <label>答え方 <select id="math-format">${q.formats.map(k=>`<option value="${safe(k)}" ${k===mathFormat?'selected':''}>${safe(MATH_FORMATS[k].label)}</option>`).join('')}</select></label>`:''}</p><div class="math-fields">${fm.fields.map(f=>`<label>${safe(f.label)}<input id="math-${f.id}" data-number="${f.id}" type="text" inputmode="${f.inputMode}" maxlength="64" autocomplete="off" class="answer" value="${safe(mathAnswer[f.id]||'')}"></label>`).join('')}</div><p id="feedback" class="prompt" role="status">${notice?safe(notice):'Enterで進む · Escで止める'}</p></div>`;
}
function showPlay(){
 const q=play.questions[play.index];
 const context=play.input!=='number'&&!q.shape?'<p class="question-context"'+(schoolQuestionContext(q)?'':' aria-hidden="true"')+'>'+(schoolQuestionContext(q)?safe(schoolQuestionContext(q)):'&nbsp;')+'</p>':'';
 const typeName=q.shape?'都道府県の名前':q.picture?pictureCreature(q)+'の名前':'漢字の読み';
 const field=play.input==='number'?mathFields(q):`<div class="answer-wrap"><label class="${q.shape?'prefecture-response__label':'sr-only'}" for="typed">${typeName}</label><input readonly class="answer" id="typed" autocomplete="off" placeholder="${q.shape?'ここに名前を打つ':q.picture?'ここに'+pictureCreature(q)+'の名前を打つ':'ここに読みを打つ'}" aria-describedby="feedback" aria-keyshortcuts="Enter Escape"><p id="feedback" class="prompt" role="status">${notice?safe(notice):'Enterで答える · Escで止める'}</p></div>`;
 const actions=`<div class="controls">${button('submit','答える','primary')}${button('hint','ヒント')}${button('pause','一時停止')}</div>${previousExplanation?'<details class="prev-explanation"><summary>前の問題の解説</summary><p>'+safe(previousExplanation)+'</p>'+flagMiniMap(previousFlag)+'</details>':''}`;
 const normalQuestion=q.shape?'':`<h1 id="game-prompt" class="problem">${q.picture?`<figure class="bird-picture${q.course===FLAGS_ID?' flag-picture':''}"><img alt="${safe(q.alt)}" src="assets/${safe(q.picture)}"><figcaption>${picPrompt(q)}</figcaption></figure>`:safe(q.display)}</h1>`;
 const visual=q.shape?`<div class="prefecture-round"><div class="prefecture-question"><h1 id="game-prompt">${prefectureHeading}</h1>${prefectureFigure(q)}</div><div class="prefecture-response">${field+actions}</div></div>`:normalQuestion+context+field+actions;
 setMarkup('play',top(true)+`<section class="game-shell card${q.shape?' prefecture-play':''}" aria-labelledby="game-prompt"><div class="game-top"><div><span class="tag ${play.mode==='practice'?'practice':''}">${play.mode==='practice'?'れんしゅう':'きろくに挑戦'}</span><p>${playCourseName(play)} · ${play.input==='number'?'数字':play.input==='jis'?'JISかな':'ローマ字'}</p></div><div><p>${play.index+1} / ${play.questions.length} もん</p><p class="counter"><span id="running">${(elapsed()/1000).toFixed(2)}</span> 秒</p></div>${miniIsland(play.index,play.questions.length)}</div>
 <progress aria-label="島を一周するまで" class="progress" value="${play.index}" max="${play.questions.length}"></progress>${visual}</section>`);
 outputAnswer(); (output()||main.querySelector('[data-number]'))?.focus({preventScroll:true});
}
const checkpoint=()=>{const c={...play,prior:Math.round(elapsed())};delete c.segment;delete c.lastM;delete c.lastW;return c;};
function beginLoop(){
 if(clockLoop)cancelAnimationFrame(clockLoop);
 const loop=()=>{
  if(!originActive())return;
  if(discontinuity())return;
  const n=main.querySelector('#running');if(n)n.textContent=(elapsed()/1000).toFixed(2);
  clockLoop=requestAnimationFrame(loop);
 };
 clockLoop=requestAnimationFrame(loop);
}
function discontinuity(){
 if(!originActive())return false;
 const m=performance.now(),w=Date.now(),gap=m-play.lastM,div=Math.abs((w-play.lastW)-gap);
 if(gap>=5000||div>=2000||document.hidden){
  pause('画面を離れたので、この回は練習としてつづけられます。',play.lastM,'away');return true;
 }
 play.lastM=m;play.lastW=w;return false;
}
async function start(mode,saved=null,quick=false){
 if(starting)return;
 if(quick&&sharkCourse())mode='practice';
 if(!database){notice='保存を用意できません。読み込み直してください。';return pausedError(notice);}
 if(saved){play={...saved};sharkLevel=sharkLevelFromScope(play.scope)??sharkLevel;markPractice('resume');}
 else {
  try {
   let q,scope,frameVersion=RULE_VERSION,frameData=DATA_VERSION;
   if(selected==='math'){
    const x=createMathRound([...mathUnitSet]);q=x.questions;scope=x.rankKey;frameVersion=x.rulesVersion;frameData='math-generators-v1';
   } else {const short=quick&&sharkCourse();const pool=short?sharkStarterPool:sharkCourse()?sharkLevel.pool:poolFor(selected);q=selected==='kanji'?drawKanji50(schoolKanjiPool()):draw(pool,short?sharkStarterPool.length:allFacilities.find(x=>x[0]===selected)[2]);scope=q[0].scope;frameData=q[0].dataVersion;}
   play={id:crypto.randomUUID(),course:selected,scope,difficulty:'standard',input:selected==='math'?'number':settings.input,script:settings.script,ruleVersion:frameVersion,dataVersion:frameData,mode,questions:q,index:0,prior:0,errors:0,wrongQuestions:[],usedHint:false,practiceReason:mode==='practice'?'practice':undefined};
  }catch(e){let msg=document.querySelector('#test-msg');if(msg)msg.textContent=mathUnitSet.size===0&&selected==='math'?'計算の種類を一つ以上えらぼう。':'使用できる問題が足りません。';return;}
 }
 if(play.course==='pref'||play.course===BIRD_PICTURE_ID||play.course===SHARK_PICTURE_ID||play.course===FLAGS_ID){
  const preflightV=++countVersion; const intended=play.course,originPhase=phase;starting=true;const msg=document.querySelector('#test-msg');if(msg)msg.textContent=play.course==='pref'?'地図を読み込んでいます。':'図鑑の絵を読み込んでいます。';
  let timer;try{await Promise.race([Promise.all(play.questions.map(q=>{const i=new Image();i.src='assets/'+(q.shape||q.picture)+(q.shape?'?v=atlas-1':'');return i.decode();})),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),12000);})]);}
  catch{if(preflightV===countVersion&&phase===originPhase){const error='問題の絵を読み込めませんでした。接続を確かめてもう一度ためしてください。';if(msg)msg.textContent=error;else pausedError(error);}return;}finally{clearTimeout(timer);starting=false;}
  if(preflightV!==countVersion||selected!==intended||phase!==originPhase||!['prep','home',...(saved?['saved']:[])].includes(phase))return;
 }
 resetAnswer();previousExplanation='';previousFlag=null;notice='';
 const v=++countVersion;
 setMarkup('count',top(true)+`<div class="shell card go-card"><h1>よーい</h1><p id="count" class="counter">3</p><p>はじまったら、入力できます。</p>${button('cancel','島へ戻る')}</div>`);
 sfx('jingle-launch');const c=checkpoint();try{await database.saveActive(c);}catch(e){pausedError('いまは途中の記録を保存できません。もう一度試してください。');return;}
 for(let i=3;i>0;i--){if(v!==countVersion)return;main.querySelector('#count').textContent=i;await new Promise(r=>setTimeout(r,1000));}
 if(v!==countVersion)return;
 if(document.hidden){
  markPractice('away');showPause('画面を離れました。練習としてつづけられます。');
  database.saveActive(checkpoint()).catch(()=>{});return;
 }
 play.segment=performance.now();play.lastM=play.segment;play.lastW=Date.now();showPlay();beginLoop();
}
function pausedError(msg){setMarkup('error',top(true)+`<div class="shell card"><h1>まだ保存を使えません</h1><p>${safe(msg)}</p>${button('home','島へ戻る')}</div>`);}
function showPause(msg){
 setMarkup('pause',top(true)+`<div class="shell card"><h1>ひと休み</h1><p role="status">${safe(msg)}</p><p>${play.index}問せいかい。続けても、ふつうの記録と券には入りません。</p><div class="controls">${button('go-on','れんしゅうでつづける','primary')}${button('home','島へ戻る')}</div></div>`);focusAct('go-on');
}
function pause(msg,at=performance.now(),reason='pause'){
 if(!originActive())return;
 play.prior=Math.round(Math.max(0,play.prior+at-play.segment));
 markPractice(reason);const c={...play};delete c.segment;delete c.lastM;delete c.lastW;
 showPause(msg);database?.saveActive(c).then(()=>{if(snapshot)snapshot.active=c;}).catch(()=>{});
}
function feedback(msg,isWrong){
 const el=main.querySelector('#feedback');if(el){el.textContent=msg;el.classList.toggle('wrong',isWrong);}
}
async function saveResult(){
 setMarkup('saving',top(true)+`<div class="shell card"><h1>ゴール！</h1><p role="status">きろくを保存しています。</p></div>`);
 try{lastResult=await database.complete(temporaryResult);snapshot=await database.read();temporaryResult=null;result();sfx(lastResult.newBest?'sfx-record':'sfx-clear');}
 catch(e){setMarkup('save-error',top(true)+`<div class="shell card"><h1>ゴール！</h1><p>結果は残しています。保存をもう一度ためせます。</p>${button('retry-save','もう一度保存する','primary')} ${button('export-result','結果をファイルに残す')}</div>`);}
}
async function submit(){
 if(!originActive()||discontinuity())return;
 const q=play.questions[play.index];
 let j;
 if(play.input==='number'){
  const fields=MATH_FORMATS[mathFormat].fields;
  j=gradeMath(q,{format:mathFormat,values:fields.map(x=>mathAnswer[x.id]||'')});
  if(!j.ok){feedback(j.message,true);if(j.code==='incorrect'){sfx('sfx-incorrect');play.errors++;if(!play.wrongQuestions.includes(q.id))play.wrongQuestions.push(q.id);}if(j.field)main.querySelector('#math-'+j.field)?.focus();return;}
 }else{
  const a=play.input==='roma'?finalize(answer):answer;
  if(a.pending){feedback('まだローマ字が残っています。入力をなおそう。',true);return;}
  j=checkReading(a.kana,q);
 }
 if(!j.ok){
  if(j.error==='wrong'){
   sfx('sfx-incorrect');play.errors++;if(!play.wrongQuestions.includes(q.id))play.wrongQuestions.push(q.id);
  }
  feedback(j.error==='empty'?'まだ文字が入っていません。':j.error==='format'?'かなで読みを入力してね。':'もう一度。文字を見直して Enter。',true);output().focus({preventScroll:true});return;
 }
 let ms=Math.max(1,Math.round(elapsed()));
 if(play.index+1===play.questions.length){
  const total=play.questions.reduce((z,a)=>z+a.answerChars,0);
  temporaryResult={...checkpoint(),questions:undefined,problemIds:play.questions.map(x=>x.id),benchmark:total,elapsed:ms,finishedAt:Date.now(),score:score10(total,ms),questionCount:play.questions.length,firstCorrect:play.questions.length-play.wrongQuestions.length,finalExplanation:q.picture?(q.displayName+'：'+q.explanation):(q.explanation||'')};
  return saveResult();
 }
 sfx('sfx-correct');previousFlag=q.course===FLAGS_ID?q:null;previousExplanation=q.picture?(q.displayName+'：'+q.explanation):(q.explanation||'');play.index++;resetAnswer();notice=q.course===FLAGS_ID?'正解！ '+q.displayName+'。つぎの国旗です。':q.picture?'正解！ '+q.displayName+'。つぎの'+pictureCreature(q)+'です。':'正解！ つぎの問題です。';showPlay();
 const c=checkpoint();database.saveActive(c).catch(()=>feedback('途中の記録を保存できませんでした。終わったら結果をもう一度保存できます。',true));
}
function result(){
 let p=lastResult;let msg=p.mode==='practice'?'練習でゴール！':p.newBest?'自己ベスト！':'ゴール！';
 const right=snapshot?.rights.find(r=>r.playId===p.id&&!r.claimed);
 setMarkup('result',top(true)+`<div class="shell card"><span class="tag">${playCourseName(p)} · ${p.questionCount||10}問クリア</span><h1>${msg}</h1>${resultGrade(p)}<div class="report"><div>かかった時間<strong>${(p.elapsed/1000).toFixed(2)}</strong>秒</div><div>1分に<strong>${showScore(p.score)}</strong>文字</div>${p.scope===SHARK_STARTER_SCOPE?'':'<div>コースの順位<strong>'+p.rank+'</strong>位</div>'}</div><p>一回で正解：${p.firstCorrect} / ${p.questionCount||10}問</p>${p.scope!==SHARK_STARTER_SCOPE&&p.previous!==null?'<p>直前までの最高記録：'+showScore(p.previous)+'文字／分。今回との差：'+(p.score>=p.previous?'+':'')+showScore(p.score-p.previous)+'</p>':''}${p.finalExplanation?'<details><summary>最後の問題の解説</summary><p>'+safe(p.finalExplanation)+'</p>'+ (p.course===FLAGS_ID?flagMiniMap(flagFromId(p.problemIds?.at(-1))):'')+'</details>':''}${p.newBest?'<p class="new-record-ribbon">☆ あたらしい記録 ☆</p>':''}<p class="ticket-status">${safe(ticketMessage(p,right))}</p>${p.course===BIRD_PICTURE_ID?`<p class="small">絵：<a href="${BIRD_GUIDE}">おもちの文鳥ぐらし「庭の鳥図鑑」</a> ／ <a href="assets/birds-omochi/credits.json">絵の出典</a></p>`:p.course===SHARK_PICTURE_ID?'<p class="small"><a href="assets/sharks/credits.json">絵とサメの出典</a></p>':''}<div class="controls">${right?button('claim-'+p.id,'チケットをえらぶ','primary'):''}${button('records','きろく帳')}${button('tickets','チケット帳')}${button('prep','もう一度')}${button('home','島へ')}</div>${p.course===FLAGS_ID?flagCredits:''}${relatedAfter(p.course)}</div>`);focusAct(right?'claim-'+p.id:'home');
}
async function tickets(){
 snapshot=await database.read();
 const pending=snapshot.rights.filter(x=>!x.claimed),stock=snapshot.tickets.filter(x=>x.usedAt===null),used=snapshot.tickets.filter(x=>x.usedAt!==null);
 const ticketCard=(kind,label,icon)=>`<article class="coupon coupon-${kind}"><div><span class="coupon-icon" aria-hidden="true">${icon}</span><h2>${label}</h2></div><p aria-label="${stock.filter(t=>t.kind===kind).length}枚"><strong>${stock.filter(t=>t.kind===kind).length}</strong> 枚</p></article>`;
 const row=t=>`<li class="receipt"><div><strong>${t.kind==='mom'?T[0]:T[1]}</strong><span>${safe(courseName(t.course))} ・ ${showDate(t.createdAt)} に取得</span></div>${t.usedAt===null?button('confirm-'+t.id,'つかった'):`<span class="used-mark">使用済み ・ ${showDate(t.usedAt)}</span>`}</li>`;
 const notice=pending.length?`<section class="pick-coupon"><div><h2>まだ受け取っていないチケット</h2><p>1回につき、好きなチケットを1枚えらべます。</p></div><div class="receipt-list">${pending.map(r=>button('claim-'+r.playId,'チケットをえらぶ','primary')).join('')}</div></section>`:'';
 setMarkup('tickets',desk('tickets','チケット帳','もらったチケットをしまっておくところ。おうちの人といっしょにつかおう。',`
 <div class="coupon-grid">${ticketCard('mom',T[0],'★')}${ticketCard('dad',T[1],'♥')}</div>
 ${notice}<section class="desk-panel coupon-history"><h2>つかえるチケット</h2>
 ${stock.length?`<ul class="receipt-list">${stock.map(row).join('')}</ul>`:'<p class="empty-line">まだチケットはありません。自己ベストをねらってみよう。</p>'}
 ${used.length?`<details><summary>つかったチケット（${used.length}枚）</summary><ul class="receipt-list">${used.map(row).join('')}</ul></details>`:''}
 </section>`));main.querySelector('#desk-title')?.focus({preventScroll:true});
}
async function savedGames(){
 snapshot=await database.read();
 setMarkup('saved',top(true)+`<div class="shell card"><h1>どの続きから？</h1><p>途中からの回は、練習です。</p><p id="test-msg" class="prompt" role="status"></p><div class="ticket-list">${snapshot.actives.map(p=>'<div class="ticket">'+button('resume-'+p.id,safe(playCourseName(p)+' '+p.index+'/'+p.questions.length+'問'))+'</div>').join('')||'<p>途中の記録はありません。</p>'}</div><div class="controls">${button('home','島へ')}</div></div>`);
}
function choose(id){
 setMarkup('choose',top(true)+`<div class="shell card"><h1>どちらにする？</h1><p>一枚だけ受け取れます。</p><div class="controls">${button('choose-mom-'+id,T[0],'primary')}${button('choose-dad-'+id,T[1],'primary')}${button('tickets','あとで')}</div></div>`);
}
async function records(){
 snapshot=await database.read();
 const row=p=>`<li><span class="rank-chip">${p.rank}位</span><strong>${showScore(p.score)} <small>文字／分</small></strong><span>${(p.elapsed/1000).toFixed(2)} 秒</span></li>`;
 const groups=m=>[...new Set(snapshot.runs.filter(p=>p.mode===m).map(recordKey))].map(k=>{
  const rows=rankList(snapshot.runs.filter(p=>recordKey(p)===k)),p=rows[0];
  const scope=p.course==='math'?MATH_UNITS.filter(u=>p.scope.includes(u.id)).map(u=>u.label).join('、'):p.questionCount+'問';
  return `<article class="record-card"><header><h3>${safe(playCourseName(p))}</h3><span>${p.input==='roma'?'ローマ字':p.input==='jis'?'JISかな':'数字'}</span></header><p class="small">${safe(scope)}</p><ol class="record-list">${rows.slice(0,3).map(row).join('')}</ol>${rows.length>3?`<details><summary>ほかの記録（${rows.length-3}回）</summary><ol class="record-list">${rows.slice(3).map(row).join('')}</ol></details>`:''}</article>`;
 }).join('');
 const normal=groups('normal'),practice=groups('practice');
 setMarkup('records',desk('records','きろく帳','コースごとの自己ベストや、れんしゅうの歩みを見られます。',`
 ${gradeGuide()}<div class="desk-goal"><b>最初のチケットの目標</b><span><strong>60.1</strong> 文字／分</span></div>
 <section class="desk-panel"><h2>きろくに挑戦</h2><div class="record-grid">${normal||'<p class="empty-line">まだ通常の記録はありません。</p>'}</div></section>
 <section class="desk-panel practice-panel"><h2>れんしゅう</h2><div class="record-grid">${practice||'<p class="empty-line">まだれんしゅうの記録はありません。</p>'}</div></section>`));main.querySelector('#desk-title')?.focus({preventScroll:true});
}
const bgChoices=(picked)=>soundCatalog.assets.filter(x=>x.kind==='bgm').map(a=>`<option value="${safe(a.id)}" ${picked===a.id?'selected':''}>${safe(a.title)}</option>`).join('');
const toggle=(text,attrs,checked)=>`<label class="desk-toggle"><span>${text}</span><input type="checkbox" ${attrs} ${checked?'checked':''}><span class="desk-switch" aria-hidden="true"></span></label>`;
const volume=(k,label,val)=>`<div class="desk-volume"><label for="level-${k}">${label}</label><output data-level="${k}" for="level-${k}">${Math.round(val*100)}%</output><input id="level-${k}" type="range" data-audio="${k}" min="0" max="1" step=".01" value="${safe(val)}"></div>`;
function setting(){
 setMarkup('settings',desk('settings','せってい','音や画面を、自分があそびやすいように整えよう。',`
 <div class="desk-settings-grid">
 <section class="desk-panel setting-music"><h2><span aria-hidden="true">♪</span> 音楽</h2>
 <label class="desk-select"><span>島の曲</span><select data-audio="bgmIsland">${bgChoices(settings.bgmIsland||'bgm-01')}</select></label>
 <label class="desk-select"><span>あそぶときの曲</span><select data-audio="bgmPlay">${bgChoices(settings.bgmPlay||'bgm-04')}</select></label>
 ${volume('bgm','音楽の音量',settings.bgm??.34)}${toggle('音楽を止める','data-audio="muteMusic"',settings.muteMusic)}
 <details><summary>曲のもとになった名曲</summary><ul>${soundCatalog.assets.filter(a=>a.melodySource).map(a=>`<li><strong>${safe(a.title)}</strong><br>${safe(a.melodySource)}</li>`).join('')}</ul><p class="small"><a href="assets/audio/credits.md">楽譜と編曲の出典</a></p></details></section>
 <section class="desk-panel setting-effects"><h2><span aria-hidden="true">✦</span> 効果音</h2>
 <p class="small">正解したときや、キーを打つときの音です。</p>
 ${volume('sfx','効果音の音量',settings.sfx??.40)}${toggle('効果音を止める','data-audio="muteEffects"',settings.muteEffects)}${toggle('打つ音を鳴らす','data-audio="keyEffects"',settings.keyEffects!==false)}</section>
 <section class="desk-panel setting-access"><h2><span aria-hidden="true">◐</span> 見やすさ</h2>
 ${toggle('画面の動きをひかえめにする','id="reduced"',settings.reduced)}</section>
 <section class="desk-panel setting-backup"><h2><span aria-hidden="true">↓</span> 記録のバックアップ</h2>
 <p class="small">記録とチケットをファイルに保存できます。</p>
 <div class="controls">${button('export','記録を書き出す')}${button('import','記録を読み込む')}</div>
 <input type="file" id="import-file" accept=".json,application/json" hidden><p id="settings-msg" role="status"></p></section>
 </div>`));main.querySelector('#desk-title')?.focus({preventScroll:true});
}
function dl(contents,name){const url=URL.createObjectURL(new Blob([contents],{type:'application/json'}));const a=document.createElement('a');a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),250);}
function activate(id){const el=main.querySelector('[data-facility="'+id+'"]');if(!el||el.getAttribute('aria-disabled')==='true')return;
 if(selected===id&&available.has(id))return prep();selected=id;home();main.querySelector('[data-facility="'+id+'"]')?.focus();}
main.addEventListener('click',async e=>{
 const facility=e.target.closest('[data-facility]');if(facility)return activate(facility.dataset.facility);
 const t=e.target.closest('[data-act]')?.dataset.act;if(!t)return;
 if(!t.startsWith('quiz-choice-')){void allowAudio();sfx('sfx-menu');}
 try{
 if(t==='enter-island'){settings.seenIntro=true;await database.putSettings({seenIntro:true});if(requestedCourse&&selected===requestedCourse)prep();else home();}
 else if(t==='title-settings'){setting();}
 else if(t==='home'){if(!database){location.reload();return;}snapshot=await database.read();if(!settings.seenIntro)titlePage();else home();}
 else if(t==='cancel'){countVersion++;home();}
 else if(t==='settings')setting();
 else if(t==='prep')prep();
 else if(t==='quiz-start'&&['prep','quiz-result'].includes(phase))runQuiz();
 else if(t==='quiz-review'&&phase==='quiz-result')runQuiz(quiz.answers.filter(x=>!x.correct).map(x=>x.item));
 else if(t.startsWith('quiz-choice-'))chooseQuiz(Number(t.slice(12)));
 else if(t==='quiz-next')nextQuiz();
 else if(t==='start'||t==='practice')start(t==='practice'?'practice':'normal');
 else if(t==='shark-quick'&&sharkCourse())start('practice',null,true);
 else if(t==='saved')await savedGames();
 else if(t.startsWith('resume-')){const a=(await database.read()).actives.find(x=>x.id===t.slice(7));if(a){selected=a.course;start('practice',a);}else await savedGames();}
 else if(t==='submit')submit();
 else if(t==='pause')pause('この回は練習としてつづけられます。');
 else if(t==='go-on'){markPractice('pause');play.segment=performance.now();play.lastM=play.segment;play.lastW=Date.now();notice='';showPlay();beginLoop();}
 else if(t==='hint'){if(!originActive()||discontinuity())return;markPractice('hint');play.usedHint=true;let q=play.questions[play.index];notice=play.input==='number'?'答えのめやす：'+q.canonical.values.join(' ／ '):'ヒント：'+(q.region||schoolQuestionContext(q)||q.explanation||'')+'　読み：'+kanaDisplay(q.answer,settings.script);showPlay();database.saveActive(checkpoint()).catch(()=>{});}
 else if(t==='retry-save')saveResult();
 else if(t==='export-result')dl(database.exportRecovery(temporaryResult,snapshot.profileId),'keyboardinuts-pending-result.json');
 else if(t==='tickets')await tickets();
 else if(t==='records')await records();
 else if(t.startsWith('claim-'))choose(t.slice(6));
 else if(t.startsWith('choose-')){const m=t.match(/^choose-(mom|dad)-(.+)$/);const c=await database.claim(m[2],m[1]);if(c.status==='claimed')sfx('sfx-ticket');tickets();}
 else if(t.startsWith('confirm-')){const id=t.slice(8);setMarkup('confirm',top(true)+'<div class="shell card"><h1>このチケットを使った？</h1><p>親子でたしかめてから押してください。</p>'+button('use-'+id,'つかった','primary')+' '+button('tickets','まだ')+'</div>');}
 else if(t.startsWith('use-')){await database.use(t.slice(4));tickets();}
 else if(t==='export')dl(await database.exportData(),'keyboardinuts-backup.json');
 else if(t==='import')main.querySelector('#import-file')?.click();
 }catch(err){pausedError(err.message);}
});
main.addEventListener('change',async e=>{
 const t=e.target;if(t.name==='shark-level'){const picked=sharkLevels.find(l=>l.id===t.value);if(picked)sharkLevel=picked;return;}if(t.dataset.mathUnit){if(t.checked)mathUnitSet.add(t.dataset.mathUnit);else mathUnitSet.delete(t.dataset.mathUnit);database?.putSettings({mathUnits:[...mathUnitSet]}).catch(()=>{});return;}
 if(t.id==='math-format'){mathFormat=t.value;showPlay();return;}
 if(t.dataset.audio){const key=t.dataset.audio;settings[key]=t.type==='checkbox'?t.checked:t.type==='range'?Number(t.value):t.value;configureAudio(settings);database?.putSettings({[key]:settings[key]}).catch(()=>{});}
 if(t.name==='input'||t.name==='script'){settings[t.name]=t.value;ready=apple();main.querySelector('#try').value='';main.querySelector('#test-msg').textContent=baseTryHelp+(settings.input==='roma'?' '+romanHelp:'');database?.putSettings({[t.name]:t.value}).catch(()=>{});}
 if(t.id==='reduced'){settings.reduced=t.checked;document.body.classList.toggle('reduced',t.checked);database?.putSettings({reduced:t.checked}).catch(()=>{});}
 if(t.id==='import-file'&&t.files[0]){
  try{const restored=await database.restore(await t.files[0].text());snapshot=await database.read();settings=snapshot.settings;mathUnitSet=new Set(settings.mathUnits??DEFAULT_MATH_UNITS);configureAudio(settings);if(restored.recovered){lastResult=restored.recovered;selected=lastResult.course;result();}else{setting();main.querySelector('#settings-msg').textContent=restored.merged?'記録を追加しました。今の設定はそのままです。':'記録と設定を読み込みました。以前に使った券がないか、親子で確認してください。';}}
  catch(err){main.querySelector('#settings-msg').textContent=err.message;}
 }
});
main.addEventListener('beforeinput',e=>{
 const el=e.target;if(!originActive()||!el.dataset.number)return;
 if(e.isComposing||composing||/composition/i.test(e.inputType||'')||(e.data!==null&&e.data!==undefined&&!/^[0-9.]+$/.test(e.data.normalize('NFKC'))))e.preventDefault();
});
main.addEventListener('input',e=>{
 const el=e.target;
 if(phase==='settings'&&el.matches('input[type="range"][data-audio]')){
  const label=main.querySelector('[data-level="'+el.dataset.audio+'"]');if(label)label.textContent=Math.round(Number(el.value)*100)+'%';return;
 }
 if(!originActive()||!el.dataset.number)return;
 if(e.isComposing||composing||/composition/i.test(e.inputType||'')||!/^[0-9.]*$/.test(el.value.normalize('NFKC'))){el.value=mathAnswer[el.dataset.number]||'';return;}
 const n=el.value.normalize('NFKC');if(n!==el.value)el.value=n;
 mathAnswer[el.dataset.number]=n;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&originActive())pause('画面を離れたので、次は練習としてつづけます。',play.lastM,'away');});
document.addEventListener('compositionstart',()=>{composing=true;});
document.addEventListener('compositionend',e=>{composing=false;compositionEat=true;if(originActive()&&e.target.dataset.number)e.target.value=mathAnswer[e.target.dataset.number]||'';});
document.addEventListener('keyup',e=>{if(e.key==='Enter'){lockedEnter=false;compositionEat=false;}if(e.key==='Escape')lockedEsc=false;},true);
document.addEventListener('keydown',e=>{
 if((e.target===output()||e.target?.id==='try'||e.target?.dataset?.number)&&(composing||e.isComposing||e.keyCode===229)){
  if(e.key==='Enter')lockedEnter=true;if(e.key==='Escape')lockedEsc=true;
  if(originActive())feedback('日本語入力をオフにして、半角英数キーで打ってね。',false);else if(phase==='prep')main.querySelector('#test-msg').textContent=baseTryHelp;return;
 }
 if(e.key==='Enter'&&(lockedEnter||e.repeat||(compositionEat&&(e.target===output()||e.target?.id==='try'||e.target?.dataset?.number)))){e.preventDefault();return;}
 if(e.key==='Escape'&&(lockedEsc||e.repeat)){e.preventDefault();return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(phase==='quiz'&&!e.isComposing&&/^[1-4]$/.test(e.key)){
  e.preventDefault();if(!e.repeat)chooseQuiz(Number(e.key)-1);return;
 }
 if(phase==='home'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&e.target.closest('[data-facility]')){
  e.preventDefault();let n=allFacilities.findIndex(f=>f[0]===e.target.dataset.facility);const live=available.size;n=(n+(['ArrowLeft','ArrowUp'].includes(e.key)?live-1:1))%live;main.querySelectorAll('[data-facility]')[n].focus();return;
 }
 if(originActive()&&e.key==='Escape'){lockedEsc=true;e.preventDefault();return pause('練習としてつづけられます。');}
 if(phase==='prep'&&e.target.id==='try'){
  if(e.key==='Backspace'){e.preventDefault();ready=erase(ready);}
  else if(e.key==='Enter'){e.preventDefault();lockedEnter=true;if(settings.input==='roma')ready=finalize(ready);}
  else if(e.repeat)return;
  else if(settings.input==='jis'){const next=kanaPush(ready,e.code,e.shiftKey);if(next===ready)return;e.preventDefault();ready=next;}
  else if(/^[a-zA-Z'-]$/.test(e.key)){e.preventDefault();ready=romanPush(ready,e.key);}
  e.target.value=shownReading(ready,settings.input);
  main.querySelector('#test-msg').textContent=baseTryHelp+(settings.input==='roma'?' '+romanHelp:'');return;
 }
 if(originActive()&&e.target.dataset.number){
  if(e.key==='Enter'){e.preventDefault();lockedEnter=true;let fs=[...main.querySelectorAll('[data-number]')],i=fs.indexOf(e.target);if(i+1<fs.length){fs[i+1].focus();return;}return submit();}
  return;
 }
 if(!originActive()||e.target!==output())return;
 if(e.key==='Enter'){e.preventDefault();lockedEnter=true;return submit();}
 if(e.key==='Backspace'){e.preventDefault();answer=erase(answer);outputAnswer();feedback(play.input==='roma'&&answer.pending==='n'?romanHelp:basePlayHelp,false);return;}
 if(e.repeat)return;
 if(play.input==='jis'){const x=kanaPush(answer,e.code,e.shiftKey);if(x===answer)return;e.preventDefault();answer=x;outputAnswer();sfx('sfx-key');}
 else if(/^[a-zA-Z'-]$/.test(e.key)){e.preventDefault();answer=romanPush(answer,e.key);outputAnswer();feedback(answer.pending==='n'?romanHelp:basePlayHelp,false);sfx('sfx-key');}
},true);
document.addEventListener('drop',e=>{if(e.target===output()||e.target?.id==='try'||e.target?.dataset?.number)e.preventDefault();});
document.addEventListener('paste',e=>{if(e.target===output()||e.target?.id==='try'||e.target?.dataset?.number){e.preventDefault();if(originActive())feedback('答えはキーボードで打ってね。',false);}});
try{database=await store();snapshot=await database.read();settings=snapshot.settings;mathUnitSet=new Set(settings.mathUnits??DEFAULT_MATH_UNITS);configureAudio(settings);if(settings.seenIntro){if(requestedCourse&&selected===requestedCourse)prep();else home();}else titlePage();}
catch(e){readFailure=e;pausedError(e.message);}
