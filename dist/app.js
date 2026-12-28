import {Vector3 as V,Box3} from './three.js'
import {build} from './model.js'
import {render,viewMatrix} from './render.js'
import {steps,parts,icons} from './data.js'
const $=s=>document.querySelector(s), stage=$('#stage'),canvas=$('#scene'),labels=$('#labels')
function svg(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
const icon=n=>'<i>'+svg(n)+'</i>'
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=svg(el.dataset.i))
const camAngles=[[.56,.38],[.57,.85],[.55,.45],[2.68,.35],[2.72,.3],[2.48,.43],[.51,.32],[.46,1.02],[.42,1.06],[.55,.62],[.62,.54],[.54,.55],[2.86,1.27]]
// Close-up centre, width, azimuth, elevation. Coordinates are in the assembled desk's frame.
const focuses=[null,[495,685,139,365,.63,.87],[495,-83,0,300,-.56,1.04],[-115,682,-25,660,2.65,.34],[-475,682,0,355,2.14,.26],[605,690,0,380,1.1,.42],[331,681,15,455,.52,.5],[190,730,47,323,.42,.49],[0,641,0,265,.61,.64],[545,592,50,623,-.67,.65],[616,619,-49,312,-.67,.58],[415,616,288,345,2.52,.94],[415,683,232,354,2.78,.77]]
const pinSpecs=[
 [[10,'Desktop',-240,745,-20,-.086,-.104],[1,'Lifting column',-495,403,0,-.152,-.015],[9,'Controller',429,696,329,.214,.058],[3,'Foot',495,28,134,.139,-.024]],
 [[1,'Columns',-495,345,0,-.13,.01],[2,'Crossbeam',10,685,46,.05,-.12],['E','E × 4',495,685,37,.127,.04]],
 [[3,'Feet',495,24,136,-.12,-.08],['E','E × 8',-495,4,0,.14,-.045]],
 [[5,'Drive rod',600,682,0,-.07,-.12],[7,'Motor',-110,682,-61,.08,.14]],
 [[5,'Drive rod',-252,682,0,.05,-.13],[1,'Far socket',-462,682,0,.13,.06]],
 [[4,'Side plate',531,697,-79,-.14,-.06],['E','E × 4',-533,695,0,.12,-.08]],
 [[7,'Motor',367,682,-19,-.14,-.1],['E','E × 2',397,682,38,.12,.1]],
 [[10,'Panels',-309,720,-185,.12,-.09],['H','H × 4',190,732,0,-.1,.135]],
 [['D','Plates × 3',0,714,0,-.12,-.1],['F','F × 6',-595,711,17,.05,.13]],
 [[4,'Side plate',531,706,132,-.07,.13],['F','F × 8',-545,710,186,.12,.05]],
 [[6,'Hook',626,650,-49,-.1,-.1],['F','F × 4',-605,710,-49,.12,.03]],
 [[9,'Controller',415,696,322,-.09,.12],['F','F × 2',370,685,284,.13,-.07]],
 [[8,'Adapter',733,698,140,.1,.1],['G','Clips × 3',436,700,177,-.1,-.13],[9,'Controller',415,700,311,.13,-.08]]
]
let step=0,t=0,playing=false,speed=1,exploded=false,focus=false,showTags=true,turning=false,cam,env,zoom=1,down=false,raf=0,last=0,dirty=true,done=[]
try{done=JSON.parse(localStorage.getItem('desk-steps')||'[]')}catch{}
const save=()=>{try{localStorage.setItem('desk-steps',JSON.stringify(done))}catch{}}
function bounds(env,mat){
 const box=new Box3()
 env.root.traverseVisible(o=>{
 if(!o.geometry)return
 if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
 box.union(o.geometry.boundingBox.clone().applyMatrix4(mat.clone().multiply(o.matrixWorld)))
 })
 return box
}
function fit(s,w,h,thumb=false){
 let [a,b]=camAngles[s],view=viewMatrix(a,b,new V())
 const box=bounds(build(s,s?0:1,!s&&!thumb&&exploded),view)
 if(s)box.union(bounds(build(s,1),view))
 const size=box.getSize(new V()),target=box.getCenter(new V()).applyMatrix4(view.clone().invert())
 const compact=w<550||h<450
 const margin=thumb?.85:s?.83:compact?.82:.77
 const top=thumb?0:h<450?47:76,bot=thumb?0:h<450?54:s?137:116
 const span=Math.max(size.x*h/(w*margin),size.y*h/Math.max(70,(h-top-bot)*(thumb?.88:.87)))
 target.addScaledVector(new V(0,1,0).transformDirection(view.clone().invert()),(top-bot)*.36*span/h)
 return {a,b,target,span}
}
function resetCam(){
 const w=stage.clientWidth,h=stage.clientHeight
 zoom=1
 if(focus){
 let [x,y,z,width,a,b]=focuses[step]
 const target=new V(x,y,z).applyMatrix4(env.root.matrixWorld)
 cam={target,a,b,span:width*Math.max(h/w,Math.min(1.1,430/h+.19))}
 }else cam=fit(step,w,h)
 invalidate()
}
function changeModel(){env=build(step,t,exploded);dirty=false}
function draw(){
 if(dirty)changeModel()
 const w=stage.clientWidth,h=stage.clientHeight
 let quality=Math.min(2.25,1800/w,1780/h)
 if(down||playing||turning)quality=Math.min(1.42,940/w,900/h)
 const W=Math.round(w*quality),H=Math.round(h*quality)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const target=cam.target.clone()
 if(focus&&step===6)target.x=env.refs[7][0].position.x*.72+103
 const project=render(canvas,env,{...cam,target,span:cam.span/zoom,step,quality,exploded})
 drawPins(project,w,h)
}
function drawPins(project,w,h){
 if(!showTags||(focus&&step!==12)||down||turning||zoom>1.55){labels.innerHTML='';return}
 const small=w<580||h<460
 let lines='',html='',used=[]
 const plugs=focus&&step===12
 const pm=env.refs[8][0].position.x-735
 const specs=plugs?[[8,'AC adapter',398,700,279-pm*.76,-.18,-.08],[7,'Motor',437,700,279-pm*.76,.15,-.09]]:pinSpecs[step]
 for(const [id,name,x,y,z,dx,dy] of specs){
  const point=new V(x,y,z)
  const ref=env.refs[id]?.filter(o=>o.visible&&(!(id==="E"||id==="F")||step===o.stage)).sort((a,b)=>a.getWorldPosition(new V()).distanceToSquared(point.clone().applyMatrix4(env.root.matrixWorld))-b.getWorldPosition(new V()).distanceToSquared(point.clone().applyMatrix4(env.root.matrixWorld)))[0]
  if(exploded){
   if(id===10){point.y+=225;point.z-=84}
   if(id===9){point.y+=67;point.z+=120}
   if(id===3)point.y-=130
  }
  if(step===1&&id===2)point.z=ref.position.z
  if(step===2&&id===3)point.y=ref.position.y
  if(step===3&&id===5)point.x=env.refs[5][0].position.x+199
  if((step===3||step===6)&&id===7)point.x=ref.position.x
  if(step===4&&id===5)point.x=env.refs[5][0].position.x-305
  if(step===5&&id===4)point.x=env.refs[4][1].position.x+36
  if(step===7&&id==='H')point.z=ref.position.z
  if(step===8&&id==='D')point.y=ref.position.y
  if(step===9&&id===4)point.y+=ref.parent.position.y
  if(step===10&&id===6)point.y=ref.position.y-70
  if(step===11&&id===9)point.y=ref.position.y
  if(!plugs&&step===12&&id===8)point.x=ref.position.x
  if(id==='E'||id==='F'||id==='G')point.copy(ref.getWorldPosition(new V())).applyMatrix4(env.root.matrixWorld.clone().invert())
  const [u,v]=project(point,env.root)
  if(u<0||v<0||u>w||v>h)continue
  const half=name.length*(small?3.45:3.85)+(small?11:16)
  let endX=Math.min(w-half-(small&&step?49:11),Math.max(half+11,u+dx*Math.min(w,1080)))
  let endY=Math.min(h-(small?62:step?158:134),Math.max(small?62:94,v+dy*Math.min(h,880)))
  if(small&&!step&&id===9)endX=Math.max(half+4,u-40)
  if(small&&!step&&id===1)endX=Math.max(half+5,u-81)
  if(small&&!step&&id===10){endX=Math.max(half+6,u-75);endY=Math.max(61,v-48)}
  if(small&&!step&&h<305&&id===1)continue
  if(Math.abs(endX-u)<half+6&&Math.abs(endY-v)<26)endY=v+(v<h*.5?40:-40)
  if(!step&&small&&id===9)endY=v+42
  if(used.some(([X,Y,D])=>Math.abs(X-endX)<D+half&&Math.abs(Y-endY)<36))continue
  used.push([endX,endY,half])
  lines+='<path d="M'+u+' '+v+' L'+endX+' '+endY+'" stroke="#637b80" stroke-width="1.2" fill="none"/><circle cx="'+u+'" cy="'+v+'" r="'+(small?4.5:6)+'" fill="#09836a" stroke="white" stroke-width="2"/>'
  html+='<button class="pin" data-part="'+id+'" style="left:'+endX+'px;top:'+endY+'px">'+name+'</button>'
 }
 labels.innerHTML='<svg>'+lines+'</svg>'+html
}
function invalidate(){if(!raf)raf=requestAnimationFrame(tick)}
function tick(now){
 raf=0
 const delta=last?Math.min(230,now-last):0;last=now
 if(playing){t=Math.min(1,t+delta*speed/(step===3||step===12?6300:4900));dirty=true
 if(t>=1)playing=false
 updatePlayer()}
 if(turning)cam.a+=delta*.00043
 draw()
 if(playing||turning)invalidate();else last=0
}
function setZoom(factor){zoom=Math.max(.45,Math.min(10,zoom*factor));invalidate()}
function spin(rotate){turning=rotate;$('#turn').setAttribute('aria-pressed',rotate);invalidate()}
function turn(x,y){cam.a-=x*.008;cam.b=Math.max(-1.54,Math.min(1.54,cam.b+y*.008));invalidate()}
const pts=new Map()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);down=true;spin(false)}
canvas.onpointermove=e=>{
 const old=pts.get(e.pointerId);if(!old)return
 const x=e.clientX,y=e.clientY
 if(pts.size===1)turn(x-old[0],y-old[1])
 else{
 const [px,py]=Array.from(pts).find(([id])=>id!==e.pointerId)[1]
 setZoom(Math.hypot(px-x,py-y)/Math.max(1,Math.hypot(px-old[0],py-old[1])))
 }
 pts.set(e.pointerId,[x,y])
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{pts.delete(e.pointerId);down=pts.size>0;invalidate()}
canvas.onwheel=e=>{e.preventDefault();setZoom(Math.exp(-e.deltaY*.0015))}
canvas.onkeydown=e=>{const map={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,12],ArrowDown:[0,-12]};if(map[e.key]){e.preventDefault();turn(...map[e.key])}if(e.key==='+'||e.key==='=')setZoom(1.2);if(e.key==='-')setZoom(1/1.2)}
$('#plus').onclick=()=>setZoom(1.24);$('#minus').onclick=()=>setZoom(1/1.24)
$('#reset').onclick=()=>{spin(false);resetCam()}
$('#tags').onclick=()=>{$('#tags').setAttribute('aria-pressed',showTags=!showTags);invalidate()}
$('#turn').onclick=()=>spin(!turning)
function expand(){
 const big=stage.classList.toggle('full')
 $('#expand').innerHTML=icon(big?'shrink':'expand')
 $('#expand').title=big?'Exit expanded view':'Expand view'
 $('#expand').setAttribute('aria-label',$('#expand').title);resetCam()
}
$('#expand').innerHTML=icon('expand')
$('#expand').onclick=expand
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('full')&&!dlg.open)expand()})
function updatePlayer(){
 $('#play').innerHTML=icon(playing?'pause':t>=1?'reset':'play')
 $('#play').title=playing?'Pause':t>=1?'Replay':'Play'
 $('#play').setAttribute('aria-label',$('#play').title)
 $('#time').value=t*1000
}
$('#play').onclick=()=>{if(t>=1)t=0;playing=!playing;updatePlayer();invalidate()}
$('#speed').onclick=()=>{speed=speed===1?.5:speed===.5?1.5:1;$('#speed').textContent=speed+'×'}
$('#time').oninput=e=>{playing=false;t=e.target.value/1000;dirty=true;updatePlayer();invalidate()}
function modes(){
 const options=step?[['cube','Full step'],['focus','Close-up']]:[['cube','Assembled'],['layers','Exploded']]
 $('#modes').innerHTML=options.map(([i,title],k)=>'<button aria-pressed="'+(Boolean(k)===(step?focus:exploded))+'">'+icon(i)+title+'</button>').join('')
 $('#modes').querySelectorAll('button').forEach((el,k)=>el.onclick=()=>{
 spin(false);if(step)focus=!!k;else exploded=!!k
 changeModel();modes();resetCam()
 })
}
const previews=new Map()
function illustration(i){
 if(previews.has(i))return previews.get(i)
 const el=document.createElement('canvas')
 el.width=222;el.height=162;el.setAttribute('aria-hidden','true')
 const opts=fit(i,222,162,true)
 render(el,build(i,.22),{...opts,step:i,small:true})
 previews.set(i,el);return el
}
const progress=n=>'<div class="progress"><div style="width:'+n*100/12+'%"></div></div>'
const need=(k,q)=>'<button class="need" data-part="'+k+'"><span class="code">'+k+'</span>'+parts[k][0]+'<small>× '+(q||1)+'</small></button>'
function go(num){
 step=num;exploded=focus=false;spin(false);t=step?0:1;playing=!!step&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 changeModel();modes();updatePlayer()
 stage.classList.toggle('instep',!!step)
 $('#hint').hidden=!!step;$('#player').hidden=!step
 $('#tags').setAttribute('aria-pressed',showTags)
 const top=$('#top'),body=$('#body'),foot=$('footer')
 top.classList.toggle('step',!!step)
 body.scrollTop=0
 if(!step){
 top.innerHTML='<h1>Electric standing desk</h1><div class="meta">'+icon('layers')+'12 steps<em></em>'+icon('tool')+'3 tools<em></em>'+icon('people')+'2 people</div><div class="row head"><h2>Assembly steps</h2><span>'+done.length+' of 12 done</span></div>'+progress(done.length)
 body.innerHTML=''
 for(let i=1;i<=12;i++){
 const btn=document.createElement('button')
 btn.className='item'+(done.includes(i)?' done':'')
 btn.innerHTML='<span class="num">'+(done.includes(i)?icon('check'):i)+'</span>'
 btn.append(illustration(i),document.createTextNode(steps[i][0]))
 btn.onclick=()=>go(i);body.append(btn)
 }
 foot.innerHTML='<button class="primary">'+icon(done.length===12?'reset':'play')+(done.length===12?'Start over':done.length?'Continue assembly':'Start assembly')+'</button>'
 foot.firstChild.onclick=()=>{if(done.length===12){done=[];save()}go(steps.findIndex((s,i)=>i&&!done.includes(i)))}
 }else{
 const [title,page,list,first,next,tip,detail]=steps[step]
 top.innerHTML='<div class="row"><div class="kicker">Step '+step+' of 12</div><button id="all" class="link">'+icon('list')+'All steps</button></div>'+progress(step)+'<h1>'+title+'</h1>'
 $('#all').onclick=()=>go(0)
 body.innerHTML='<p>'+first+'</p><p>'+next+'</p><button class="link" id="inspect">'+icon('focus')+detail+'</button><h3 style="margin-top:0">What you’ll need</h3>'+list.split(' ').map(a=>need(...a.split(':'))).join('')+'<div class="tip">'+icon('info')+tip+'</div><button class="link" id="source">'+icon('book')+'View manual · Page '+page+'</button>'
 $('#inspect').onclick=()=>{focus=true;spin(false);modes();resetCam();if(t===1){t=0;playing=true;invalidate()}}
 $('#source').onclick=()=>manual(page)
 foot.innerHTML='<button class="prev">'+(step===1?'Overview':'Back')+'</button><button class="primary">'+icon('check')+(step<12?'Complete & next':'Complete step')+'</button>'
 foot.firstChild.onclick=()=>go(step-1)
 foot.lastChild.onclick=()=>{if(!done.includes(step)){done.push(step);save()}const complete=done.length===12;go(complete||step===12?0:step+1);if(complete)popup('Assembly complete','<p>All 12 steps are complete. With help, place the desk upright. Check the feet, cable slack and rod clearance before plugging it in.</p><p>Refer to the manufacturer’s operating instructions for initial setup.</p>')}
 }
 resetCam()
}
const dlg=$('dialog'),content=$('#dcontent')
function popup(title,body,photo=false){
 playing=false;updatePlayer();spin(false)
 dlg.classList.toggle('photo',photo);$('#dtop h2').textContent=title;content.innerHTML=body
 if(!dlg.open)dlg.showModal()
 content.scrollTop=0
}
function manual(i){
 popup('Assembly manual','<div class="tools"><button class="outline" id="prior">Previous</button>Page '+i+' / 9<button class="outline" id="next">Next</button><button class="outline" id="magnify" title="Zoom page" aria-label="Zoom page">'+icon('focus')+'</button></div><div class="paper"><img src="manual/'+i+'.jpg" alt="Original manual, page '+i+'"></div>',true)
 $('#prior').disabled=i===1;$('#next').disabled=i===9
 $('#prior').onclick=()=>manual(i-1);$('#next').onclick=()=>manual(i+1)
 const img=$('.paper img')
 $('#magnify').onclick=img.onclick=()=>img.classList.toggle('large')
}
$('#manual').onclick=()=>manual(step?steps[step][1]:1)
$('#brand').onclick=()=>go(0)
$('#close').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg&&!(e.clientX>dlg.offsetLeft&&e.clientX<dlg.offsetLeft+dlg.offsetWidth&&e.clientY>dlg.offsetTop&&e.clientY<dlg.offsetTop+dlg.offsetHeight))dlg.close()}
function inventory(){
 popup('Parts list','<p>Match the numbers and letters on page 1 to the parts in your kit.</p>'+[['Desk parts','1 2 3 4 5 6 7 8 9 10'],['Tools','A B C'],['Hardware','D E F G H']].map(([title,keys])=>'<h3>'+title+'</h3>'+keys.split(' ').map(k=>need(k,parts[k][1])).join('')).join('')+'<button class="link" id="diagram">'+icon('book')+'Original parts diagram</button>')
 $('#diagram').onclick=()=>manual(1)
}
$('#parts').onclick=inventory
document.body.addEventListener('click',e=>{
 const btn=e.target.closest('[data-part]');if(!btn)return
 const k=btn.dataset.part,[name,count,note,s]=parts[k]
 const isTool=['A','B','C'].includes(k)
 popup(k+' · '+name,(isTool?'':'<canvas class="detail" width="850" height="350"></canvas>')+'<h3>Quantity in kit · '+count+'</h3><p>'+note+'</p><div class="row"><button class="link" id="inventory">All parts</button><button class="link" id="diagram">'+icon('book')+'Manual page 1</button></div><button class="primary" id="jump">Go to step '+s+'</button>')
 if(!isTool){
 const res=build(k==='8'?12:0,1)
 const obj=res.refs[k][0]
 obj.removeFromParent();obj.position.set(0,0,0)
 if(k==='F'||k==='E')obj.rotation.set(0,0,-.59)
 if(k==='G')obj.rotation.x=2.9
 obj.updateMatrixWorld()
 const a=k==='1'?1.32:.6,b=.39
 if(k==='1')obj.rotation.z=-1.4
 obj.traverse(o=>{if(o!==obj&&o.key)o.visible=false})
 obj.updateMatrixWorld()
 const view=viewMatrix(a,b,new V()),box=bounds({root:obj},view),size=box.getSize(new V())
 render($('.detail'),{root:obj},{a,b,span:Math.max(size.y*1.4,size.x*.54),target:box.getCenter(new V()).applyMatrix4(view.invert()),small:true})
 }
 $('#inventory').onclick=inventory;$('#diagram').onclick=()=>manual(1)
 $('#jump').onclick=()=>{dlg.close();go(s)}
})
$('#help').onclick=()=>popup('Using the guide','<h3>Explore the model</h3><p>Drag to rotate. Pinch or scroll to zoom. Select a part label for its name and quantity. Reset view restores the starting angle.</p><h3>Follow a step</h3><p>Select Close-up to inspect the joint. Drag the playback slider or replay the motion at half speed. Green marks the parts being fitted. Orange highlights fasteners and dowels.</p><h3>Track your progress</h3><p>Complete each step to save your progress on this browser. All steps takes you back to the overview.</p><h3>Before you start</h3><p>Use a soft, level surface and get help when turning the frame or desk. Keep power disconnected during assembly.</p><p>The colours, dimensions and hole spacing are illustrative. Use the actual pilot holes and the original manual for placement. The nine supplied pages cover assembly only.</p>')
go(0)
new ResizeObserver(()=>resetCam()).observe(stage)
