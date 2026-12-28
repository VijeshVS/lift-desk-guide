import {build} from './dist/model.js'
import {parts,steps} from './dist/data.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const counts={}
for(let s=0;s<=12;s++){
 const model=build(s,1)
 const staged={}
 model.root.traverseVisible(o=>{
 if(!o.key)return
 if(o.stage===s)staged[o.key]=(staged[o.key]||0)+1
 })
 if(s){
 assert(existsSync('dist/manual/'+steps[s][1]+'.jpg'))
 const list=Object.fromEntries(steps[s][2].split(' ').map(a=>{const [k,q]=a.split(':');return [k,+(q||1)]}))
 for(const k of ['D','E','F','G','H']){
 if(list[k])counts[k]=(counts[k]||0)+list[k]
 assert.equal(list[k],staged[k])
 }
 }
 for(let t of [0,.5,1])build(s,t).root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
}
for(const k of Object.keys(counts))assert.equal(counts[k],parts[k][1])
for(let s of [3,4,5,6]){
 const m=build(s,1)
 assert(Math.abs(m.refs[5][0].position.x-m.refs[7][0].position.x)<524-32)
}
console.log('Verified 12 steps, rod engagement, page files and consumed hardware',counts)
