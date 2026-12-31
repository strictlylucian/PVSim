import type {Project} from './project'
import type {Layout} from './geometry'
import {simulate,type Simulation} from './simulation'
import {updateDesign} from './history'
import {energyCosts,pricing} from './quote'
import type {Alternative} from './proposalSchema'

export function optionPatch(option:Alternative):Partial<Project>{
 return {mode:'Manual',count:option.count,batteries:option.batteries,split:null,swaps:[]}
}
export function blockers(s:Simulation,p:Project){
 if(!s.demand)return 'Add appliances or enter annual electricity use in Home.'
 if(!s.capacity)return 'There is no usable panel space. Check the roof and setbacks.'
 if(!s.yieldKwh)return 'Complete the sunlight request to estimate annual savings.'
 if(p.mode==='Manual'&&s.requested>s.capacity)return 'Only '+s.capacity+' panels fit on this roof.'
 if(s.openRoutes.length)return 'Complete open circuit links in Electrical.'
 if(!s.arrayValid){
  if(s.count<s.minimum)return 'At least '+s.minimum+' panels are needed to start this inverter.'
  if(s.count>s.maximum*2)return 'Use up to '+s.maximum*2+' panels to stay within the tracker limits.'
  const failed=s.checks.slice(0,4).find(([,ok])=>!ok)
  return failed?'Unmet requirement · '+failed[0]:'Check the tracker directions in Electrical.'
 }
 if(!s.energy)return 'No annual production is available.'
 return ''
}
export function offer(p:Project,layout:Layout,current:Simulation,option?:Alternative){
 const design=option?updateDesign(p,optionPatch(option)):p
 const s=option?simulate(design,layout):current
 const price=pricing(p,s.count,option)
 const bill=energyCosts(p,s.demand,s.used,s.sold)
 const problem=blockers(s,design)||
  (p.proposal?.rates&&!price.priced?'Adjust the installation pricing or discount.':'')
 const payback=!problem&&price.priced&&bill.benefit>0?price.total/bill.benefit:null
 return {name:option?.name??'Proposed system',s,option,price,bill,payback,problem,batteries:design.batteries}
}
export type Offer=ReturnType<typeof offer>
export function proposalOptions(p:Project,layout:Layout,s:Simulation){
 const results=[offer(p,layout,s)]
 for(const option of p.proposal?.options??[]){
  const result=offer(p,layout,s,option)
  if(!result.problem&&results.some(v=>!v.problem&&v.s.count===option.count&&v.batteries===option.batteries))
   result.problem='Matches an existing option. Change the panel count or storage.'
  results.push(result)
 }
 return results
}
export function suggestOption(p:Project,layout:Layout,s:Simulation){
 const existing=p.proposal?.options??[]
 const available=(count:number,batteries:number)=>!existing.some(o=>o.count===count&&o.batteries===batteries)
 const other=p.batteries===1?2:1
 if(available(s.count,other))return {name:other===1?'Smaller battery':'More storage',count:s.count,batteries:other,cost:0} satisfies Alternative
 const upper=Math.min(s.capacity,s.maximum*2)
 const counts=Array.from({length:upper},(_,i)=>i+1).filter(n=>n>=s.minimum&&n!==s.count)
 counts.sort((a,b)=>Math.abs(s.count+2-a)-Math.abs(s.count+2-b))
 for(const count of counts){
  const trial={name:count+' panels',count,batteries:p.batteries,cost:0}
  if(available(count,p.batteries)&&!offer(p,layout,s,trial).problem)return trial
 }
 return null
}
