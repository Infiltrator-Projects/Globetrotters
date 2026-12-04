'use strict';
const {chromium}=require('playwright'),{createServer}=require('./server.cjs'),{Game,Board}=require('../playtest/engine.js'),{once}=require('node:events'),assert=require('node:assert/strict');
// A real engine fixture with a known next Adventure; no client-side result injection.
const server=createServer({randomSource:()=>.25,gameFactory:(config,rng)=>{
 const game=new Game(config,rng),s=game.s;s.i=0;s.phase='adventure';s.players[0].home='London';s.players[0].loc='London';s.players[1].home='Tokyo';s.players[1].loc='Tokyo';const id=Board.effects.findIndex(e=>e[0]==='special_gain');assert.ok(id>=0);s.adventures[1]=[id,...s.adventures[1].filter(x=>x!==id)];return game;
}});
(async()=>{server.listen(0,'127.0.0.1');await once(server,'listening');const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{browser=await chromium.launch({headless:true,args:['--disable-gpu']});const pages=await Promise.all([browser.newPage({viewport:{width:1600,height:1000},reducedMotion:'reduce'}),browser.newPage({viewport:{width:1600,height:1000},reducedMotion:'reduce'})]);const [a,b]=pages,errors=[];
 for(const [i,p] of pages.entries()){p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Online event presentation'))errors.push(m.text());});await p.goto(url);await p.evaluate(i=>{popupPrefs.memory.checked=true;popupPrefs.key.checked=true;popupPrefs.adventure.checked=i===0;popupPrefs.dice.checked=true;cameraMode='flat';camera.value='flat';},i);await p.locator('#onlineMultiplayer').click();await p.locator('#onlineName').fill(i?'Guest':'Host');}
 await a.locator('#onlinePrivate').click();await a.waitForFunction(()=>onlineSession?.view?.room?.code);const code=await a.evaluate(()=>onlineSession.code);await b.locator('#onlineCode').fill(code);await b.locator('#onlineJoin').click();await a.locator('#onlineStart').click();for(const p of pages)await p.locator('#playingBoard').waitFor();
 await b.locator('#onlineFollow').selectOption('0');assert.equal(await b.evaluate(()=>mapHost.dataset.focusPlayer),'0');
 await a.waitForFunction(()=>!busy&&!onlineSending);await a.getByRole('button',{name:'Draw Adventure',exact:true}).click();
 await a.locator('#cinemaOverlay.visible .adventure-face').waitFor();await b.locator('#cinemaOverlay.visible .special-memory').waitFor();
 await a.locator('#cinemaOverlay [data-cinema-advance]').evaluate(el=>el.click());await a.locator('#cinemaOverlay.visible .special-memory').waitFor();
 for(const p of pages){assert.equal(await p.locator('#cinemaOverlay.visible .special-memory').evaluate(el=>el.style.getPropertyValue('--memory')),await p.evaluate(()=>g.s.players[0].color));await p.locator('#cinemaOverlay [data-cinema-advance]').evaluate(el=>el.click());await p.locator('#cinemaOverlay.visible [data-kind="key"]').waitFor();await p.locator('#cinemaOverlay [data-cinema-advance]').evaluate(el=>el.click());await p.waitForFunction(()=>!busy&&!onlineSending);}
 assert.deepEqual(await a.evaluate(()=>g.s.players[0].keys),['London']);assert.deepEqual(await b.evaluate(()=>g.s.players[0].keys),['London']);
 // A real server roll followed by a real travel action, with remote camera pinned.
 await a.getByRole('button',{name:'Roll 12-sided movement die',exact:true}).click();
 for(const p of pages){await p.locator('#cinemaOverlay.visible [data-kind="dice"]').waitFor();assert.equal(await p.locator('#cinemaOverlay .feel-result').innerText(),'4');await p.locator('#cinemaOverlay [data-cinema-advance]').evaluate(el=>el.click());await p.waitForFunction(()=>!busy&&!onlineSending);}
 const action=await a.evaluate(()=>onlineSession.view.actions.find(x=>x.id==='move'&&L[x.arg].type==='regional_city'));assert.ok(action);await a.evaluate(a=>dispatch(a),action);
 for(const p of pages)await p.waitForFunction(dest=>!busy&&!onlineSending&&g.s.players[0].loc===dest,action.arg);
 assert.equal(await b.evaluate(()=>mapHost.dataset.focusPlayer),'0');assert.equal(await b.evaluate(()=>document.getElementById('onlineFollow').value),'0');
 const snap=await b.evaluate(async()=>onlineRequest(onlineSession.url,'state?since='+ (onlineSession.view.room.revision-2),undefined,onlineSession));assert.equal(snap.transitions.length,2);assert.equal(snap.transitions[0].action.id,'roll');assert.equal(snap.transitions[1].action.id,'move');assert.ok(snap.transitions.every(e=>e.state.deck.every(t=>t.a==='Hidden')&&e.state.adventures.flat().every(x=>x===null)));
 assert.deepEqual(errors,[]);console.log('PASS online presentation: per-player popup settings, actual Adventure and dice, player-coloured Memory, London Key, pinned remote camera and ordered private history');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
