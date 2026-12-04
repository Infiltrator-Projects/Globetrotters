'use strict';
const assert=require('node:assert/strict'),{Game}=require('./engine');
const levels=['beginner','intermediate','advanced','expert'];
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
const legacy=new Game([{ai:true},{ai:true}],rng(12));delete legacy.s.players[0].skill;delete legacy.s.players[0].avatar;assert.equal(Game.load(legacy.s).s.players[0].skill,'advanced');
let winners=Object.fromEntries(levels.map(x=>[x,0])),finished=0,decisions=new Set();
for(let seed=1;seed<=16;seed++){const random=rng(seed*7211),g=new Game(levels.map((_,i)=>({ai:true,skill:levels[(i+seed)%4],avatar:i})),random);for(let k=0;k<10000&&g.s.phase!=='won';k++){const a=g.aiAction();assert(g.actions().some(b=>b.id===a.id&&JSON.stringify(b.arg)===JSON.stringify(a.arg)));g.act(a.id,a.arg);if(k%101===0){const restored=Game.load(g.s,random);assert.deepEqual(restored.s.players.map(p=>[p.skill,p.avatar]),g.s.players.map(p=>[p.skill,p.avatar]));}}if(g.s.phase==='won'){finished++;winners[g.s.players[g.s.winner].skill]++;}}
// Same public position and same seeded randomness; different levels must produce actual different choices.
for(let seed=1;seed<=40;seed++){const g=new Game([{ai:true},{ai:true}],rng(seed));g.s.phase='ready';g.p.home=g.p.loc='Los Angeles';g.p.cash=850;for(const skill of levels){g.p.skill=skill;g.random=rng(seed);decisions.add(skill+':'+g.aiAction().id);}}
assert(finished>=15);assert([...decisions].filter(x=>x.startsWith('beginner:')).length>1);console.log('PASS mixed-skill games:',finished+'/16',JSON.stringify(winners),'decision variations:',[...decisions].join(', '));
