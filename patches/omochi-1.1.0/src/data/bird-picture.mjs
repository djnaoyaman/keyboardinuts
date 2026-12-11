import {countReading,RULE_VERSION} from '../core/model.mjs';
import {rows} from './bird-picture-guide.mjs?v=1.1.1';
export const BIRD_PICTURE_ID='birdpic';
export const BIRD_PICTURE_COUNT=10;
export const BIRD_PICTURE_SCOPE='omochi-guide-v1';
export const BIRD_PICTURE_DATA='omochi-guide-art-v1';
export const BIRD_GUIDE='https://djnaoyaman.github.io/buncho-ureshi/game/';
export const birdPicturePool=Object.freeze(rows.map(row=>Object.freeze({
 id:'omochi-'+row.id, display:'この鳥の名前は？', answer:row.reading, alternatives:row.alternatives??[],
 displayName:row.name, picture:row.picture, alt:'おもちの文鳥ぐらしの図鑑から出題。まるい頭、くちばし、羽の色や模様を観察してみよう。',
 explanation:row.note||'', guide:row.guide||BIRD_GUIDE,
 course:BIRD_PICTURE_ID, scope:BIRD_PICTURE_SCOPE,difficulty:'standard',
 answerChars:countReading(row.reading),ruleVersion:RULE_VERSION,dataVersion:BIRD_PICTURE_DATA
})));
