import {Group,Mesh,BoxGeometry,CylinderGeometry,TubeGeometry,CatmullRomCurve3,Vector3 as V} from './three.js'
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js'
const steel=0x424851, inner=0x646b75, dark=0x22272d,black=0x13161b,silver=0xaab1ba, oak=0xe9b87f, mint=0x13bb94, gold=0xffa637
const cache=new Map(),PI=Math.PI
function geo(k,make){if(!cache.has(k))cache.set(k,make());return cache.get(k)}
function put(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
function group(p,...xyz){return put(p,new Group(),...xyz)}
function mesh(p,g,c,x,y,z){const m=put(p,new Mesh(g,null),x,y,z);m.c=c;return m}
function box(p,c,x,y,z,a,b,d,r=0){return mesh(p,geo([a,b,d,r].join(),()=>r?new RoundedBoxGeometry(a,b,d,1,r):new BoxGeometry(a,b,d)),c,x,y,z)}
function cy(p,c,x,y,z,r,h,axis='y',n=20,base=r){
 const m=mesh(p,geo(['c',r,h,n,base].join(),()=>new CylinderGeometry(r,base,h,n)),c,x,y,z)
 if(axis==='x')m.rotation.z=-PI/2
 if(axis==='z')m.rotation.x=PI/2
 return m
}
function tube(p,c,r,pts){
 const make=()=>new TubeGeometry(new CatmullRomCurve3(pts.map(v=>new V(...v))),pts.length*4,r,8);return mesh(p,r===3.5?make():geo('t'+r+pts.join(),make),c,0,0,0)
}
function makeBolt(p,F){
 cy(p,silver,0,-8,0,3.4,16,'y',10,F?0.1:3.4)
 for(let i=0;i<5;i++)cy(p,inner,0,-2-i*2.6,0,4-i*(F?.6:0),1,'y',10,2)
 cy(p,dark,0,1,0,7.8,2)
 cy(p,silver,0,3.5,0,5.6,4,'y',20,7.6)
 if(F){box(p,black,0,5.6,0,8,.5,1.8);box(p,black,0,5.6,0,1.8,.5,8)}
 else cy(p,black,0,5.6,0,3.4,.4,'y',6)
}
function display(p){
 box(p,black,0,0,0,125,31,37,5)
 box(p,0x30343a,0,0,18.7,120,26,2,1)
 box(p,0x0c1013,-34,0,20,43,21,2,1)
 for(let i=0;i<2;i++){
 let x=-42+15*i
 for(let [dx,dy] of [[0,7],[5,3.5],[5,-3.5],...(i?[[0,0],[0,-7],[-5,-3.5]]:[])])box(p,0x9bfde5,x+dx,dy,21.3,dx?2:9,dx?6:2,1)
 }
 for(let i=0;i<4;i++){
 const x=0+i*16
 cy(p,dark,x,0,20,7,3,'z')
 if(i<2)for(let j of [-1,1])box(p,0xe2e7e9,x+1.7*j,0,22,5,1.5,1).rotation.z=(i?1:-1)*j*.7
 else cy(p,silver,x,0,22,1.5,1,'z')
 }
}
function hook(g,s){
 box(g,steel,-s*13,-2,0,35,4,20,1)
 box(g,steel,0,-29,0,6,58,20,2)
 for(let i=0;i<=16;i++){
 const a=i*PI/16
 box(g,steel,s*(1-Math.cos(a))*20,-56-Math.sin(a)*20,0,6,5,20).rotation.z=-s*a
 }
 box(g,dark,s*40,-50,0,8,17,22,3)
}
function motor(g){
 box(g,steel,0,0,31,82,48,5,2)
 box(g,inner,0,0,4,52,50,55,5)
 cy(g,dark,0,0,0,24,60,'x')
 cy(g,inner,0,0,0,17,64,'x')
 cy(g,black,0,0,0,9,65,'x',6)
 cy(g,steel,0,0,-70,29,93,'z',32)
 for(let z of [-116,-110,-31])cy(g,dark,0,0,z,30,5,'z')
 cy(g,inner,0,0,-122,18,8,'z')
 cy(g,dark,0,0,-127,10,5,'z')
}
const S=[-1,1]
export function build(step,t=0,explode=false,thumb=false){
 const root=new Group(), frame=group(root), refs={}, guides=[], movements=[]
 const ex=explode?1:0
 const lerp=(a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return 1-k*k*(3-2*k)}
 const onlyDeck=step===7||step===8
 function part(p,k,x,y,z,stage,vec=[0,0,0],delay=0,end=.58,spread=[0,0,0]){
  const g=group(p,x,y,z)
  g.visible=!step||step>=stage
  if(!refs[k])refs[k]=[]
  refs[k].push(g);g.key=k;g.stage=stage
  const m=stage===step?lerp(delay,end):0
  const v=new V(...vec)
  if(m>.03&&v.length()>0)movements.push([g,v.clone().multiplyScalar(m)])
  g.position.addScaledVector(v,m).addScaledVector(new V(...spread),ex)
  if(stage===step)g.active=true
  return g
 }
 function bolt(p,stage,x,y,z,axis,sign,dist=90,delay=.45){
  const F=stage>=8
  const d=dist*sign, v=axis==='x'?[d,0,0]:axis==='z'?[0,0,d]:[0,d,0]
  const g=part(p,F?'F':'E',x,y,z,stage,v,delay,.97)
  if(axis==='x')g.rotation.z=-sign*PI/2
  if(axis==='y'&&sign<0)g.rotation.z=PI
  if(axis==='z')g.rotation.x=sign*PI/2
  const child=group(g)
  if(step===stage)child.rotation.y=lerp(.69,.97)*PI*5
  makeBolt(child,F)
  if(stage===step&&t<.96){
   const start=new V(x,y,z),to=g.position.clone()
   guides.push([p,start,to])
  }
 }
 if(step===1)root.rotation.x=-PI/2
 if(step===2||step>=7)root.rotation.z=PI
 if(step===9)frame.position.y=-180*lerp(0,.56)
 frame.visible=!onlyDeck
 for(const s of S){
  const x=495*s
  const leg=part(frame,1,x,0,0,1)
  leg.active=false
  box(leg,inner,0,151,0,56,228,51,4)
  box(leg,steel,0,485,0,67,464,62,4)
  box(leg,dark,0,256,0,69,13,64,3)
  box(leg,dark,0,43,0,58,8,53,2)
  box(leg,steel,0,715,0,67,6,62,1)
  for(let q of S){
   cy(leg,black,34*q,682,0,12,2,'x')
   cy(leg,inner,35*q,682,0,9,2,'x')
   cy(leg,black,36*q,682,0,6.8,1,'x',6)
   for(let b of S){
    cy(leg,black,33.5*s,694,q*20,4,2,'x')
    cy(leg,black,19*q,39,15*b,4,2)
   }
   cy(leg,black,q*18,685,31.3,4,1,'z')
   cy(leg,dark,q*19,275,31.5,3.6,1,'z')
  }
  const foot=part(frame,3,x,24,0,2,[0,-125,0],0,.52,[0,-130,0])
  box(foot,steel,0,0,0,70,32,595,5)
  for(let q of S){
   box(foot,dark,0,0,295*q,69,31,9,3)
   cy(foot,black,0,-20,261*q,26,9)
   cy(foot,inner,0,-17,261*q,20,3)
   for(let b of S){
    cy(foot,black,q*19,-16,b*15,5,1)
    bolt(foot,2,q*19,-16,b*15,'y',-1,82)
   }
  }
  const side=part(frame,4,x,0,0,5,[s*132,0,0],0,.5,[s*120,0,0])
  box(side,steel,s*36,699,0,4,38,400,1.9)
  box(side,steel,s*48,717,0,28,6,403,2)
  for(let q of S){
   cy(side,black,s*38,694,q*20,4.8,1,'x')
   bolt(side,5,s*38,694,q*20,'x',s)
   for(let z of [81,186]){
    cy(side,black,s*50,714,z*q,4.5,1)
    bolt(side,9,s*50,714,z*q,'y',-1,110,.53)
   }
  }
 }
 const beam=part(frame,2,0,685,46,1,[0,0,150],0,.54,[0,0,120])
 box(beam,steel,0,0,-12,1052,53,5,1.6)
 for(let q of S){
  box(beam,steel,0,24*q,0,1052,5,28,1.6)
  box(beam,dark,q*418,0,-9,50,14,2,1)
  for(let b of S){
   cy(beam,black,q*495+b*18,0,-9.4,4.5,1,'z')
   bolt(beam,1,q*495+b*18,0,-9, 'z',1,100)
  }
  cy(beam,black,367+q*30,-3,-9,4,1,'z')
  bolt(beam,6,367+q*30,-3,-9,'z',1,102,.5)
 }
 const rod=part(frame,5,0,682,0,3,[0,0,0],0,1,[0,-125,0])
 rod.position.x=step===3?365+720*lerp(.02,.61):step===4?365*lerp(0,.92):0
 if(step===4)rod.active=true
 cy(rod,0x939da9,0,0,0,5.4,1048,'x',6)
 const mot=part(frame,7,367,682,0,3,[240,0,0],.46,.99,[0,-125,0])
 if(step>=3&&step<=5)mot.position.x=-110-(step===3?214*lerp(.5,.98):0)
 if(step===6){mot.position.x=367-477*lerp(.03,.56);mot.active=true}
 motor(mot)
 if(step===4&&rod.position.x-524>-462)guides.push([frame,new V(rod.position.x-524,682,0),new V(-464,682,0)])
 if(step===3&&rod.position.x-524>mot.position.x+32)guides.push([frame,new V(rod.position.x-524,682,0),new V(mot.position.x,682,0)])
 const panels=[]
 for(let s of S){
  const panel=part(root,10,0,732.5,s*160.5,7,[0,0,s===1?205:0],.4,.97,[0,225,s*84])
  panel.active=false;panels.push(panel)
  const board=box(panel,oak,0,0,0,1270,25,320,6)
  board.wood=s
  box(panel,0x83552e,0,0,-159.7*s,1262,21,1)
  if(s===-1)box(panel,0x915928,0,0,160,1259,24,1)
  for(let q of S){
   for(let z of [81,186])cy(panel,0x704327,545*q,-12.5,s*(z-160.5),3.6,1)
   cy(panel,0x704327,595*q,-12.5,s*(17-160.5),3.5,1)
   if(s===1)cy(panel,0x704327,415+q*45,-12.5,126,3.5,1)
  }
  cy(panel,0x704327,0,-12.5,s*(17-160.5),3.5,1)
 }
 for(let x of [-565,-190,190,565]){
  const pin=part(root,'H',x,732.5,0,7,[0,0,93],0,.43,[0,225,0])
  cy(pin,0x966332,0,0,0,5,42,'z')
  for(let i=0;i<9;i++)cy(pin,0xcfa168,0,0,i*4-16,5.5,1.8,'z',12)
  cy(panels[0],0x5b381b,x,0,160,5.7,1,'z')
 }
 for(let x of [-595,0,595]){
  const plate=part(root,'D',x,717,0,8,[0,-86,0],.02,.55,[0,125,0])
  box(plate,inner,0,0,0,24,6,54,3)
  for(let q of S){
   cy(plate,black,0,-3,17*q,5,1)
   bolt(plate,8,0,-3,17*q,'y',-1,75)
  }
 }
 for(let s of S){
  const g=part(root,6,s*626,720,-49,10,[0,-118,0],0,.53,[s*115,80,0])
  hook(g,s)
  for(let i of [9,23]){
   bolt(g,10,-s*i,-4,0,'y',-1,80)
   cy(panels[0],0x704327,s*(626-i),-12.5,111.5,3.5,1)
  }
 }
 const pad=part(root,9,415,700,311,11,[0,-102,0],0,.51,[0,67,120])
 box(pad,steel,0,17,-16,116,6,55,2)
 const screen=group(pad);screen.rotation.x=.22;display(screen)
 for(let q of S)bolt(pad,11,q*45,14,-27,'y',-1,83)
 const ac=part(root,8,735,697,142,12,[75,0,0],0,.5)
 box(ac,dark,0,0,0,89,47,51,5)
 for(let q of S)cy(ac,silver,52,0,q*10,3.5,21,'x')
 const wire=group(root);wire.visible=(!step||step===12)&&!ex
 const plug=step===12?lerp(0,.54)*57:0
 for(let x of [398,437]){
  box(pad,inner,x-415,0,-20,21,15,7,1)
  box(pad,black,x-415,0,-24,18,12,2)
 }
 tube(wire,black,3.5,[[367,682,-112],[407,671,-102],[432,644,-26],[436,645,59],[436,697,105],[436,700,206-plug*.5],[437,700,282-plug]])
 tube(wire,dark,3.5,[[398,700,282-plug],[398,700,201-plug*.33],[399,696,155],[436,682,142],[497,690,142],[610,699,142],[ac.position.x-41,697,142]])
 for(let x of [398,437]){
  box(wire,inner,x,699,279-plug,16,11,19,2)
  box(wire,black,x,699,290-plug,13,8,9,1)
 }
 for(let [x,z] of [[435,114],[436,178],[398,202]]){
  const clip=part(root,'G',x,712,z,12,[0,-74,0],.54,.96,[0,103,0])
  box(clip,black,0,5,0,28,5,16,1)
  tube(clip,steel,2.7,[[-10,4,0],[-10,-15,0],[0,-20,0],[10,-15,0],[10,4,0]])
 }
 if(!step)ac.visible=wire.visible=false
 if(step===12&&t<.54)for(let x of [398,437])guides.push([wire,new V(x,700,294-plug),new V(x,700,295)])
 root.updateMatrixWorld()
 return {root,refs,guides,movements}
}
