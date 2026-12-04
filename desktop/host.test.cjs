'use strict';
const assert=require('node:assert/strict'),{makeHost,tunnelDiagnostic,establishTunnel}=require('./host-controller.cjs');
(async()=>{const attempts=[];assert.equal(await establishTunnel(async protocol=>{attempts.push(protocol);if(protocol==='auto')throw Error('transport timeout');return 'ready';},async()=>{}),'ready');assert.deepEqual(attempts,['auto','http2']);attempts.length=0;await assert.rejects(()=>establishTunnel(async protocol=>{attempts.push(protocol);throw Error('quick tunnel provisioning failed with status 429');},async()=>{}),/429/);assert.deepEqual(attempts,['auto']);assert.match(tunnelDiagnostic('INF Requesting new quick Tunnel\nERR provisioning failed with status 503'),/503/);assert.ok(!tunnelDiagnostic('ERR https://private-abc.trycloudflare.com/tunnel?token=secret').includes('private-abc'));const host=makeHost();let address;try{
 const info=await host.start({mode:'local',name:'Host',capacity:2});address=info.localURL;assert.match(address,/^http:\/\/127\.0\.0\.1:\d+$/);assert.equal(info.publicURL,null);assert.equal(info.data.room.public,false);assert.equal(info.data.room.members.length,1);
 const req=async(p,body,headers={})=>{const r=await fetch(address+'/api/'+p,{method:body?'POST':'GET',headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return [r.status,await r.json()];};
 assert.equal((await req('create',{name:'Intruder',capacity:2,public:true}))[0],403);assert.equal((await req('match',{name:'Intruder',capacity:2}))[0],403);assert.equal((await req('rooms'))[1].rooms.length,0);
 const [status,guest]=await req('join',{name:'Friend',code:info.code});assert.equal(status,200);assert.equal(guest.room.members.length,2);assert.notEqual(guest.token,info.token);
 const [started,state]=await req('start',{}, {'Authorization':'Bearer '+info.token,'X-Room-Code':info.code});assert.equal(started,200);assert.equal(state.room.started,true);
 assert.equal((await req('state',null,{'Authorization':'Bearer '+guest.token,'X-Room-Code':info.code}))[1].room.started,true);
 await assert.rejects(()=>host.start({mode:'local',name:'Other',capacity:2}));
 await host.stop();assert.equal(host.status(),null);await assert.rejects(()=>fetch(address+'/api/health'));address=null;
 await assert.rejects(()=>host.start({mode:'internet',name:'No binary',capacity:2}),/bundled Windows/);assert.equal(host.status(),null);
 console.log('PASS private embedded host: loopback only, guest join, remote creation blocked, start, shutdown and failure cleanup');
 }finally{await host.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
