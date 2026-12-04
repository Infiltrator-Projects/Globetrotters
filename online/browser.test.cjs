'use strict';
const {chromium}=require('playwright'),{createServer}=require('./server.cjs'),{once}=require('node:events'),assert=require('node:assert/strict');
(async()=>{const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{browser=await chromium.launch({headless:true,args:['--disable-gpu']});const a=await browser.newPage({viewport:{width:1600,height:1000},reducedMotion:'reduce'}),b=await browser.newPage({viewport:{width:1600,height:1000},reducedMotion:'reduce'});const errors=[];for(const p of [a,b]){p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);await p.goto(url);await p.locator('#onlineMultiplayer').click();}
 await a.locator('#onlineName').fill('Alice');await a.locator('#onlinePrivate').click();await a.waitForFunction(()=>onlineSession?.view?.room?.code);const code=await a.evaluate(()=>onlineSession.code);
 await b.locator('#onlineName').fill('Bob');await b.locator('#onlineCode').fill(code);await b.locator('#onlineJoin').click();await a.locator('#onlineStart').click();for(const p of [a,b])await p.locator('#playingBoard').waitFor();const actor=(await a.evaluate(()=>onlineSession.view.actor))===0?a:b,other=actor===a?b:a;
 assert.equal(await other.locator('#actions button').count(),0);const rev=await actor.evaluate(()=>onlineSession.view.room.revision);await actor.locator('#actions button').first().evaluate(el=>el.click());
 await other.waitForFunction(r=>onlineSession.view.room.revision>r,rev);await actor.waitForFunction(r=>onlineSession.view.room.revision>r,rev);
 assert.deepEqual(await a.evaluate(()=>g.s.players.map(p=>[p.name,p.home,p.loc,p.cash])),await b.evaluate(()=>g.s.players.map(p=>[p.name,p.home,p.loc,p.cash])));assert.equal(await a.evaluate(()=>localStorage.getItem('gt-checkpoint-v2')),null);await b.reload();await b.locator('#onlineMultiplayer').click();await b.locator('#onlineReconnect').click();await b.locator('#playingBoard').waitFor();assert.equal(await b.evaluate(()=>onlineSession.view.room.code),code);assert.deepEqual(errors,[]);
 console.log('PASS two independent clients: private room, remote turn, synchronized board and reconnect; offline checkpoint preserved');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
