'use strict';
// A private, loopback-only server plus an optional temporary outbound HTTPS tunnel.
// No shell, arbitrary command, user-selected executable, or arbitrary local target.
const {createServer}=require('../online/server.cjs');
const {spawn}=require('node:child_process'),{randomBytes,createHash}=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const TUNNEL_SHA='555b46c85582461d189cac30d14ad05480d612613801be9f110b8ce08c5b2113';
// Preserve useful failure details, but never display credentials, provisioning
// URLs with query strings, or the private invitation hostname in error output.
function tunnelDiagnostic(output){
 const clean=String(output).replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'');
 const lines=clean.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!/Settings:|Credentials:|Token:|Secret:/i.test(s));
 const relevant=lines.filter(s=>/\b(ERR|FTL|error|failed|failure|denied|timeout|refused|unable|blocked|status [45]\d\d|rate limit)\b/i.test(s)&&!/origin cert|ICMP proxy/i.test(s));
 return (relevant.length?relevant:lines.filter(s=>!/Thank you for trying|Your quick Tunnel|Requesting new quick|^[-+| ]+$/.test(s))).slice(-4).join(' · ')
  .replace(/https?:\/\/[^\s"'<>]+/gi,s=>{try{const u=new URL(s);return u.hostname.endsWith('.trycloudflare.com')?'[invitation address]':u.origin+u.pathname;}catch{return '[address]';}})
  .replace(/\b[A-Za-z0-9_-]{48,}(?:\.[A-Za-z0-9_-]+)*/g,'[redacted]').slice(0,1400);
}
function rateLimited(message){
 return /\b429\b|rate limit|too many requests/i.test(message);
}
function retryableTunnel(message){
 return !/\b(401|403)\b|unauthori[sz]ed|access denied|permission denied|unknown flag|flag provided but not defined|invalid configuration|certificate signed by unknown authority|Hosting was stopped/i.test(message);
}
async function terminateChild(child){
 if(!child||child.exitCode!==null||child.signalCode!==null)return;
 const closed=once(child,'close').catch(()=>{});
 if(!child.killed)child.kill();
 await Promise.race([closed,delay(2500)]);
}
// Rate limits apply to provisioning, not the transport. Back off without
// switching protocols; only transport failures warrant HTTP/2 fallback.
// Keep retries bounded and preserve cancellation and permanent errors.
async function establishTunnel(attempt,wait=delay){
 const failures=[];
 const backoffs=[15000,30000,60000];
 let protocol='auto',rateRetries=0;
 for(;;){
  try{return await attempt(protocol);}
  catch(e){
   failures.push(protocol+': '+e.message);
   if(!retryableTunnel(e.message))break;
   if(rateLimited(e.message)){
    if(rateRetries===backoffs.length)break;
    await wait(backoffs[rateRetries++]);
    continue;
   }
   if(protocol==='http2')break;
   protocol='http2';
   await wait(2000);
  }
 }
 throw Error('Unable to start internet hosting. '+failures.join(' | '));
}
function makeHost({tunnelExe}={}){
 let current=null,starting=false;
 async function request(url,opts={}){const res=await fetch(url,{...opts,signal:AbortSignal.timeout(5000),redirect:'error'});const data=await res.json();if(!res.ok)throw Error(data.error||'Hosting server request failed');return data;}
 async function stop(){const c=current;current=null;if(!c)return; await terminateChild(c.child);if(c.server){c.server.closeAllConnections();await new Promise(resolve=>c.server.close(()=>resolve()));}if(c.temp)await fs.rm(c.temp,{recursive:true,force:true}).catch(()=>{});}
 async function publicTunnel(c,local){
  if(!tunnelExe)throw Error('Internet hosting is available in the bundled Windows edition.');
  const binary=await fs.readFile(tunnelExe);if(createHash('sha256').update(binary).digest('hex')!==TUNNEL_SHA)throw Error('The bundled tunnel failed its integrity check. Re-extract the official ZIP.');
  c.temp=await fs.mkdtemp(path.join(os.tmpdir(),'globetrotters-tunnel-'));const config=path.join(c.temp,'config.yml');await fs.writeFile(config,'{}\n');
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^TUNNEL_/i.test(k)));
  return establishTunnel(async protocol=>{
   if(current!==c)throw Error('Hosting was stopped.');
   const child=spawn(tunnelExe,['tunnel','--config',config,'--no-autoupdate','--protocol',protocol,'--metrics','127.0.0.1:0','--url',local],{shell:false,windowsHide:true,cwd:c.temp,env,stdio:['ignore','pipe','pipe']});c.child=child;
   let output='',origin=null,closed=false,exitCode=null,exitSignal=null,spawnError=null,lastProbe='';
   function read(chunk){output=(output+chunk.toString()).slice(-24000);const m=output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);if(m)origin=m[0].toLowerCase();}
   child.stdout.on('data',read);child.stderr.on('data',read);
   child.on('error',e=>{spawnError=e;});child.on('close',(code,signal)=>{closed=true;exitCode=code;exitSignal=signal;if(current===c&&c.child===child&&c.info)c.info.publicURL=null;});
   let ready=false;
   try{
    const deadline=Date.now()+55000;
    while(Date.now()<deadline){
     if(current!==c)throw Error('Hosting was stopped.');
     if(spawnError)throw Error('Tunnel could not start: '+spawnError.message);
     if(closed)throw Error('Tunnel exited ('+(exitSignal||(exitCode??'unknown'))+'). '+(tunnelDiagnostic(output)||'No diagnostic output from the tunnel.'));
     if(origin){try{const health=await request(origin+'/api/health');if(health.instanceId===c.id&&health.protocol===1){ready=true;return origin;}lastProbe='Public endpoint has not reached this game server yet.';}catch(e){lastProbe=String(e.cause?.code||e.message).slice(0,200);}}
     await delay(700);
    }
    throw Error('Tunnel readiness timed out. '+[tunnelDiagnostic(output),lastProbe].filter(Boolean).join(' · '));
   }finally{if(!ready)await terminateChild(child);}
  },async ms=>{
   const deadline=Date.now()+ms;
   while(Date.now()<deadline){
    if(current!==c)throw Error('Hosting was stopped.');
    await delay(Math.min(250,Math.max(0,deadline-Date.now())));
   }
  });
 }
 async function start(options){
  if(starting||current)throw Error('A game is already being hosted. Stop it before starting another.');
  if(!options||!['internet','local'].includes(options.mode))throw Error('Choose a hosting mode.');
  starting=true;const c={id:randomBytes(24).toString('hex'),key:randomBytes(32).toString('hex'),server:null,child:null,temp:null,info:null};current=c;
  try{
   c.server=createServer({hostKey:c.key,instanceId:c.id});c.server.listen(0,'127.0.0.1');await once(c.server,'listening');
   const local='http://127.0.0.1:'+c.server.address().port;
   const data=await request(local+'/api/create',{method:'POST',headers:{'Content-Type':'application/json','X-Host-Key':c.key},body:JSON.stringify({name:options.name,capacity:options.capacity,public:false})});
   const publicURL=options.mode==='internet'?await publicTunnel(c,local):null;
   c.info={localURL:local,publicURL,code:data.room.code,token:data.token,data,mode:options.mode};
   return c.info;
  }catch(e){await stop();throw e;}finally{starting=false;}
 }
 return {start,stop,status:()=>current?.info||null};
}
module.exports={makeHost,TUNNEL_SHA,tunnelDiagnostic,establishTunnel,retryableTunnel};
