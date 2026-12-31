import {test} from 'node:test'
import assert from 'node:assert/strict'
import {library,parseProject} from '../src/projectLibrary'
import {demo,blank} from '../src/project'
import {begin,record,redo,undo,updateDesign} from '../src/history'

class BrowserStore implements Storage{
 data=new Map<string,string>()
 get length(){return this.data.size}
 key(index:number){return [...this.data.keys()][index]??null}
 getItem(key:string){return this.data.get(key)??null}
 setItem(key:string,value:string){this.data.set(key,value)}
 removeItem(key:string){this.data.delete(key)}
 clear(){this.data.clear()}
}

test('the original autosave and separately named libraries remain accessible and isolated',()=>{
 const storage=new BrowserStore()
 const {circuit,sections,heights,...legacy}=demo
 storage.setItem('app',JSON.stringify(legacy))
 const store=library(storage,'app')
 const original=store.read(store.active())
 assert.deepEqual(original.project.circuit,circuit)
 assert.deepEqual(original.project.heights,heights)
 assert.deepEqual(original.project.sections,sections)
 const separate=library(storage,'app.private').create(blank)
 const copy=store.create({...demo,name:'Variant'})
 assert.equal(store.active(),copy.key)
 assert.deepEqual(store.scan().records.map(x=>x.key),['app',copy.key])
 assert.throws(()=>store.choose(separate.key),/Invalid/)
 assert.throws(()=>store.remove(copy),/different project/)
 assert.equal(store.choose(original.key).project.name,demo.name)
 store.remove(copy)
 assert.equal(store.scan().records.length,1)
 assert.equal(storage.getItem('app'),JSON.stringify(legacy))
})

test('a stale tab cannot save over or remove a more recent revision',()=>{
 const storage=new BrowserStore()
 const store=library(storage,'app')
 const first=store.create(blank)
 const next=store.write(first,{...blank,notes:'Revised'})
 assert.throws(()=>store.write(first,blank),/changed/)
 store.create(blank)
 assert.throws(()=>store.remove(first),/changed/)
 assert.deepEqual(store.read(next.key).project,next.project)
})

test('a failed active pointer update rolls back the new record',()=>{
 const storage=new BrowserStore()
 const store=library(storage,'app')
 const initial=store.create(blank)
 const save=storage.setItem.bind(storage)
 storage.setItem=(k,v)=>{if(k.endsWith('/active'))throw Error('Storage full');save(k,v)}
 assert.throws(()=>store.create(demo),/Storage full/)
 assert.equal(store.active(),initial.key)
 assert.equal(store.scan().records.length,1)
})

test('imports reject malformed data before creating a saved project',()=>{
 assert.throws(()=>parseProject({version:7}),/Check/)
 assert.throws(()=>parseProject({...demo,name:'   '}),/name/)
 assert.throws(()=>parseProject({...demo,slots:13}),/slots/)
})

test('review records follow design changes and survive administrative or drawing edits',()=>{
 const p={...demo,reviewed:['Checked']}
 const moved={...p.circuit,positions:{INV:{x:200,y:200}}}
 assert.deepEqual(updateDesign(p,{cost:12,notes:'Survey',name:'A'}).reviewed,p.reviewed)
 assert.deepEqual(updateDesign(p,{circuit:moved}).reviewed,p.reviewed)
 assert.deepEqual(updateDesign(p,{circuit:{...moved,links:[]}}).reviewed,[])
 assert.deepEqual(updateDesign(p,{positions:{Q2:4}}).reviewed,[])
 assert.deepEqual(updateDesign(p,{region:'UK'}).reviewed,[])
 assert.equal(updateDesign(p,{name:p.name}),p)
})

test('history coalesces typing, caps older snapshots and clears redo on a new branch',()=>{
 let h=begin(blank)
 h=record(h,{...blank,notes:'S'})
 h=record(h,{...blank,notes:'Survey'},true)
 assert.equal(undo(h).present,blank)
 assert.equal(redo(undo(h)).present.notes,'Survey')
 assert.equal(record(undo(h),demo).future.length,0)
 for(let i=0;i<80;i++)h=record(h,{...blank,cost:i})
 assert.equal(h.past.length,35)
 assert.equal(h.past[0].cost,44)
})

test('damaged files can be backed up without blocking other projects or deleting a repair',()=>{
 const storage=new BrowserStore()
 const store=library(storage,'app')
 storage.setItem('app','{malformed')
 const copy=store.create(blank)
 const {records,rejected}=store.scan()
 assert.equal(records[0].key,copy.key)
 assert.equal(rejected[0].raw,'{malformed')
 assert.throws(()=>store.choose('app'))
 assert.equal(store.active(),copy.key)
 storage.setItem('app',JSON.stringify(demo))
 assert.throws(()=>store.remove(rejected[0]),/changed/)
 assert.equal(store.scan().records.length,2)
})
