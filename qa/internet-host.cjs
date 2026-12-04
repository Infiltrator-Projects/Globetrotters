'use strict';
// Live network integration: use the real Windows tunnel binary and a guest
// reached through the public HTTPS address, not a mocked tunnel.
const assert=require('node:assert/strict'),path=require('node:path');
const {makeHost}=require('../desktop/host-controller.cjs');
(async()=>{const host=makeHost({tunnelExe:path.resolve(__dirname,'../desktop/hosting/cloudflared.exe')});try{
 const info=await host.start({mode:'internet',name:'Internet Host',capacity:2});
 assert.match(info.publicURL,/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/);
 const call=async(base,endpoint,body,seat)=>{const r=await fetch(base+'/api/'+endpoint,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(seat?{'Authorization':'Bearer '+seat.token,'X-Room-Code':info.code}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});const d=await r.json();assert.equal(r.status,200,d.error);return d;};
 const invite=await fetch(info.publicURL+'/?room='+info.code,{signal:AbortSignal.timeout(15000)});assert.equal(invite.status,200);assert.ok((await invite.text()).includes('Host internet game'));
 const guest=await call(info.publicURL,'join',{name:'Internet Friend',code:info.code});assert.equal(guest.room.members.length,2);assert.equal((await call(info.publicURL,'rooms')).rooms.length,0);
 const state=await call(info.localURL,'start',{},info);const remote=await call(info.publicURL,'state',undefined,guest);assert.equal(state.room.revision,remote.room.revision);
 const actor=state.actor===0?info:guest,active=state.actor===0?state:remote,a=active.actions[0];const updated=await call(state.actor===0?info.localURL:info.publicURL,'action',{id:a.id,arg:a.arg,revision:state.room.revision},actor);
 assert.equal(updated.room.revision,state.room.revision+1);assert.equal((await call(info.publicURL,'state',undefined,guest)).room.revision,updated.room.revision);
 console.log('PASS live HTTPS: real tunnel, invite, private room, guest join, authoritative action and synchronized state');
 }finally{await host.stop();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
