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
assert.equal(credits.birds.length,35);
assert.equal(birdPicturePool.length,35);
assert.equal(new Set(birdPicturePool.map(x=>x.id)).size,35);
assert.equal(new Set(birdPicturePool.map(x=>x.answer)).size,35);
let seed=20261212;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<100;i++) assert.equal(new Set(draw(birdPicturePool,10,random).map(x=>x.id)).size,10);
for(const q of birdPicturePool){
 const c=credits.birds.find(x=>q.id==='omochi-'+x.id);
 assert(c);
 assert.equal(c.name,q.displayName);assert.equal(c.picture,q.picture);
 assert(!/カラス科|タカ科|ハヤブサ科|フクロウ科|メンフクロウ科|ミサゴ科|サギ科/.test(c.family));
 assert(c.artUrl.startsWith('https://djnaoyaman.github.io/buncho-ureshi/game-art/'));
 assert.equal(q.course,BIRD_PICTURE_ID);
 assert.equal(q.answerChars,countReading(q.answer));
 assert(isReading(q.answer));
 assert(checkReading(q.answer,q));
 for(const alt of q.alternatives){assert(isReading(alt));assert(checkReading(alt,q));}
 assert(!q.alt.includes(q.displayName));assert(!q.alt.includes(q.answer));
 const bytes=readFileSync(resolve(root,'assets',q.picture));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
}
console.log('35 source illustrations, readings, hashes and 100 unique 10-question samples checked.');
