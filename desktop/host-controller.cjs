'use strict';
// A private, loopback-only server plus an optional temporary outbound HTTPS tunnel.
// No shell, arbitrary command, user-selected executable, or arbitrary local target.
const {createServer}=require('../online/server.cjs');
const {spawn}=require('node:child_process'),{randomBytes,createHash}=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const TUNNEL_SHA='555b46c85582461d189cac30d14ad05480d612613801be9f110b8ce08c5b2113';
function makeHost({tunnelExe}={}){
 let current=null,starting=false;
 async function request(url,opts={}){const res=await fetch(url,{...opts,signal:AbortSignal.timeout(5000),redirect:'error'});const data=await res.json();if(!res.ok)throw Error(data.error||'Hosting server request failed');return data;}
 async function stop(){const c=current;current=null;if(!c)return; if(c.child&&!c.child.killed)c.child.kill();if(c.server){c.server.closeAllConnections();await new Promise(resolve=>c.server.close(()=>resolve()));}if(c.temp)await fs.rm(c.temp,{recursive:true,force:true}).catch(()=>{});}
 async function publicTunnel(c,local){
  if(!tunnelExe)throw Error('Internet hosting is available in the bundled Windows edition.');
  const binary=await fs.readFile(tunnelExe);if(createHash('sha256').update(binary).digest('hex')!==TUNNEL_SHA)throw Error('The bundled tunnel failed its integrity check. Re-extract the official ZIP.');
  c.temp=await fs.mkdtemp(path.join(os.tmpdir(),'globetrotters-tunnel-'));const config=path.join(c.temp,'config.yml');await fs.writeFile(config,'{}\n');
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^TUNNEL_/i.test(k)));
  const child=spawn(tunnelExe,['tunnel','--config',config,'--no-autoupdate','--protocol','http2','--metrics','127.0.0.1:0','--url',local],{shell:false,windowsHide:true,cwd:c.temp,env,stdio:['ignore','pipe','pipe']});c.child=child;
  let output='',origin=null,exited=false,spawnError=null;
  function read(chunk){output=(output+chunk.toString()).slice(-16000);const m=output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);if(m)origin=m[0].toLowerCase();}
  child.stdout.on('data',read);child.stderr.on('data',read);child.on('error',e=>{spawnError=e;});child.on('exit',()=>{exited=true;if(current===c&&c.info)c.info.publicURL=null;});
  // Do not advertise an address merely because the tunnel process printed it.
  // Check the real HTTPS endpoint against the nonce of this local server.
  const deadline=Date.now()+90000;
  while(Date.now()<deadline){
   if(current!==c)throw Error('Hosting was stopped.');
   if(spawnError)throw Error('Tunnel could not start: '+spawnError.message);
   if(exited)throw Error('The internet tunnel stopped before becoming ready. Check your internet connection.');
   if(origin){try{const health=await request(origin+'/api/health');if(health.instanceId===c.id&&health.protocol===1)return origin;}catch{}}
   await delay(1000);
  }
  throw Error('Could not establish the public HTTPS tunnel. Check outbound connectivity and try again.');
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
module.exports={makeHost,TUNNEL_SHA};
