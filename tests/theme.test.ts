import {readFileSync,readdirSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'

const css=readFileSync('src/tokens.css','utf8')
function luminance(name:string){
 const hex=css.match(new RegExp('--'+name+':#([a-f0-9]+);'))?.[1]
 assert.ok(hex,'Missing colour '+name)
 const [r,g,b]=(hex.length===3?hex.split('').map(s=>s+s):hex.match(/../g)!).map(s=>{
  const v=parseInt(s,16)/255
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
 })
 return r*.2126+g*.7152+b*.0722
}
function contrast(fg:string,bg:string,min:number){
 const a=luminance(fg),b=luminance(bg)
 const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
 assert.ok(ratio>=min,fg+' on '+bg+' contrast '+ratio.toFixed(2))
}
test('text, actions and selection indicators maintain contrast across dark surfaces',()=>{
 for(const surface of ['surface','bg','hover','tint','raised','selected-row']){
  for(const fg of ['accent','muted','ink','warning','success'])contrast(fg,surface,4.5)
  for(const fg of ['selection','focus'])contrast(fg,surface,3)
 }
 for(const action of ['action','action-hover'])contrast('on-action',action,4.5)
})
test('shared screen styles use the radius scale except circles and square edges',()=>{
 for(const file of readdirSync('src').filter(f=>f.endsWith('.css')&&f!=='print.css')){
  const source=readFileSync('src/'+file,'utf8')
  for(const [,value] of source.matchAll(/border-radius:([^;}]+)/g))
   for(const radius of value.split(/\s+/))assert.match(radius,/^(0|50%|var\(--r(-tight|-group|-dialog)?\))$/,file+' '+value)
 }
})
