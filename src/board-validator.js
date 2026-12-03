'use strict';
function inspectBoard(board,{strict=false,requiredNames=[]}={}){
 const errors=[], blockers=[], nodes=new Map(), edges=new Set(), water=new Set(), adjacency=new Map();
 const categories=new Set(["key_city","continental_city","national_city","regional_city","gambling_city","tropical_island","wasteland","trouble_spot","cruise_island"]);
 const allowedStatus=new Set(["confirmed","photo_correlated","provisional"]);
 const sourceOK=k=>typeof board.sources?.[k]==="string"&&board.sources[k].startsWith("https://");
 const key=(a,b)=>[a,b].sort().join("|");
 for(const n of board.locations||[]){
   if(!n.id||nodes.has(n.id)){errors.push("Duplicate/missing location ID: "+n.id);continue;}
   nodes.set(n.id,n);adjacency.set(n.id,new Set());
   if(n.category!==null&&!categories.has(n.category))errors.push("Invalid location category: "+n.id);
   if(strict&&(!n.category||!n.surveyed||!Array.isArray(n.evidence)||!n.evidence.length||!n.evidence.every(sourceOK)||!Number.isFinite(n.x)||!Number.isFinite(n.y)))blockers.push("Incomplete location survey: "+n.id);
 }
 for(const e of board.overland_edges||[]){
   if(!nodes.has(e.a)||!nodes.has(e.b)||e.a===e.b||e.steps!==1){errors.push("Invalid one-space land edge: "+e.a+" / "+e.b);continue;}
   if(!sourceOK(e.source)||!allowedStatus.has(e.status))errors.push("Untraceable land edge: "+key(e.a,e.b));
   if(edges.has(key(e.a,e.b)))errors.push("Duplicate land edge: "+key(e.a,e.b));
   edges.add(key(e.a,e.b));
   if(nodes.get(e.a).category==="cruise_island"||nodes.get(e.b).category==="cruise_island")errors.push("Land edge enters cruise island");
   if(e.status!=="provisional"){adjacency.get(e.a).add(e.b);adjacency.get(e.b).add(e.a);}
   if(strict&&e.status!=="confirmed")blockers.push("Land edge not independently confirmed: "+key(e.a,e.b));
 }
 for(const e of board.water_routes||[]){
   if(!nodes.has(e.a)||!nodes.has(e.b)||e.a===e.b||!sourceOK(e.source)||!allowedStatus.has(e.status))errors.push("Invalid water route: "+key(e.a,e.b));
   if(e.status!=="provisional"&&(!nodes.has(e.via)||nodes.get(e.via).category!=="cruise_island"||e.via===e.a||e.via===e.b))errors.push("Missing actual cruise stop: "+key(e.a,e.b));
   if(water.has(key(e.a,e.b)))errors.push("Duplicate water route: "+key(e.a,e.b));water.add(key(e.a,e.b));
   if(strict&&e.status!=="confirmed")blockers.push("Water route not independently confirmed: "+key(e.a,e.b));
   for(const c of board.negative_constraints||[])if(c.no_water_routes&&(e.a===c.location||e.b===c.location))errors.push("Water route contradicts demonstration: "+c.location);
 }
 function distance(a,b){const q=[[a,0]],seen=new Set([a]);for(let i=0;i<q.length;i++){const [id,n]=q[i];if(id===b)return n;for(const j of adjacency.get(id)||[])if(!seen.has(j)){seen.add(j);q.push([j,n+1]);}}return Infinity;}
 const constraints=(board.movement_constraints||[]).map(c=>{const n=distance(c.from,c.to);const result=n<=c.max_steps?"pass":board.complete?"fail":"unresolved";if(result==="fail")errors.push("Demo route impossible: "+c.from+" / "+c.to);if(strict&&result!=="pass")blockers.push("Unresolved demo route: "+c.from+" / "+c.to);return {...c,distance:Number.isFinite(n)?n:null,result};});
 if(strict){
  if(!board.complete)blockers.push("Board explicitly incomplete");
  for(const k of ["all_spaces_counted","all_routes_traced","all_symbols_identified","original_layout_digitized","second_pass_reviewed"])if(board.coverage?.[k]!==true)blockers.push("Missing coverage: "+k);
  const names=new Set([...nodes.values()].map(n=>n.name));for(const n of requiredNames)if(!names.has(n))blockers.push("Missing ticket destination: "+n);
  for(const n of nodes.values())if(!adjacency.get(n.id).size&&!(board.water_routes||[]).some(e=>e.status==="confirmed"&&[e.a,e.b,e.via].includes(n.id)))blockers.push("Unconnected location: "+n.id);
 }
 return {errors,blockers,constraints,counts:{locations:nodes.size,land:edges.size,water:water.size},ready:!errors.length&&!blockers.length};
}
module.exports={inspectBoard};
