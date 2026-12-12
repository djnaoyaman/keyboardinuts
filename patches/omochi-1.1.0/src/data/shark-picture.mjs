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

export const SHARK_MEDIUM_SCOPE='shark-intermediate-v1';
const intermediate=[
 ['sand-tiger-shark','シロワニ','しろわに','口から細長い歯がのぞき、背びれは二枚とも同じくらいの大きさです。','口を少し開けただけでも、針のような歯がのぞきます。背びれが二枚とも大きいのも目印。'],
 ['shortfin-mako','アオザメ','あおざめ','口先がとがり、背中は青く光るような色で、尾は三日月の形をしています。','とがった口先と、ずんぐりしていない体に注目。尾びれの上下は同じくらいに伸びます。'],
 ['blue-shark','ヨシキリザメ','よしきりざめ','細長く青い体から、細くて長い胸びれが弓のように伸びます。','アオザメと比べてみよう。ヨシキリザメは体が細く、胸びれがずっと長く伸びます。'],
 ['bull-shark','オオメジロザメ','おおめじろざめ','体が太く、短い口先は丸く、背びれの一枚目は大きく立っています。','とがっていない、短く丸い口先が目印。がっしりした体を横から見比べてみよう。'],
 ['zebra-shark','トラフザメ','とらふざめ','黄土色の体に黒い点が散らばり、尾びれがとても長く伸びます。','絵は成魚。子どものころのしま模様は、成長すると黒い点の模様に変わります。'],
 ['greenland-shark','ニシオンデンザメ','にしおんでんざめ','灰褐色の太い体に、二枚の小さな背びれがあります。口先は丸みがあります。','体の大きさに比べて、目も背びれも小さいサメです。冷たい北の海にすみます。'],
 ['common-thresher-shark','マオナガ','まおなが','尾びれの上半分が、むちのように長く曲がっています。','尾びれの上側は、尾を除いた体の長さに近いほど長くなります。'],
 ['blacktip-reef-shark','ツマグロ','つまぐろ','背びれの先が黒く、その下に明るいふちがあり、尾びれの下側の先も黒いです。','背びれと尾びれの先の黒に注目。ネムリブカでは目立つ部分が白なので、絵で比べられます。'],
 ['whitetip-reef-shark','ネムリブカ','ねむりぶか','灰色の体で、背びれと尾びれの上側の先が白く光るように見えます。','一枚目の背びれと、尾びれの上の先の白が目印。海底で体を休める姿も見られます。'],
 ['lemon-shark','レモンザメ','れもんざめ','少しくすんだ黄褐色の体で、大きさの近い背びれが二枚あります。','二枚の背びれは大きさがよく似ています。背中は黄色がかった茶色やオリーブ色です。']
];
export const sharkMediumPool=makePool(intermediate,SHARK_MEDIUM_SCOPE,'shark-intermediate-art-v1');
export const sharkLevels=Object.freeze([
 Object.freeze({id:'beginner',label:'初級',scope:SHARK_PICTURE_SCOPE,pool:sharkPicturePool}),
 Object.freeze({id:'intermediate',label:'中級',scope:SHARK_MEDIUM_SCOPE,pool:sharkMediumPool})
]);
export const sharkLevelFromScope=scope=>sharkLevels.find(l=>l.scope===scope)??null;
