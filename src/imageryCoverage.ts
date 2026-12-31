export const imageryService='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'
export const overviewLevel=15
export type ImageStatus={source:'swiss'|'esri'|'custom',native:number,checking?:boolean,error?:string}
export type TileBox={left:number,top:number,width:number,height:number}
type Probe=(box:TileBox,level:number,signal:AbortSignal)=>Promise<unknown>

async function request({left,top,width,height}:TileBox,level:number,signal:AbortSignal){
 const url=[imageryService,'tilemap',level,top,left,width,height].join('/')+'?f=json'
 const response=await fetch(url,{signal})
 if(response.status===422)return {error:{code:422}}
 if(!response.ok)throw Error('Coverage service returned '+response.status+'.')
 return response.json()
}

function validate(value:unknown,box:TileBox){
 const info=value as {location?:TileBox,data?:number[],valid?:boolean,adjusted?:boolean,error?:{code:number}}
 if(info?.error?.code===422)return null
 const loc=info?.location,data=info?.data
 if(!loc||info.error||info.valid===false||loc.left!==box.left||loc.top!==box.top||
  !Number.isInteger(loc.width)||!Number.isInteger(loc.height)||loc.width<=0||loc.height<=0||
  loc.width>box.width||loc.height>box.height||
  ((loc.width!==box.width||loc.height!==box.height)&&info.adjusted!==true)||
  !Array.isArray(data)||data.length!==loc.width*loc.height||data.some(n=>n!==0&&n!==1))
  throw Error('Invalid tile coverage response.')
 return data.includes(0)?null:loc
}

// Cache only availability metadata. A move within the same tile range needs no new queries.
export function coverage(probe:Probe=request){
 const known=new Map<string,{available:boolean,expires:number}>()
 async function complete(level:number,box:TileBox,signal:AbortSignal,depth=0):Promise<boolean>{
  signal.throwIfAborted()
  const {left,top,width,height}=box
  const key=[level,left,top,width,height].join('/')
  const hit=known.get(key)
  if(hit&&hit.expires>Date.now())return hit.available
  if(width<1||height<1||width>64||height>64||depth>2)throw Error('Image coverage area too large.')
  const loc=validate(await probe(box,level,signal),box)
  signal.throwIfAborted()
  // Esri clips replies at a bundle edge. Check the right strip and all remaining rows.
  const available=!!loc&&
   (width===loc.width||await complete(level,{left:left+loc.width,top,width:width-loc.width,height:loc.height},signal,depth+1))&&
   (height===loc.height||await complete(level,{left,top:top+loc.height,width,height:height-loc.height},signal,depth+1))
  if(known.size>=128)known.delete(known.keys().next().value!)
  known.set(key,{available,expires:Date.now()+300000})
  return available
 }
 return async function bestLevel(zoom:number,area:(z:number)=>TileBox,signal:AbortSignal){
  for(let z=Math.min(23,Math.ceil(zoom));z>overviewLevel;z--){
   if(await complete(z,area(z),signal))return z
  }
  return overviewLevel
 }
}
