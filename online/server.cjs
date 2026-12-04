'use strict';
// The game engine, random draws and all private card identities live on this server.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const crypto=require('node:crypto');
const {Game,Board}=require('../playtest/engine.js');
const VERSION=1, ROOM_TTL=2*60*60*1000, MAX_ROOMS=200, MAX_BODY=8192, EVENT_LIMIT=32;
const palette=['#d9ac29','#164f96','#c03233','#278b4c','#f2e5c9','#282326'];
const copy=x=>JSON.parse(JSON.stringify(x));
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const random=()=>crypto.randomInt(0,2**32)/2**32;
function nameOf(x){if(typeof x!=='string')fail(400,'Enter a traveller name.');const n=x.trim();if(!n||n.length>28||/[\x00-\x1f\x7f]/.test(n))fail(400,'Use a name of 1–28 characters.');return n;}
function capacityOf(x){if(!Number.isInteger(x)||x<2||x>6)fail(400,'Choose 2–6 travellers.');return x;}
// Stable anonymous IDs scoped to each owner and room; no concealed card identity is exposed.
function maskedCards(cards,prefix,secret){return cards.map(t=>({id:crypto.createHmac('sha256',secret).update(prefix+String(t.id)).digest('hex').slice(0,24),a:'Hidden',b:'Hidden'}));}
function project(room,state,index){
 const s=copy(state);s.deck=maskedCards(s.deck,'deck:',room.maskKey);s.adventures=s.adventures.map(a=>a.map(()=>null));s.pot.tickets=maskedCards(s.pot.tickets,'pot:',room.maskKey);
 s.players.forEach((p,i)=>{if(i!==index){p.tickets=maskedCards(p.tickets,'seat:'+i+':',room.maskKey);p.homeCard={id:'home-'+i,a:'Hidden',b:'Hidden'};}});
 if(s.phase==='forced'&&s.pending.chooser!==index)s.pending.options=[];
 return s;
}
function visibleAction(entry,index){
 const a=copy(entry.action);
 if(index!==entry.actor){if(a.id==='fly')a.arg={n:a.arg.n};if(a.id==='sell'){a.arg=null;a.label='Sell an Airline Ticket';}}
 return a;
}
function view(room,member,since=null){
 const index=room.members.indexOf(member),game=room.game;
 const out={protocol:VERSION,room:{code:room.code,public:room.public,capacity:room.capacity,matchmaking:room.matchmaking,started:!!game,revision:room.revision,members:room.members.map((m,i)=>({name:m.name,seat:i,host:i===0,connected:Date.now()-m.seen<15000}))},seat:index};
 if(game){
  out.state=project(room,game.s,index);out.actor=game.actor;out.actions=game.actor===index?copy(game.actions()):[];out.events=copy(room.events||[]);
  if(Number.isSafeInteger(since)&&since>=0&&since<room.revision){
   const entries=room.history.filter(e=>e.revision>since);
   out.historyGap=!entries.length||entries[0].revision!==since+1;
   out.transitions=entries.map(e=>({revision:e.revision,actor:e.actor,action:visibleAction(e,index),events:copy(e.events),state:project(room,e.state,index)}));
  }
 }
 return out;
}
function createServer({hostKey=null,instanceId=null,randomSource=random,gameFactory=(config,rng)=>new Game(config,rng)}={}){
 const rooms=new Map(),rates=new Map();
 function cleanup(){const now=Date.now();for(const [k,r] of rooms)if(now-r.touched>ROOM_TTL)rooms.delete(k);for(const [k,v] of rates)if(now-v.since>=60000)rates.delete(k);}
 function throttle(req){const k=req.socket.remoteAddress||'unknown',now=Date.now();let v=rates.get(k);if(!v||now-v.since>=60000){v={since:now,count:0};rates.set(k,v);}if(++v.count>600)fail(429,'Too many requests. Retry shortly.');}
 function code(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let k;do{k=Array.from({length:8},()=>chars[crypto.randomInt(chars.length)]).join('');}while(rooms.has(k));return k;}
 function find(k){if(typeof k!=='string')fail(400,'Enter a room code.');const r=rooms.get(k.trim().toUpperCase());if(!r)fail(404,'Room not found or expired.');return r;}
 function auth(req){const r=find(req.headers['x-room-code']),token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];const m=r.members.find(x=>x.token===token);if(!m)fail(401,'Invalid seat credential.');m.seen=r.touched=Date.now();return [r,m];}
 function add(r,n){if(r.game||r.members.length>=r.capacity)fail(409,'This room is full or already playing.');if(r.members.some(m=>m.name.toLowerCase()===n.toLowerCase()))fail(409,'That traveller name is already in use.');const m={name:n,token:crypto.randomBytes(32).toString('hex'),seen:Date.now()};r.members.push(m);r.touched=Date.now();r.revision++;return m;}
 function create(n,capacity,isPublic,matchmaking){if(rooms.size>=(hostKey?1:MAX_ROOMS))fail(503,'Server is at room capacity.');const r={code:code(),capacity,public:isPublic,matchmaking,members:[],game:null,revision:0,touched:Date.now(),events:[],history:[],maskKey:crypto.randomBytes(32)};rooms.set(r.code,r);const m=add(r,n);return [r,m];}
 function start(r){if(r.game||r.members.length<2)fail(409,'At least two travellers are required.');r.game=gameFactory(r.members.map((m,i)=>({name:m.name,avatar:i,ai:false})),randomSource);r.game.check();r.game.s.players.forEach((p,i)=>p.color=palette[i]);r.revision++;r.events=[];r.history=[];}
 function joined(r,m){return {...view(r,m),token:m.token};}
 async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'JSON request required.');let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)fail(413,'Request too large.');parts.push(chunk);}try{const b=JSON.parse(Buffer.concat(parts).toString('utf8'));if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b;}catch{fail(400,'Invalid JSON.');}}
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, X-Room-Code');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  function send(status,data){if(res.writableEnded)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));}
  try{cleanup();const url=new URL(req.url,'http://localhost');const p=url.pathname;
   if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
   if(req.method==='GET'&&(p==='/'||p==='/Globetrotters.html')){const html=await fs.readFile(path.join(__dirname,'../playtest/Globetrotters.html'));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html);}
   throttle(req);
   if(req.method==='GET'&&p==='/api/health')return send(200,{protocol:VERSION,boardRevision:Board.boardRevision,instanceId});
   if(req.method==='GET'&&p==='/api/rooms')return send(200,{rooms:[...rooms.values()].filter(r=>r.public&&!r.game&&r.members.length<r.capacity).map(r=>({code:r.code,host:r.members[0].name,count:r.members.length,capacity:r.capacity,matchmaking:r.matchmaking}))});
   if(req.method==='GET'&&p==='/api/state'){const [r,m]=auth(req),cursor=url.searchParams.get('since');return send(200,view(r,m,cursor===null?null:Number(cursor)));}
   if(req.method!=='POST')fail(404,'Unknown endpoint.');
   const b=await body(req);
   // An embedded friend-hosted server accepts room creation only from its desktop controller.
   if(hostKey&&['/api/create','/api/match'].includes(p)&&req.headers['x-host-key']!==hostKey)fail(403,'This is a private playtest host. Join using the invitation code.');
   if(p==='/api/create'){const [r,m]=create(nameOf(b.name),capacityOf(b.capacity),b.public===true,false);return send(201,joined(r,m));}
   if(p==='/api/join'){const r=find(b.code),m=add(r,nameOf(b.name));if(r.matchmaking&&r.members.length===r.capacity)start(r);return send(200,joined(r,m));}
   if(p==='/api/match'){const n=nameOf(b.name),cap=capacityOf(b.capacity);let r=[...rooms.values()].find(x=>x.public&&x.matchmaking&&!x.game&&x.capacity===cap&&x.members.length<cap&&!x.members.some(m=>m.name.toLowerCase()===n.toLowerCase())),m;if(r)m=add(r,n);else [r,m]=create(n,cap,true,true);if(r.members.length===r.capacity)start(r);return send(200,joined(r,m));}
   const [r,m]=auth(req);
   if(p==='/api/start'){if(r.members[0]!==m)fail(403,'Only the host can start the game.');start(r);return send(200,view(r,m));}
   if(p==='/api/leave'){if(r.game)fail(409,'A started game reserves your seat for reconnection.');r.members.splice(r.members.indexOf(m),1);r.revision++;if(!r.members.length)rooms.delete(r.code);return send(200,{left:true});}
   if(p==='/api/action'){if(!r.game)fail(409,'Game has not started.');if(b.revision!==r.revision)fail(409,'Game state changed. Refresh and try again.');if(r.game.actor!==r.members.indexOf(m))fail(403,'It is not your turn.');if(typeof b.id!=='string')fail(400,'Invalid action.');const a=r.game.actions().find(a=>a.id===b.id&&JSON.stringify(a.arg)===JSON.stringify(b.arg??null));if(!a)fail(400,'Illegal action.');const actor=r.game.actor,trial=Game.load(r.game.s,randomSource);trial.act(a.id,a.arg);r.game=trial;r.revision++;r.events=copy(trial.events);r.history.push({revision:r.revision,actor,action:copy(a),events:copy(trial.events),state:copy(trial.s)});if(r.history.length>EVENT_LIMIT)r.history.shift();return send(200,view(r,m,b.revision));}
   fail(404,'Unknown endpoint.');
  }catch(e){if(!e.status)console.error('Multiplayer request failed:',e.message);send(e.status||500,{error:e.status?e.message:'Internal server error.'});}
 });
 server.requestTimeout=10000;server.headersTimeout=10000;return server;
}
if(require.main===module){const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');createServer().listen(port,host,()=>console.log('Globetrotters multiplayer listening on '+host+':'+port));}
module.exports={createServer};
