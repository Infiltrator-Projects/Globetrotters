'use strict';
// Online play is a server-authoritative view of the unchanged local engine.
// Local single-player saves and offline animations are never overwritten by it.
let onlineSession=null,onlineTimer=null,onlineEpoch=0,onlineSending=false;
let hostedGame=null,onlineFollow=settingGet('online-follow','active'),onlineMoving=-1;
const inviteRoom=new URLSearchParams(location.search).get('room');
const onlineStorage='gt-online-seat-v1';
const onlineCSS=el('style');
onlineCSS.textContent='#onlineLobby[hidden]{display:none!important}#onlineLobby{position:fixed;inset:0;z-index:1900;background:#07131fea;display:grid;place-items:center;padding:20px;overflow:auto}#onlineLobby .online-card{width:min(650px,100%);max-height:90vh;overflow:auto;background:linear-gradient(150deg,#254664,#101e30);border:1px solid #bc9c62;border-radius:14px;color:#f5f8ff;padding:24px;box-shadow:0 18px 80px #0009}#onlineLobby h2{font-size:26px;color:#ffdc83;margin:0 0 12px}#onlineLobby label{display:grid;gap:5px;margin:9px 0}#onlineLobby input,#onlineLobby select{width:100%;background:#0a1828;color:#fff;border:1px solid #70899e;border-radius:7px;padding:9px;box-sizing:border-box}#onlineLobby button{margin:4px;min-height:40px}#onlineLobby .online-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}#onlineLobby .online-list{display:grid;gap:7px;margin:12px 0}#onlineLobby .online-room{display:flex;align-items:center;justify-content:space-between;background:#14283c;border:1px solid #536b80;padding:8px;border-radius:7px}#onlineLobby .online-status{min-height:22px;color:#ffdc83}#onlineGameStatus{padding:8px;margin:5px 0;border:1px solid #8dabbe;border-radius:6px;background:#152e45;color:#fff;font-size:13px}';
document.head.append(onlineCSS);
const onlineLobby=el('section');onlineLobby.id='onlineLobby';onlineLobby.hidden=true;onlineLobby.setAttribute('role','dialog');onlineLobby.setAttribute('aria-modal','true');onlineLobby.setAttribute('aria-label','Online multiplayer');
const onlineCard=el('div',undefined,'online-card');onlineLobby.append(onlineCard);document.body.append(onlineLobby);
function savedSeat(){try{return JSON.parse(localStorage.getItem(onlineStorage)||'null');}catch{return null;}}
function rememberSeat(s){try{if(s)localStorage.setItem(onlineStorage,JSON.stringify({url:s.url,code:s.code,token:s.token}));else localStorage.removeItem(onlineStorage);}catch{}}
function invitation(raw){try{const u=new URL(raw.trim());const code=u.searchParams.get('room');if(code&&/^[A-HJ-NP-Z2-9]{8}$/i.test(code))return {origin:u.origin,code:code.toUpperCase()};}catch{}return null;}
function serverURL(raw){if(!raw.trim())throw Error(desktopAPI?.hostStart?'Choose Host internet game to create your own room, or paste a friend’s invitation link.':'Open a friend’s invitation link, or enter the address of an existing multiplayer server. The website cannot host a room itself.');let u;try{u=new URL(raw.trim());}catch{throw Error('Enter a complete server address or paste an invitation link.');}if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Enter the server origin, e.g. https://games.example.org');if(location.protocol==='https:'&&u.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(u.hostname))throw Error('The online website requires an HTTPS game server.');return u.origin;}
async function onlineRequest(url,route,body,seat){const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(seat){headers.Authorization='Bearer '+seat.token;headers['X-Room-Code']=seat.code;}
 let res;try{res=await fetch(url+'/api/'+route,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000),credentials:'omit'});}catch(e){throw Error('Cannot reach the multiplayer server at '+url+'. Check that the host is running and that the invitation address is current.');}
 let data;try{data=await res.json();}catch{throw Error('The server did not return a game response.');}if(!res.ok)throw Error(data.error||'Server request failed.');return data;}
