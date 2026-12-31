import test from 'node:test'
import assert from 'node:assert/strict'
import {coordinatePair,coordinateSearch,draftStep,emptyDraft,toolLimit,withOutline} from '../src/roofDraft'
import type {Point} from '../src/project'

const a:Point=[52,1],b:Point=[52.00005,1],c:Point=[52.00005,1.00005],d:Point=[52,1.00005]

test('typed coordinate searches stay local and invalid locations never reach a geocoder',()=>{
 assert.deepEqual(coordinateSearch(' +51.501 , -.142 '),[51.501,-.142])
 assert.deepEqual(coordinatePair(' 0, 0 '),[0,0])
 assert.equal(coordinateSearch('High Street, London'),undefined)
 for(const invalid of [' ','85,1','1,190','1,','1.123.123,0','1,2,3']){
  assert.throws(()=>coordinateSearch(invalid))
 }
})
test('point history is independent of saved outlines and branches when the draft changes',()=>{
 const initial=draftStep(draftStep(emptyDraft,a),b)
 const undo=draftStep(initial,'undo')
 assert.deepEqual(undo,{points:[a],future:[b]})
 assert.deepEqual(draftStep(undo,'redo'),initial)
 const next=draftStep(undo,c)
 assert.deepEqual(next,{points:[a,c],future:[]})
 assert.deepEqual(draftStep(next,'clear'),emptyDraft)
 assert.deepEqual(initial.points,[a,b])
})
test('invalid drafts retain the current geometry and limits apply to every drawing method',()=>{
 const empty={roofs:[],holes:[]}
 assert.throws(()=>withOutline(empty,[a,b],false))
 assert.throws(()=>withOutline(empty,[a,c,b,d],false))
 assert.throws(()=>withOutline(empty,[a,b,c,d],true))
 assert.deepEqual(withOutline(empty,[a,b,c,d],false),{roofs:[[a,b,c,d]]})
 assert.deepEqual(empty,{roofs:[],holes:[]})
 assert.ok(toolLimit('hole',empty))
 const full={roofs:Array(8).fill([a,b,c]),holes:Array(40).fill([a,b,c])}
 for(const t of ['draw','box','hole'] as const)assert.ok(toolLimit(t,full))
 for(const t of ['pan','measure','select'] as const)assert.equal(toolLimit(t,full),undefined)
})
