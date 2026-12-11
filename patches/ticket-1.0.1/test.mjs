import assert from 'node:assert/strict';
import {resultRule,ticketTarget,score10} from './src/core/model.mjs';
const earns=(s,previous=null,mode='normal')=>resultRule({score:s,previous,mode}).right;
for(const [score,previous,mode,expected] of [[600,null,'normal',false],[601,null,'normal',true],[619,580,'normal',true],[625,625,'normal',false],[626,625,'normal',true],[2500,null,'practice',false]])assert.equal(earns(score,previous,mode),expected);
assert.equal(ticketTarget(625),626);
assert.equal(score10(60,59999),600);
assert.equal(score10(60,59900),601);
console.log('Ticket threshold, ties, and practice exclusion passed');
