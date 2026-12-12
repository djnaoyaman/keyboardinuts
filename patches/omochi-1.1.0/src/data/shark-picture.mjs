import {countReading,RULE_VERSION} from '../core/model.mjs';
export const SHARK_PICTURE_ID='sharkpic';
export const SHARK_PICTURE_SCOPE='shark-starter-v1';
export const SHARK_PICTURE_COUNT=3;
const data=[
 ['whale-shark','ジンベエザメ','じんべえざめ','体に白い点と細いすじが並び、頭の前にとても幅広い口があります。','白い斑点が背中からひれまで並びます。頭の前にある、幅の広い口にも注目。'],
 ['great-white-shark','ホホジロザメ','ほほじろざめ','背中は濃い青灰色で、お腹は白く、尾は三日月のような形です。','濃い色の背中と白いお腹がくっきり。上下に大きく伸びる三日月形の尾も見てみよう。'],
 ['scalloped-hammerhead','アカシュモクザメ','あかしゅもくざめ','頭が左右に広がり、両はしに目があります。頭の前のふちに切れこみがあります。','左右に広い頭の前のふちを見てみよう。中心の切れこみと、左右に丸く張り出した形が目印。']
];
export const sharkPicturePool=Object.freeze(data.map(([slug,displayName,answer,alt,explanation])=>Object.freeze({
 id:'shark-'+slug,display:'このサメの名前は？',picture:'sharks/'+slug+'.webp',
 displayName,answer,alternatives:Object.freeze([]),alt,explanation,course:SHARK_PICTURE_ID,
 scope:SHARK_PICTURE_SCOPE,difficulty:'standard',answerChars:countReading(answer),
 ruleVersion:RULE_VERSION,dataVersion:'shark-starter-art-v1'
})));
