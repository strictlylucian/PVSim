import {test} from 'node:test'
import assert from 'node:assert/strict'
import {consumption,findDevices,kwh,replaceDevice,sameDevices,suggestCount} from '../src/energyModel'
import {catalog,annual} from '../src/devices'
import {demo} from '../src/project'
import {loadFaces} from '../src/planes'
import {simulate} from '../src/simulation'

const custom={id:'custom-lamp',name:'Work light',watts:25,hours:.5,qty:2}
test('daily and yearly appliance rows show the same quantities and energy basis as the forecast',()=>{
 const {rows,total,count}=consumption([custom,{...custom,id:'lamp',qty:4},{...custom,id:'unused',qty:0}])
 assert.equal(rows.length,2)
 assert.equal(rows[0].item.id,'lamp')
 assert.equal(rows[1].day,.025)
 assert.equal(rows[1].year,9.125)
 assert.equal(rows[1].share,1/3)
 assert.equal(count,6)
 assert.equal(total,annual(rows.map(row=>row.item)))
 assert.equal(kwh(.00001),'<0.01')
 assert.equal(kwh(0),'0')
 assert.equal(consumption([]).total,0)
})
test('device search handles hyphenated names, spaces and selected devices',()=>{
 assert.deepEqual(findDevices(catalog,' Wifi ',false).map(d=>d.id),['wifi'])
 assert.deepEqual(findDevices(catalog,' EV ',true),[])
 assert.deepEqual(findDevices(catalog,' EV ',false).map(d=>d.id),['car'])
 assert.deepEqual(findDevices(catalog,'tv',false).map(d=>d.id),['tv'])
 assert.equal(findDevices(catalog,'',true).length,catalog.filter(d=>d.qty).length)
})
test('custom edits preserve order, avoid duplicate ids and leave the original device list intact',()=>{
 const added=replaceDevice(catalog,custom)
 assert.ok(!sameDevices(catalog,added))
 const updated=replaceDevice(added,{...custom,name:'Pendant lamp',qty:5})
 assert.ok(!sameDevices(updated,added))
 assert.ok(sameDevices(updated,updated.map(d=>({...d}))))
 assert.equal(updated[0].name,'Pendant lamp')
 assert.equal(updated.length,added.length)
 assert.equal(added[0].name,custom.name)
 assert.ok(sameDevices(catalog,updated.slice(1)))
})
test('a cancelled sunlight refresh never sends a request or replaces the current data',async()=>{
 const controller=new AbortController()
 controller.abort()
 const stored=demo.weather
 await assert.rejects(loadFaces(demo,controller.signal),{name:'AbortError'})
 assert.equal(demo.weather,stored)
})
test('a manual panel suggestion respects roof capacity, tracker limits and impossible splits',()=>{
 const p={...demo,mode:'Manual' as const,count:40}
 const plan=simulate(p,29)
 assert.equal(suggestCount(p,29,plan),plan.maximum*2)
 assert.equal(suggestCount(p,5,simulate(p,5)),5)
 assert.equal(suggestCount(p,1,simulate(p,1)),null)
 const invalid={...p,split:1}
 assert.equal(suggestCount(invalid,29,simulate(invalid,29)),null)
 const valid={...p,count:6}
 assert.equal(suggestCount(valid,29,simulate(valid,29)),null)
})