function onlineField(label,id,type='text',value=''){const l=el('label',label),i=el('input');i.id=id;i.type=type;i.value=value;l.append(i);onlineCard.append(l);return i;}
function onlineButton(id,label,fn,primary=false){const b=el('button',label,primary?'primary':'');b.type='button';b.id=id;b.onclick=fn;return b;}
function onlineStatus(text){const n=$('onlineStatus');if(n)n.textContent=text;}
function closeOnlinePanel(){onlineLobby.hidden=true;titleScreen.inert=false;}
function stopOnline(){clearTimeout(onlineTimer);onlineTimer=null;onlineEpoch++;onlineSession=null;onlineSending=false;closeOnlinePanel();setupAction.textContent='Save and return to main menu';}
function onlineHome(){stopOnline();onlineLobby.hidden=false;titleScreen.inert=true;onlineCard.replaceChildren(el('h2','Online multiplayer'),el('p','Join other travellers on a Globetrotters multiplayer server. Internet servers should use HTTPS.'));
 const prior=savedSeat(),initial=inviteRoom&&location.protocol!=='file:'?location.origin:prior?.url||(location.protocol==='file:'?'':location.pathname==='/'?location.origin:'');
 const server=onlineField('Server address or friend’s invitation link','onlineServer','url',initial),name=onlineField('Traveller name','onlineName','text','Traveller');name.maxLength=28;server.placeholder='Paste https://…/?room=…';
 onlineCard.append(el('p',desktopAPI?.hostStart?'Hosting friends? Choose Host internet game below; no existing server address is required.':'To join friends, paste their invitation. Public rooms and matchmaking require an existing multiplayer server.'));
 const count=el('select');count.id='onlineCapacity';for(let i=2;i<=6;i++){const o=el('option',i+' travellers');o.value=i;count.append(o);}const cap=el('label','Room size');cap.append(count);onlineCard.append(cap);
 const code=onlineField('Room code','onlineCode');code.maxLength=8;code.placeholder='Eight-character code';if(inviteRoom)code.value=inviteRoom.toUpperCase();server.oninput=()=>{const link=invitation(server.value);if(link){server.value=link.origin;code.value=link.code;}};
 const status=el('p','','online-status');status.id='onlineStatus';status.setAttribute('role','status');const rows=el('div',undefined,'online-list');rows.id='onlineRooms';
 const run=async(route,body)=>{if(onlineSending)return;onlineSending=true;try{const url=serverURL(server.value);onlineStatus('Connecting…');const data=await onlineRequest(url,route,body);if(onlineLobby.hidden)return;await connectOnline({url,code:data.room.code,token:data.token},data);}catch(e){onlineStatus(e.message);}finally{onlineSending=false;if(onlineSession?.view?.room.started)render();}};
 const choices=el('div',undefined,'online-row');let hostRoom=null;
 if(desktopAPI?.hostStart){
  hostRoom=async mode=>{if(onlineSending)return;onlineSending=true;onlineStatus(mode==='internet'?'Starting your private server and verifying an internet address…':'Starting a local test room…');try{const data=await desktopAPI.hostStart({mode,name:name.value,capacity:Number(count.value)});hostedGame=data;await connectOnline({url:data.localURL,code:data.code,token:data.token},data.data);}catch(e){onlineStatus(String(e.message).replace(/^Error invoking remote method '[^']+': Error: /,''));}finally{onlineSending=false;if(onlineSession?.view?.room.started)render();}};
  if(hostedGame){choices.append(onlineButton('onlineResumeHost','Resume hosted room',async()=>{if(onlineSending)return;onlineSending=true;try{const info=await desktopAPI.hostStatus();if(!info)throw Error('The hosted room is no longer running.');hostedGame=info;const data=await onlineRequest(info.localURL,'state',undefined,{code:info.code,token:info.token});await connectOnline({url:info.localURL,code:info.code,token:info.token},data);}catch(e){onlineStatus(e.message);}finally{onlineSending=false;if(onlineSession?.view?.room.started)render();}},true),onlineButton('onlineStopHost','Stop hosting',async()=>{if(onlineSending||!confirm('End the hosted game and disconnect all friends?'))return;await desktopAPI.hostStop();hostedGame=null;rememberSeat(null);onlineHome();}));}
  else{const h=onlineButton('onlineHostInternet','Host internet game',()=>hostRoom('internet'),true);choices.append(h,onlineButton('onlineHostLocal','Host local test',()=>hostRoom('local')));}
 }
 choices.append(onlineButton('onlinePublic','Create public room',()=>run('create',{name:name.value,capacity:Number(count.value),public:true}),true),onlineButton('onlinePrivate','Create private room',()=>!server.value.trim()&&hostRoom&&!hostedGame?hostRoom('internet'):run('create',{name:name.value,capacity:Number(count.value),public:false})),onlineButton('onlineJoin','Join by code',()=>run('join',{name:name.value,code:code.value})),onlineButton('onlineMatch','Quick matchmaking',()=>run('match',{name:name.value,capacity:Number(count.value)})));
 choices.append(onlineButton('onlineBrowse','Browse public rooms',async()=>{if(onlineSending)return;try{const data=await onlineRequest(serverURL(server.value),'rooms');rows.replaceChildren();if(!data.rooms.length)rows.append(el('p','No public rooms are waiting. Create one!'));for(const r of data.rooms){const row=el('div',undefined,'online-room');row.append(el('span',r.host+' · '+r.count+'/'+r.capacity+' travellers'),onlineButton('room-'+r.code,'Join',()=>run('join',{name:name.value,code:r.code})));rows.append(row);}onlineStatus('Public room list refreshed.');}catch(e){onlineStatus(e.message);}}));
 if(prior)choices.append(onlineButton('onlineReconnect','Reconnect to last room',async()=>{if(onlineSending)return;onlineSending=true;try{const data=await onlineRequest(prior.url,'state',undefined,prior);if(!onlineLobby.hidden)await connectOnline(prior,data);}catch(e){onlineStatus(e.message);}finally{onlineSending=false;if(onlineSession?.view?.room.started)render();}}));
 choices.append(onlineButton('onlineBack','Main menu',()=>{if(!onlineSending)closeOnlinePanel();}));onlineCard.append(choices,status,rows);server.focus();
}
async function connectOnline(seat,data){clearTimeout(onlineTimer);onlineEpoch++;onlineSession={...seat,view:null};rememberSeat(seat);await applyOnline(data);queueOnline();}
function lobbyView(data){const r=data.room;onlineLobby.hidden=false;titleScreen.inert=true;onlineCard.replaceChildren(el('h2',r.public?'Public room':'Private room'),el('p','Room code: '+r.code),el('p',r.matchmaking?'The match starts automatically when all seats are filled.':'Share the code with friends. The host can begin with two or more travellers.'));
 const list=el('div',undefined,'online-list');for(const m of r.members){const row=el('div',undefined,'online-room');row.append(el('span',m.name+(m.host?' · Host':'')+(m.seat===data.seat?' · You':'')),el('span',m.connected?'Connected':'Reconnecting'));list.append(row);}
 const controls=el('div',undefined,'online-row'),copyCode=onlineButton('onlineCopy','Copy room code',async()=>{try{await navigator.clipboard.writeText(r.code);onlineStatus('Room code copied.');}catch{onlineStatus('Room code: '+r.code);}});controls.append(copyCode);
 const own=hostedGame&&hostedGame.code===r.code;
 if(own||!own&&onlineSession.url.startsWith('https://')){const origin=own?(hostedGame.publicURL||hostedGame.localURL):onlineSession.url;const link=origin+'/?room='+r.code;const field=el('input');field.id='onlineInvite';field.readOnly=true;field.value=link;field.setAttribute('aria-label','Shareable room invitation');field.onclick=()=>field.select();onlineCard.append(el('p',own&&hostedGame.publicURL?'Internet invitation · send this link to friends anywhere':'Room invitation'),field);controls.append(onlineButton('onlineCopyInvite','Copy invitation link',async()=>{try{if(desktopAPI?.copyInvite)await desktopAPI.copyInvite(link);else await navigator.clipboard.writeText(link);onlineStatus('Invitation copied.');}catch{field.select();onlineStatus('Copy the selected invitation link.');}}));}
 if(own)controls.append(onlineButton('onlineEndHosting','Stop hosting',async()=>{if(onlineSending||!confirm('Stop this room and disconnect everyone?'))return;await desktopAPI.hostStop();hostedGame=null;rememberSeat(null);onlineHome();}));
 if(data.seat===0&&!r.matchmaking){const start=onlineButton('onlineStart','Start game',()=>onlineCommand('start',{}),true);start.disabled=r.members.length<2;controls.append(start);}
 controls.append(onlineButton('onlineLeave','Leave lobby',async()=>{if(onlineSending)return;if(own){if(!confirm('Leaving the host ends the room. Continue?'))return;await desktopAPI.hostStop();hostedGame=null;rememberSeat(null);onlineHome();return;}try{await onlineRequest(onlineSession.url,'leave',{},onlineSession);rememberSeat(null);onlineHome();}catch(e){onlineStatus(e.message);}}));const status=el('p',r.members.length+'/'+r.capacity+' travellers','online-status');status.id='onlineStatus';onlineCard.append(list,controls,status);
}
// Online camera selection is local to each client. Follow either the active
// traveller or a pinned seat, in overhead as well as tabletop view.
function onlineTarget(actor=g?.actor){if(onlineFollow==='off')return -1;if(onlineFollow==='active')return actor??-1;const i=Number(onlineFollow);return Number.isInteger(i)&&g?.s.players[i]?i:-1;}
function centerOnline(i,pos=null,zoom=false){
 if(!g||originalView||i<0)return;const svg=$('playingBoard');if(!svg)return;
 const xy=pos?[pos.x,pos.y]:parseXY(svg.querySelector('.map-piece[data-player="'+i+'"]'));if(!xy)return;
 if(cameraMode==='flat'){if(zoom&&autoCam.checked){setFreeZoom(Math.max(1.75,boardZoom));fitOverhead();}}
 else if(zoom&&autoCam.checked){setFreeZoom(Math.max(1.75,freeZoom));layoutScene();}
 const m=svg.getScreenCTM();if(!m)return;const p=new DOMPoint(...xy).matrixTransform(m),b=mapHost.getBoundingClientRect(),dx=b.left+b.width/2-p.x,dy=b.top+b.height/2-p.y;
 if(cameraMode==='flat'){mapHost.scrollLeft-=dx;mapHost.scrollTop-=dy;}else{panX+=dx;panY+=dy;layoutScene();}
 mapHost.dataset.focusPlayer=String(i);
}
const localTravelStart=travelCameraStart,localTravelStep=travelCameraStep,localTravelEnd=travelCameraEnd;
travelCameraStart=function(i){if(!onlineSession)return localTravelStart(i);onlineMoving=onlineTarget(i)===i?i:-1;if(onlineMoving>=0)centerOnline(i,null,true);};
travelCameraStep=function(i,pos){if(!onlineSession)return localTravelStep(i,pos);if(onlineMoving===i)centerOnline(i,pos);};
travelCameraEnd=function(i){if(!onlineSession)return localTravelEnd(i);onlineMoving=-1;};
// Replay authoritative transitions; the client never rolls or calls Game.act.
async function presentOnlineTransition(entry){
 const before=clone(g.s),action=entry.action,i=entry.actor,route=travelPath(action);
 currentAction=action.id;premiumBegin();$('eventDice').replaceChildren();
 try{
  const summary=actionSummary(action,before);eventText(...summary,i);
  for(const e of entry.events||[]){if(e.type==='adventureCard')await presentAdventure(e,i);else if(e.type==='movementDie'||e.type==='dice')await showDice(e,i);}
  if(action.id==='move'&&route)await animatePath(route.d,before.i,'land',route.nodes);
  else if(action.id==='water'&&route)await animatePath(waterHalf(before.players[before.i].loc,action.arg),before.i,'water');
  else if(['fly','bonus'].includes(action.id)&&route)await animatePath(route.d,before.i,route.kind);
  else if(['next','pair'].includes(action.id)){const j=entry.state.i,old=before.players[j],now=entry.state.players[j];if(old.cruise&&!now.cruise&&old.loc&&now.loc===old.cruise)await animatePath(waterHalf(old.loc,old.cruise,true),j,'water');}
  g.s=entry.state;g.events=entry.events||[];
  render();
  const target=onlineTarget(i);
  if(target>=0&&(before.players[target].loc!==g.s.players[target].loc||before.players[target].cruise!==g.s.players[target].cruise))centerOnline(target,null,true);
  await premiumReward(before,action);
 }finally{currentAction=null;onlineMoving=-1;}
}
function onlineStateRoute(){const rev=onlineSession?.view?.room?.revision;return Number.isSafeInteger(rev)?'state?since='+rev:'state';}
async function applyOnline(data){
 if(!onlineSession||data.protocol!==1||data.room.code!==onlineSession.code)throw Error('Incompatible multiplayer session.');
 const before=onlineSession.view;if(before&&data.room.revision<before.room.revision)return;const recovered=$('onlineGameStatus')?.dataset.connection==='lost';onlineSession.view=data;
 const changed=!before||before.room.revision!==data.room.revision,rosterChanged=!before||JSON.stringify(before.room.members)!==JSON.stringify(data.room.members);
 if(!data.room.started){if(changed||rosterChanged)lobbyView(data);return;}
 if(!data.state||data.state.boardRevision!==Board.boardRevision)throw Error('The multiplayer server uses a different board revision.');
 if(!before?.room.started){closeOnlinePanel();g=new Game(null);g.s=data.state;g.actions=()=>busy?[]:onlineSession?.view?.actions||[];g.act=()=>{throw Error('Online actions must be resolved by the server.');};setupAction.textContent='Return to main menu · online game continues';showGame();if(onlineTarget()>=0)centerOnline(onlineTarget(),null,true);}
 else if(changed){
  const session=onlineSession,epoch=onlineEpoch;setBusy(true);
  try{
   const entries=Array.isArray(data.transitions)?data.transitions:[];
   if(entries.length&&!data.historyGap&&entries[0].revision===before.room.revision+1&&entries.at(-1).revision===data.room.revision&&entries.every((e,i)=>e.revision===before.room.revision+i+1)){
    for(const e of entries){if(onlineEpoch!==epoch||onlineSession!==session)return;await presentOnlineTransition(e);}
   }else if(!data.historyGap&&data.room.revision===before.room.revision+1){
    const events=data.events||[],id=events.some(e=>e.type==='adventureCard')?'adventure':events.some(e=>e.type==='movementDie')?'roll':before.state.phase==='challenge'?'challenge':before.state.phase==='gamble'?'gamble':'online';
    await presentOnlineTransition({actor:before.actor,action:{id,label:'Online journey',arg:null},events,state:data.state});
   }else{history.textContent='Some older online events expired while disconnected. Board synchronized to the current turn.';}
  }catch(e){console.error('Online event presentation:',e);$('error').textContent='An event animation could not be displayed. The game remains synchronized.';}
  finally{if(onlineEpoch===epoch&&onlineSession===session){g.s=data.state;g.events=data.events||[];setBusy(false);render();if(onlineTarget()>=0&&data.actor!==before.actor)centerOnline(onlineTarget(),null,true);}}
 }
 else if(rosterChanged||recovered)render();
 const hud=$('onlineGameStatus');if(hud)hud.dataset.connection='connected';
}
function queueOnline(){clearTimeout(onlineTimer);if(!onlineSession)return;const epoch=onlineEpoch;onlineTimer=setTimeout(async()=>{if(epoch!==onlineEpoch||!onlineSession)return;try{if(!onlineSending&&!busy&&!paused){const data=await onlineRequest(onlineSession.url,onlineStateRoute(),undefined,onlineSession);if(epoch===onlineEpoch&&!onlineSending&&!busy&&!paused)await applyOnline(data);}}catch(e){if(epoch===onlineEpoch){onlineStatus('Connection interrupted · retrying: '+e.message);const hud=$('onlineGameStatus');if(hud){hud.textContent='Online connection interrupted · reconnecting…';hud.dataset.connection='lost';}for(const b of $('actions').querySelectorAll('button'))b.disabled=true;}}finally{if(epoch===onlineEpoch)queueOnline();}},1200);}
async function onlineCommand(route,body){if(!onlineSession||onlineSending)return;const epoch=onlineEpoch;onlineSending=true;try{if(route==='action')for(const b of $('actions').querySelectorAll('button'))b.disabled=true;const data=await onlineRequest(onlineSession.url,route,body,onlineSession);if(epoch===onlineEpoch)await applyOnline(data);}catch(e){if(epoch===onlineEpoch){onlineStatus(e.message);$('error').textContent=e.message;try{const data=await onlineRequest(onlineSession.url,onlineStateRoute(),undefined,onlineSession);if(epoch===onlineEpoch)await applyOnline(data);}catch{}}}finally{if(epoch===onlineEpoch){onlineSending=false;if(onlineSession.view?.room.started)render();}}}
const offlinePlay=playAction;playAction=async function(a){if(!onlineSession)return offlinePlay(a);const v=onlineSession.view;if(paused||busy||!binder.hidden||v.actor!==v.seat||onlineSending)return;if(!v.actions.some(x=>x.id===a.id&&JSON.stringify(x.arg)===JSON.stringify(a.arg)))return;return onlineCommand('action',{id:a.id,arg:a.arg,revision:v.room.revision});};
const offlineCheckpoint=checkpoint;checkpoint=function(){if(!onlineSession)offlineCheckpoint();};
const offlineTitle=showTitle;showTitle=function(){if(onlineSession)stopOnline();offlineTitle();$('load').disabled=false;};
const offlinePauseControls=updatePauseControls;updatePauseControls=function(){offlinePauseControls();if(onlineSession){saveAction.disabled=true;$('save').disabled=true;$('load').disabled=true;}};
const offlineRender=render;render=function(){const savedFollow=followCamera;if(onlineSession)followCamera=false;try{offlineRender();}finally{followCamera=savedFollow;}if(!onlineSession?.view?.state||!g)return;const v=onlineSession.view,p=g.s.players[v.seat];$('save').disabled=true;$('load').disabled=true;saveAction.disabled=true;saveStatus.hidden=true;
 let hud=$('onlineGameStatus');if(!hud){hud=el('div',undefined);hud.id='onlineGameStatus';$('actionPanel').prepend(hud);}hud.hidden=false;hud.textContent='ONLINE · '+v.room.code+' · '+p.name+' · '+(v.actor===v.seat?'Your turn':'Waiting for '+g.s.players[v.actor].name)+(v.room.members.some(m=>!m.connected)?' · Traveller reconnecting':'');
 if(g.s.phase!=='won'&&v.actor!==v.seat){$('turninfo').textContent=g.s.players[v.actor].name+' — online turn';$('actions').replaceChildren(el('p','Waiting for the other traveller to act.'));}
 if(onlineSending||busy)for(const b of $('actions').querySelectorAll('button'))b.disabled=true;
 const follow=el('select');follow.id='onlineFollow';follow.setAttribute('aria-label','Follow traveller');for(const [value,label] of [['active','Follow active traveller'],...g.s.players.map((p,i)=>[String(i),'Follow '+p.name]),['off','Free camera']]){const option=el('option',label);option.value=value;follow.append(option);}if(![...follow.options].some(o=>o.value===onlineFollow))onlineFollow='active';follow.value=onlineFollow;follow.disabled=busy;follow.onchange=()=>{onlineFollow=follow.value;settingStore('online-follow',onlineFollow);if(onlineTarget()>=0)centerOnline(onlineTarget(),null,true);};const followLabel=el('label','Camera · ');followLabel.append(follow);hud.append(el('div'),followLabel);
 $('private').replaceChildren(el('div',p.name+' · your travel wallet','private-heading'),cashDisplay(p),el('p',p.wild+' unplaced Special Memories'),el('p',p.keys.length?'Keys: '+p.keys.join(', '):'No Keys yet'));
 if(p.tickets.length){const d=el('details');d.open=true;d.append(el('summary',p.tickets.length+' private tickets'));for(const t of p.tickets)d.append(ticketDisplay(t));$('private').append(d);}renderMemories(p);navButtons.get('inventory').textContent='Inventory · '+p.tickets.length+' tickets';
};
const hideOnlineHud=showTitle;showTitle=function(){hideOnlineHud();$('onlineGameStatus')?.remove();};
const onlineEntry=launchButton('onlineMultiplayer','◎','Online multiplayer','Public rooms, private codes and matchmaking',onlineHome);
$('titleOptions').before(onlineEntry);
// A friend's invite opens directly to the prefilled join screen; never include seat tokens in links.
if(inviteRoom&&/^[A-HJ-NP-Z2-9]{8}$/i.test(inviteRoom)&&['http:','https:'].includes(location.protocol))onlineHome();
