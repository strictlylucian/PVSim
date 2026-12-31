import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demo,blank,loadTotal,type Project} from '../src/project'
import {layout} from '../src/geometry'
import {simulate} from '../src/simulation'
import {parseProject} from '../src/projectLibrary'
import {updateDesign} from '../src/history'
import {emptyProposal,installerTemplate} from '../src/proposalSchema'
import {money,energyCosts,priceBasis,pricing} from '../src/quote'
import {offer,proposalOptions,optionPatch,suggestOption} from '../src/offers'

const roof=layout(demo)
const rates={panel:280,battery:2300,hardware:1800,installation:1800,extra:500,extraLabel:'Scaffolding',discount:200}
const p:Project={...demo,annualKwh:5200,standing:.45,proposal:{...emptyProposal,rates}}
const s=simulate(p,roof)
const alternative={name:'Compact',batteries:1 as const,count:9,cost:9000}
function close(actual:number,expected:number){assert.ok(Math.abs(actual-expected)<.00001,actual+' vs '+expected)}

test('annual billed consumption sizes the array while retaining appliance settings',()=>{
 assert.equal(s.demand,5200)
 assert.equal(s.count,9)
 const original=updateDesign(p,{annualKwh:undefined})
 assert.equal(loadTotal(original),loadTotal(demo))
 assert.equal(original.devices,p.devices)
 assert.equal(loadTotal(blank),0)
 assert.equal(blank.cost,0)
})
test('monthly hourly-model totals match annual demand, generation, use and exports',()=>{
 close(s.months.reduce((a,m)=>a+m.load,0),s.demand)
 close(s.months.reduce((a,m)=>a+m.used,0),s.used)
 close(s.months.reduce((a,m)=>a+m.sold,0),s.sold)
 close(s.monthly.reduce((a,m)=>a+m,0),s.energy)
 close(s.months[1].load,5200*29/366)
})
test('fixed charges remain payable, income offsets the bill only once',()=>{
 const bill=energyCosts(p,5200,3200,1250)
 close(bill.before,1620.25)
 close(bill.after,724.25)
 close(bill.exportIncome,100)
 close(bill.before-bill.net,bill.benefit)
 close(energyCosts({...p,standing:0},5200,3200,1250).benefit,bill.benefit)
 close(energyCosts({...p,feed:0},5200,3200,1250).benefit,896)
 assert.equal(money(blank,-25.75,true),'−£25.75')
})
test('itemised pricing scales by module count and battery quantity, including discounts',()=>{
 assert.equal(pricing(p,s.count).total,11020)
 assert.equal(pricing(p,9,alternative).total,8720)
 assert.equal(pricing(p,11).total,11580)
 const decimal={...p,proposal:{...emptyProposal,rates:{...rates,panel:280.03,installation:1800.01}}}
 assert.equal(pricing(decimal,9).total,11020.28)
 const negative={...p,proposal:{...emptyProposal,rates:{...rates,discount:50000}}}
 assert.match(offer(negative,roof,s).problem,/pricing/)
})
test('fixed price is confirmed only against the matching configuration',()=>{
 const fixed={...p,proposal:{...emptyProposal,basis:priceBasis(p,s.count)}}
 assert.equal(pricing(fixed,s.count).confirmed,true)
 assert.equal(pricing(fixed,s.count+1).confirmed,false)
 assert.equal(pricing({...fixed,region:'UK'},s.count).confirmed,false)
 assert.equal(pricing({...fixed,batteries:1},s.count).confirmed,false)
 assert.equal(offer(fixed,roof,s,{...alternative,cost:0}).payback,null)
 assert.equal(offer({...fixed,price:0,feed:0},roof,s,alternative).payback,null)
})
test('preview matches applying an option and recomputes hourly battery dispatch',()=>{
 const proposed=suggestOption(p,roof,s)!
 assert.equal(proposed.batteries,1)
 const preview=offer(p,roof,s,proposed)
 const applied=simulate(updateDesign(p,optionPatch(proposed)),roof)
 assert.equal(preview.problem,'')
 assert.deepEqual(preview.s.indices,applied.indices)
 close(preview.bill.benefit,applied.savings)
 assert.ok(preview.bill.benefit<s.savings)
 assert.equal(p.batteries,2)
 close(preview.s.energy,s.energy)
})
test('invalid designs cannot produce a proposal or payback',()=>{
 for(const project of [blank,{...p,weather:null},{...p,circuit:{...p.circuit,links:[]}}]){
  const shape=layout(project)
  const o=offer(project,shape,simulate(project,shape))
  assert.ok(o.problem)
  assert.equal(o.payback,null)
 }
 for(const count of [1,s.capacity+1]){
  const o=offer(p,roof,s,{...alternative,count})
  assert.ok(o.problem)
  assert.equal(o.payback,null)
 }
})
test('an annual target above roof capacity still shows the achievable automatic design',()=>{
 const high={...p,annualKwh:50000}
 const result=simulate(high,roof)
 assert.ok(result.requested>result.capacity)
 assert.equal(offer(high,roof,result).problem,'')
})
test('repeated configurations are withheld after changing the primary design',()=>{
 const project={...p,proposal:{...emptyProposal,options:[alternative]},batteries:1 as const}
 const options=proposalOptions(project,roof,simulate(project,roof))
 assert.equal(options[0].problem,'')
 assert.match(options[1].problem,/Matches/)
})
test('project import validates prices, dates and option limits, old files remain supported',()=>{
 const proposal={...emptyProposal,rates,options:[alternative],until:'2027-01-31'}
 assert.deepEqual(parseProject({...p,proposal}).proposal,proposal)
 assert.equal(parseProject(demo).proposal,undefined)
 for(const patch of [{until:'2027-02-30'},{rates:{...rates,battery:-1}},{options:Array(3).fill(alternative)}]){
  assert.throws(()=>parseProject({...p,proposal:{...proposal,...patch}}))
 }
})
test('seller templates exclude the previous customer, site work, discount and other quote details',()=>{
 const source={...emptyProposal,business:'Test',contact:'Example',rates,reference:'Q1',customer:'Private',options:[alternative],scope:'Private',next:'Private'}
 const clean=installerTemplate(source,true)
 assert.deepEqual(clean,{...emptyProposal,business:'Test',contact:'Example',rates:{...rates,extra:0,extraLabel:'',discount:0}})
 assert.equal(installerTemplate(source,false).rates,undefined)
 assert.equal(source.rates.discount,200)
})
test('commercial edits preserve electrical review but a change to annual demand resets it',()=>{
 const checked={...demo,reviewed:['checked']}
 assert.deepEqual(updateDesign(checked,{proposal:emptyProposal,price:.30,standing:.5}).reviewed,checked.reviewed)
 assert.deepEqual(updateDesign(checked,{annualKwh:5300}).reviewed,[])
})
