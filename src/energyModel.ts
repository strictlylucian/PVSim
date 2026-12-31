import {annual,daily,quantity,type Device} from './devices'
import {format} from './project'
import type {Project} from './project'
import type {Layout} from './geometry'
import {simulate,type Simulation} from './simulation'
import {updateDesign} from './history'

export function kwh(value:number){
 if(value===0)return '0'
 if(value<.01)return '<0.01'
 return value.toLocaleString('en-GB',{maximumFractionDigits:value>=100?0:2})
}

// Limit the search to two tracker strings. Re-run the normal layout checks
// with the actual edit so a custom split or mixed orientation can rule it out.
export function suggestCount(p:Project,layout:Layout|number,s:Simulation){
 const space=typeof layout==='number'?layout:layout.panels.length
 if(p.mode!=='Manual'||(s.arrayValid&&s.requested<=space)||s.maximum<s.minimum)return null
 const max=Math.min(space,s.maximum*2)
 const counts=Array.from({length:Math.max(0,max-s.minimum+1)},(_,i)=>s.minimum+i)
 counts.sort((a,b)=>Math.abs(a-p.count)-Math.abs(b-p.count))
 for(const count of counts){
  if(count===p.count)continue
  const preview=simulate(updateDesign(p,{count}),layout)
  if(preview.arrayValid&&preview.count===count&&preview.strings.every(t=>t.size<=preview.maximum))return count
 }
 return null
}
export function consumption(items:Device[]){
 const active=items.filter(d=>d.qty>0)
 const total=annual(active),count=quantity(active)
 const rows=active.sort((a,b)=>daily(b)-daily(a)||a.name.localeCompare(b.name)).map(d=>({
  item:d,day:daily(d),year:daily(d)*365,share:daily(d)*365/total
 }))
 return {rows,total,count,summary:format(count)+(count===1?' device':' devices')}
}
export function findDevices(items:Device[],query:string,selected:boolean){
 const normalise=(text:string)=>text.toLowerCase().replace(/[\s-]/g,'')
 const filter=normalise(query)
 return items.filter(d=>{
  if(selected&&!d.qty)return false
  if(!filter)return true
  if(d.id===filter)return true
  if(filter.length<=2)return d.name.split(/\s+/).some(word=>normalise(word).startsWith(filter))
  return normalise(d.name).includes(filter)
 })
}
export function replaceDevice(items:Device[],change:Device){
 const exists=items.some(d=>d.id===change.id)
 return exists?items.map(d=>d.id===change.id?change:d):[change,...items]
}
export function sameDevices(before:Device[],after:Device[]){
 return before.length===after.length&&before.every((a,i)=>{
  const b=after[i]
  return a.id===b.id&&a.name===b.name&&a.hours===b.hours&&a.watts===b.watts&&a.qty===b.qty
 })
}
