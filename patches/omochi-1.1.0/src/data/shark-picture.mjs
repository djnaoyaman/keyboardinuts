import {countReading,RULE_VERSION} from '../core/model.mjs';
export const SHARK_PICTURE_ID='sharkpic';
export const SHARK_STARTER_SCOPE='shark-starter-v1';
export const SHARK_PICTURE_SCOPE='shark-beginner-v1';
export const SHARK_STARTER_COUNT=3;
export const SHARK_PICTURE_COUNT=10;
const data=[
 ['whale-shark','ジンベエザメ','じんべえざめ','体に白い点と細いすじが並び、頭の前にとても幅広い口があります。','白い斑点が背中からひれまで並びます。頭の前にある、幅の広い口にも注目。'],
 ['great-white-shark','ホホジロザメ','ほほじろざめ','背中は濃い青灰色で、お腹は白く、尾は三日月のような形です。','濃い色の背中と白いお腹がくっきり。上下に大きく伸びる三日月形の尾も見てみよう。'],
 ['scalloped-hammerhead','アカシュモクザメ','あかしゅもくざめ','頭が左右に広がり、両はしに目があります。頭の前のふちに切れこみがあります。','左右に広い頭の前のふちを見てみよう。中心の切れこみと、左右に丸く張り出した形が目印。'] ,
 ['japanese-sawshark','ノコギリザメ','のこぎりざめ','のこぎりのように長い口先から、左右に細いひげが伸びています。','長い口先の両側にギザギザが並び、真ん中近くに一対のひげがあります。'],
 ['tiger-shark','イタチザメ','いたちざめ','灰色の体に黒っぽい縦じまがあり、口先は幅広く見えます。','黒っぽい縦じまに注目。若いうちはしまがはっきりしていて、大きくなると目立たなくなります。'],
 ['megamouth-shark','メガマウスザメ','めがまうすざめ','ずんぐりした頭の前に、とても大きな口があります。','頭の真ん前に大きな口があります。模様のない濃い背中や、小さい目も見てみよう。'],
 ['frilled-shark','ラブカ','らぶか','体がウナギのように細長く、短い頭の後ろにえらの切れ目が並びます。','ウナギのように長い体もサメの仲間。えらの切れ目は左右に6つずつあり、背びれは体の後ろに1枚です。'],
 ['goblin-shark','ミツクリザメ','みつくりざめ','平たく長い口先が突き出し、その下に口があります。','長く平たい口先と、その下の口を見てみよう。口は獲物を捕らえるとき前へ飛び出します。'],
 ['basking-shark','ウバザメ','うばざめ','とても大きな口を開け、頭の後ろには長いえらの切れ目が並びます。','大きく口を開けて泳ぎ、水の中の小さな生き物をこし取ります。頭を囲むほど長いえらも目印。'],
 ['japanese-bullhead-shark','ネコザメ','ねこざめ','丸みのある頭と、茶色い体に濃い帯があります。二枚の背びれが見えます。','丸い頭の上に目があり、二枚の背びれの前には短いとげがあります。']
];
const makePool=(rows,scope,dataVersion)=>Object.freeze(rows.map(([slug,displayName,answer,alt,explanation])=>Object.freeze({
 id:'shark-'+slug,display:'このサメの名前は？',picture:'sharks/'+slug+'.webp',
 displayName,answer,alternatives:Object.freeze([]),alt,explanation,course:SHARK_PICTURE_ID,
 scope,difficulty:'standard',answerChars:countReading(answer),
 ruleVersion:RULE_VERSION,dataVersion
})));

export const sharkPicturePool=makePool(data,SHARK_PICTURE_SCOPE,'shark-beginner-art-v1');
export const sharkStarterPool=makePool(data.slice(0,SHARK_STARTER_COUNT),SHARK_STARTER_SCOPE,'shark-starter-art-v1');
