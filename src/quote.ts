import {profiles,pv,type Project} from './project'
import type {Alternative} from './proposalSchema'

export function money(p:Project,value:number,exact=false){
 const fraction=exact?2:0
 return (value<0?'−':'')+profiles[p.region].currency+Math.abs(value).toLocaleString('en-GB',{minimumFractionDigits:fraction,maximumFractionDigits:fraction})
}
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const displayDate=(iso:string)=>new Date(iso+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
export function priceBasis(p:Project,count:number){
 return [p.region,p.module,pv(p).watts,count,p.batteries,p.cost].join('|')
}
export function pricing(p:Project,count:number,alternative?:Alternative){
 const rates=p.proposal?.rates
 const batteries=alternative?.batteries??p.batteries
 const lines=rates?[
  {label:count+' × '+pv(p).watts+' W panels',value:count*rates.panel},
  {label:batteries+' × 5.12 kWh batteries',value:batteries*rates.battery},
  {label:'Inverter and other equipment',value:rates.hardware},
  {label:'Installation',value:rates.installation},
  {label:rates.extraLabel.trim()||'Other work',value:rates.extra},
  {label:'Discount',value:-rates.discount}
 ].filter(l=>l.value!==0):[{label:'Installed system',value:alternative?.cost??p.cost}]
 const pennies=lines.reduce((sum,l)=>sum+Math.round(l.value*100),0)
 const total=pennies/100
 const confirmed=!!rates||!!alternative||p.proposal?.basis===priceBasis(p,count)
 return {lines,total,confirmed,priced:total>0&&total<=500000}
}
export function energyCosts(p:Project,demand:number,used:number,sold:number){
 const fixed=(p.standing??0)*365
 const before=demand*p.price+fixed
 const avoided=used*p.price,exportIncome=sold*p.feed
 const after=(demand-used)*p.price+fixed
 return {before,after,net:after-exportIncome,avoided,exportIncome,benefit:avoided+exportIncome,fixed}
}
