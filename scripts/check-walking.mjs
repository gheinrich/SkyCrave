import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export function checkWalking(html){
 const module=name=>{const start='/* MODULE_START '+name+' */',end='/* MODULE_END '+name+' */',a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a,'Missing animation module: '+name);return html.slice(a+start.length,b);};
 const fn=name=>{const a=html.indexOf('function '+name+'(');assert.ok(a>=0,'Missing '+name);let b=html.indexOf('{',a),depth=1;for(b++;b<html.length&&depth;b++){if(html[b]==='{')depth++;if(html[b]==='}')depth--;}return html.slice(a,b);};
 assert.match(fn('tickFighter'),/advanceWalkCycle\(f,f\.x-oldX,dt\)/,'Physics must drive walking by actual displacement');
 assert.match(fn('preparePhotoRig'),/entry\.rig==='dobbyOpen'\)return prepareContinuousPhotoRig/,'Dobby must keep its continuous shoulders after updates');
 assert.match(fn('drawPhotoCharacter'),/art\.continuous\)\{drawContinuousPhoto/,'Dobby must use its connected surface renderer');
 assert.doesNotMatch(module('arena-photo-characters.js'),/prepareOpenPhotoArms/,'Do not restore the overlapping Dobby arm cutouts');
 const sandbox={Math,outfitFor:()=>null,PHOTO_ANIMATION_ART:{},ACTOR_SCALE:.7,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lerp:(a,b,t)=>a+(b-a)*t,smooth:t=>t*t*(3-2*t)};
 vm.runInNewContext(fn('jointChain')+'\n'+module('arena-locomotion.js')+'\n'+module('arena-photo-characters.js')+'\nthis.api={PHOTO_RIGS,COSTUME_PHOTO_RIGS,photoCharacters,referenceWalkPose,advanceWalkCycle,walkStep,photoFrameIndex,blasterStrikePose,version:REFERENCE_WALK_VERSION};',sandbox,{timeout:5000});
 const api=sandbox.api;assert.ok(api.version>=2,'The articulated walk must survive releases');
 let samples=0;
 const fighter=hero=>({hero,grounded:true,moveBlend:1,walk:0,face:1,attack:null,paralysis:0,stun:0,dodge:0});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(const [hero,spec]of Object.entries({...api.PHOTO_RIGS,...api.COSTUME_PHOTO_RIGS})){
  const legs=spec.legs.map(l=>{const pt=p=>({x:p[0],y:p[1]}),hip=pt(l.hip),knee=pt(l.knee),ankle=pt(l.ankle);return {hip,knee,ankle,lengths:[distance(hip,knee),distance(knee,ankle)]};});
  const art={legs,spec,h:spec.size[1],forward:spec.forward??(hero==='trooper'?-1:1),scale:(hero==='dobby'?151:172)/(spec.anchor[1]-spec.top),stride:Math.min(...legs.map(l=>l.lengths[0]+l.lengths[1]))*(spec.strideRatio||.58)};
  api.photoCharacters[hero]=art;
  const bends=[[],[]],lifts=[0,0];
  for(const blend of [0,.25,.6,1])for(let n=0;n<=120;n++){
   const f={...fighter(hero),moveBlend:blend,walk:n/120*Math.PI*2},motion=api.referenceWalkPose(f,art);
   motion.poses.forEach((p,i)=>{const l=legs[i];assert.ok(Math.abs(distance(p.root,p.knee)-l.lengths[0])<1e-7,hero+' thigh length');assert.ok(Math.abs(distance(p.knee,p.ankle)-l.lengths[1])<1e-7,hero+' shin length');
    if(blend===1){if(p.step.planted)assert.ok(Math.abs(p.ankle.y+motion.bodyY-l.ankle.y)<1e-7,hero+' planted foot');bends[i].push(p.lower-p.upper);lifts[i]=Math.max(lifts[i],l.ankle.y-p.ankle.y-motion.bodyY);}
   });samples++;
  }
  for(let i=0;i<2;i++){assert.ok(Math.max(...bends[i])-Math.min(...bends[i])>.4,hero+' knee must flex');assert.ok(lifts[i]>10,hero+' swing foot must lift');}
  const start=api.referenceWalkPose(fighter(hero),art),end=api.referenceWalkPose({...fighter(hero),walk:Math.PI*2},art);
  for(let i=0;i<2;i++)assert.ok(distance(start.poses[i].ankle,end.poses[i].ankle)<1e-7,hero+' seamless loop');
  const f={...fighter(hero),walk:.1*Math.PI*2};let worldX=0;
  const footX=()=>worldX+api.referenceWalkPose(f,art).poses[0].ankle.x*art.scale*.7*art.forward;
  const before=footX();worldX+=350/120;api.advanceWalkCycle(f,350/120,1/120);assert.ok(Math.abs(footX()-before)<1e-7,hero+' support foot must not slide at steady speed');
  const parked=f.walk;for(let i=0;i<120;i++)api.advanceWalkCycle(f,0,1/120);assert.equal(f.walk,parked,hero+' wall/idle cannot advance phase');assert.equal(f.moveBlend,0,hero+' idle must settle');
  for(const flag of [{grounded:false},{stun:1},{paralysis:1},{dodge:1},{attack:{type:'light'}}]){const stopped={...fighter(hero),...flag,walk:1};api.advanceWalkCycle(stopped,3,1/120);assert.equal(stopped.walk,1,hero+' non-walking state');assert.equal(api.referenceWalkPose(stopped,art).move,0);}
 }
 // A butt strike must keep both wrists attached and every arm bone rigid.
 const spec=api.PHOTO_RIGS.trooper,pt=p=>({x:p[0],y:p[1]});
 const gun={w:spec.size[0],h:spec.size[1],weapon:{grip:pt(spec.blaster.grip),stock:pt(spec.blaster.stock),muzzle:pt(spec.blaster.muzzle)},arms:spec.arms.map(a=>{const hip=pt(a.hip),knee=pt(a.knee),ankle=pt(a.ankle);return {hip,knee,ankle,lengths:[distance(hip,knee),distance(knee,ankle)]};})};
 for(let n=0;n<=120;n++){
  const pose=api.blasterStrikePose({attack:{type:'light',t:n/120*.27,windup:.045,active:.12,duration:.27}},gun);
  pose.arms.forEach((p,i)=>{const a=gun.arms[i],g=gun.weapon.grip,c=Math.cos(pose.angle),s=Math.sin(pose.angle),target={x:pose.grip.x+(a.ankle.x-g.x)*c-(a.ankle.y-g.y)*s,y:pose.grip.y+(a.ankle.x-g.x)*s+(a.ankle.y-g.y)*c};
   assert.ok(distance(p.ankle,target)<.15,'Blaster grip must stay attached to each wrist');assert.ok(Math.abs(distance(p.root,p.knee)-a.lengths[0])<1e-7,'Rigid upper arm');assert.ok(Math.abs(distance(p.knee,p.ankle)-a.lengths[1])<1e-7,'Rigid forearm');
  });
 }
 const impact=api.blasterStrikePose({attack:{type:'light',t:.09,windup:.045,active:.12,duration:.27}},gun);assert.ok(impact.stock.x<impact.grip.x-45,'The stock leads the butt strike');
 const frames=new Set();for(let i=0;i<8;i++)frames.add(api.photoFrameIndex({...fighter('jedi'),walk:(i+.05)/8*Math.PI*2},false));assert.equal(frames.size,8,'Jedi must retain all walking poses');
 assert.equal(api.photoFrameIndex({...fighter('jedi'),grounded:false},false),8);
 assert.equal(api.photoFrameIndex({...fighter('jedi'),paralysis:1},false),8);
 for(const field of ['x','lift','roll'])assert.ok(Math.abs(api.walkStep(1-1e-8,1)[field]-api.walkStep(0,1)[field])<1e-6,'Seamless '+field+' at cycle boundary');
 return {version:api.version,poseSamples:samples,buttStrikeSamples:121,referenceCharacters:5,costumeRigs:Object.keys(api.COSTUME_PHOTO_RIGS).length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=process.argv[2];assert.ok(file,'Pass the built HTML file');
 console.log('Walking checks passed:',JSON.stringify(checkWalking(await readFile(file,'utf8'))));
}
