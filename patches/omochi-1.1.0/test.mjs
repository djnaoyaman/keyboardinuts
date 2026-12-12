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

const {sharkPicturePool,SHARK_PICTURE_ID,SHARK_PICTURE_COUNT,SHARK_PICTURE_SCOPE}=await src('src/data/shark-picture.mjs');
const {resultRule}=await src('src/core/model.mjs');
const sharkArt=JSON.parse(readFileSync(resolve(root,'assets/sharks/credits.json'),'utf8')).items;
assert.equal(SHARK_PICTURE_COUNT,3);
assert.equal(new Set(sharkPicturePool.map(x=>x.answer)).size,3);
assert.equal(new Set(sharkPicturePool.map(x=>x.id)).size,3);
assert.equal(sharkArt.length,3);
const roman=['jinbeezame','hohojirozame','akashumokuzame'];
for(const [i,q] of sharkPicturePool.entries()){
 const c=sharkArt[i],bytes=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(q.course,SHARK_PICTURE_ID);
 assert.equal(q.scope,SHARK_PICTURE_SCOPE);
 assert.equal(c.name,q.displayName);
 assert.equal(q.answerChars,countReading(q.answer));
 assert.equal(romanResolve(roman[i],{finish:true}).kana,q.answer);
 assert.equal(checkReading(q.answer,q).ok,true);
 assert.equal(checkReading(sharkPicturePool[(i+1)%3].answer,q).ok,false);
 assert(!q.alt.includes(q.displayName)&&!q.alt.includes(q.answer));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
}
for(let i=0;i<100;i++)assert.equal(new Set(draw(sharkPicturePool,3,random).map(q=>q.id)).size,3);
assert.equal(resultRule({mode:'practice',previous:null,score:99999}).right,false);
const game=readFileSync(resolve(root,'src/ui/game.mjs'),'utf8');
assert(game.includes("if(sharkPreview())mode='practice';"));
assert(game.includes("SHARK_PICTURE_ID,'サメの絵あて'"));
console.log('3 shark images, exact romaji, no duplicate questions and practice-only ticket policy checked.');
