import test from 'node:test'
import assert from 'node:assert/strict'
import {coverage,overviewLevel,type TileBox} from '../src/imageryCoverage'

const signal=new AbortController().signal
const area=()=>({top:127,left:127,width:2,height:2})
const full=(location:TileBox)=>({location,data:Array(location.width*location.height).fill(1)})

test('native detail can exceed z19, but only if every tile exists',async()=>{
 const calls:number[]=[]
 const lookup=coverage(async(box,z)=>{
  calls.push(z)
  if(z===23)return {error:{code:422}}
  if(z===22)return {location:box,data:[1,1,1,0]}
  return full(box)
 })
 assert.equal(await lookup(23,area,signal),21)
 assert.equal(await lookup(22,area,signal),21)
 assert.equal(await lookup(20.25,area,signal),21)
 assert.deepEqual(calls,[23,22,21])
})

test('all four parts of a clipped Esri bundle must be covered',async()=>{
 const calls:number[][]=[]
 const lookup=coverage(async({top,left},z)=>{
  calls.push([top,left])
  if(z===18)return full(area())
  return {adjusted:true,location:{top,left,width:1,height:1},data:[Number(top!==128||left!==128)]}
 })
 assert.equal(await lookup(19,area,signal),18)
 assert.deepEqual(calls,[[127,127],[127,128],[128,127],[128,128],[127,127]])
})

test('invalid coordinates, missing data and unknown codes are never treated as coverage',async()=>{
 for(const payload of [null,{location:area(),data:[1,1]}, {...full(area()),valid:false},
  full({...area(),top:28}),{location:area(),data:[1,1,1,2]}, {error:{code:500}}]){
  await assert.rejects(coverage(async()=>payload)(19,area,signal),/Invalid tile/)
 }
})
test('cancelled requests cannot publish stale coverage, and overview skips probes',async()=>{
 const controller=new AbortController()
 const lookup=coverage(async box=>{controller.abort();return full(box)})
 assert.equal(await lookup(12,area,signal),overviewLevel)
 assert.equal(controller.signal.aborted,false)
 await assert.rejects(lookup(20,area,controller.signal),{name:'AbortError'})
})
