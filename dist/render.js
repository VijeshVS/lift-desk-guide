import {Vector3 as V,Matrix4} from './three.js'
const grain=new Float32Array(1024*512)
let seed=52843
const noise=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296-.5)
for(let j=0;j<512;j++){
 let hue=noise()*10
 for(let i=0;i<1024;i++){
 const x=i*.01, y=j+4*Math.sin(x*.83+j*.023)+.6*Math.cos(x*2.3+j*.105)
 const k=y*.16+2*Math.sin(x*.43+y*.05)+.25*Math.cos(y*.46+x)
 grain[i+j*1024]=hue+noise()*9+Math.sin(k)*5+2.8*Math.cos(y*.71)+Math.sin(k*5)*3-13*Math.pow((1+Math.sin(2.3*y+1.8*Math.sin(y*.12+x)))*.5,8)+Math.sin(.052*y)*4
 }
}
let zbuf=new Float32Array(0),bitmap,W,H,out
function tri(b,i,j,k,R,G,B,wood){
 const ax=b[i],ay=b[i+1],bx=b[j],by=b[j+1],cx=b[k],cy=b[k+1]
 const u=bx-ax,v=by-ay,q=cx-ax,r=cy-ay,det=u*r-v*q
 if(det>=-.0001)return
 const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
 const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
 if(x1<x0||y1<y0)return
 const ix=r/det,jx=-v/det,iy=-q/det,jy=u/det
 const dz=b[j+2]-b[i+2],ez=b[k+2]-b[i+2],di=b[j+3]-b[i+3],ei=b[k+3]-b[i+3]
 for(let y=y0;y<=y1;y++){
 let l=ix*(x0-ax)+iy*(y-ay),m=jx*(x0-ax)+jy*(y-ay),p=y*W+x0
 for(let x=x0;x<=x1;x++,l+=ix,m+=jx,p++){
 if(l<-.00002||m<-.00002||l+m>1.00002)continue
 const depth=b[i+2]+dz*l+ez*m
 if(depth<=zbuf[p])continue
 zbuf[p]=depth
 const f=b[i+3]+di*l+ei*m
 let g=0
 if(wood){
 const X=(b[i+4]+(b[j+4]-b[i+4])*l+(b[k+4]-b[i+4])*m)|0
 const Y=(b[i+5]+(b[j+5]-b[i+5])*l+(b[k+5]-b[i+5])*m)|0
 g=grain[(X&1023)+(Y&511)*1024]
 }
 out[p]=(Math.min(255,R*f+g)|0)|((Math.min(255,G*f+g)|0)<<8)|((Math.min(255,B*f+g)|0)<<16)|0xff000000
 }
 }
}
let tmp=new Float32Array(0)
function draw(m,mat,active,small){
 const matrix=mat.elements
 const size=m.geometry.boundingSphere??(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere)
 const screenRadius=size.radius*scale+2
 if(Math.abs(matrix[12])*scale>screenRadius+W*.5 || Math.abs(matrix[13])*scale>screenRadius+H*.5)return
 const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,idx=m.geometry.index
 const e=mat.elements,count=p.count,wood=m.wood||0
 if(tmp.length<count*6)tmp=new Float32Array(count*6)
 const b=tmp
 let col=m.c
 if(active)col=active==='E'||active==='F'||active==='H'? (col===0x13161b?col:0xf49a2b):col===0x13161b?col:0x12a586
 let R=col>>16,G=(col>>8)&255,B=col&255
 const light=wood?.81:.72
 for(let i=0,a=0;i<count;i++,a+=6){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 b[a]=(e[0]*x+e[4]*y+e[8]*z+e[12])*scale+W*.5
 b[a+1]=H*.5-(e[1]*x+e[5]*y+e[9]*z+e[13])*scale
 b[a+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
 const h=n.getX(i),j=n.getY(i),k=n.getZ(i)
 const X=e[0]*h+e[4]*j+e[8]*k,Y=e[1]*h+e[5]*j+e[9]*k,Z=e[2]*h+e[6]*j+e[10]*k
 const d=-.46*X+.81*Y+.36*Z
 const spec=Math.max(0,-.28*X+.54*Y+.79*Z)
 const shine=spec**14
 b[a+3]=wood?(.68+.43*d+.055*x/635+.026*Y):(.67+.43*d+.13*Y+.07*y/300+.54*shine+.36*Math.max(0,.88*X+.45*Y+.1*Z)**8)
 if(wood){b[a+4]=(x+636)*.8+wood*135;b[a+5]=(z+165)*1.57+y*1.2+wood*145}
 }
 if(idx){const a=idx.array;for(let i=0;i<a.length;i+=3)tri(b,a[i]*6,a[i+1]*6,a[i+2]*6,R,G,B,wood)}
 else for(let i=0;i<count*6;i+=18)tri(b,i,i+6,i+12,R,G,B,wood)
}
let scale
const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
function project(p,mat){
 const v=p.clone().applyMatrix4(mat)
 return [W/2+v.x*scale,H/2-v.y*scale,v.z]
}
export function viewMatrix(a,b,target){
 const mat=new Matrix4().makeRotationX(b).multiply(new Matrix4().makeRotationY(-a))
 return mat.multiply(new Matrix4().makeTranslation(-target.x,-target.y,-target.z))
}
export function render(canvas,env,opts){
 const {a,b,target,span,small,step,exploded,quality=1}=opts
 const view=viewMatrix(a,b,target)
 W=canvas.width;H=canvas.height;scale=H/span
 const c=canvas.getContext('2d')
 c.clearRect(0,0,W,H)
 if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;bitmap=ctx.createImageData(W,H);out=new Uint32Array(bitmap.data.buffer)}
 if(zbuf.length<W*H)zbuf=new Float32Array(W*H)
 zbuf.fill(-1e9,0,W*H);out.fill(0)
 const coords=(p,m)=>project(p,m?view.clone().multiply(m.matrixWorld):view)
 if(!small&&b>.03){
 const base=step===1?-32:step===2?-718:step>=7?-746:exploded?-132:0
 const p=coords(new V(0,base,0)),x=coords(new V(1,base,0)),z=coords(new V(0,base,1))
 c.save();c.setTransform(x[0]-p[0],x[1]-p[1],z[0]-p[0],z[1]-p[1],p[0],p[1])
 const fade=c.createRadialGradient(0,0,0,0,0,1550)
 fade.addColorStop(0,'rgba(96,116,129,.16)');fade.addColorStop(1,'rgba(96,116,129,0)')
 c.strokeStyle=fade;c.lineWidth=.93*quality/scale
 if(scale<3*quality){
 c.beginPath();for(let i=-1600;i<=1600;i+=100){c.moveTo(-1600,i);c.lineTo(1600,i);c.moveTo(i,-1600);c.lineTo(i,1600)}c.stroke()
 }
 function shadow(x,z,w,h,d){
 c.save();c.translate(x,z);c.scale(w,h)
 const gr=c.createRadialGradient(0,0,0,0,0,1)
 for(let [k,f] of [[0,1],[.5,.53],[.83,.1],[1,0]])gr.addColorStop(k,'rgba(24,36,44,'+f*d+')')
 c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore()
 }
 shadow(18,-40,900,521,.11)
 for(let s of [-1,1]){
 if(!step||step>=3&&step<=6){
 shadow(s*495+20,-19,164,403,.23);shadow(s*495,0,85,411,.39)
 for(let q of [-1,1])shadow(s*495,q*261,66,65,.42)
 }else if(step<=2)shadow(s*495,step===1?-385:0,95,step===1?510:170,.21)
 else shadow(0,s*214,850,216,.16)
 }
 c.restore()
 }
 const frame=new Matrix4()
 function traverse(m,highlight){
 if(!m.visible)return
 if(m.active)highlight=m.key
 if(m.geometry)draw(m,frame.multiplyMatrices(view,m.matrixWorld),highlight,small)
 for(const child of m.children)traverse(child,highlight)
 }
 traverse(env.root,null)
 ctx.putImageData(bitmap,0,0);c.drawImage(layer,0,0)
 if(!small){
 c.save()
 for(const [parent,from,to] of env.guides){
 const X=coords(from,parent),Y=coords(to,parent)
 if(Math.hypot(X[0]-Y[0],X[1]-Y[1])<5*quality)continue
 c.beginPath();c.moveTo(X[0],X[1]);c.lineTo(Y[0],Y[1])
 c.strokeStyle='#d68620';c.setLineDash([4*quality,4*quality]);c.lineWidth=1.8*quality;c.stroke()
 }
 c.restore()
 }
 return (p,m)=>coords(p,m).map(x=>x/quality)
}
