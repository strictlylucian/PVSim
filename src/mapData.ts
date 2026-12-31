import {coverage,imageryService,overviewLevel,type ImageStatus} from './imageryCoverage'
import {booleanPointInPolygon,polygon} from '@turf/turf'
import L from 'leaflet'
import {location,type Point} from './project'
import {coordinateSearch,coordinatePair} from './roofDraft'
import {centerOf} from './geometry'
export type Place={display_name:string,lat:string,lon:string,addresstype?:string}
let last=0
export async function search(query:string,signal:AbortSignal):Promise<Place[]>{
 const coords=coordinateSearch(query)
 if(coords)return [{display_name:query,lat:String(coords[0]),lon:String(coords[1])}]
 if(Date.now()-last<1100)throw Error('Please wait a second before searching again.')
 last=Date.now()
 const base=import.meta.env.VITE_GEOCODER??'https://nominatim.openstreetmap.org/search'
 const r=await fetch(base+'?'+new URLSearchParams({q:query.trim(),format:'jsonv2',limit:'5'}),{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])})
 if(!r.ok)throw Error('Address search failed ('+r.status+'). Try coordinates.')
 const results:Place[]=await r.json()
 if(!results.length)throw Error('No matches. Try a postcode or latitude, longitude.')
 return results.map(result=>{
  coordinatePair(result.lat+','+result.lon)
  if(!result.display_name||result.display_name.length>500)throw Error('Invalid result from the address provider.')
  return result
 })
}
export async function detect(pt:Point,signal:AbortSignal,other?:Point){
 if(other&&L.latLng(pt).distanceTo(other)>160)throw Error('Draw a smaller search box, under 160 m across.')
 const center=other?centerOf([pt,other]):pt
 const box=L.latLngBounds(pt,other??pt)
 const filter=other?[box.getSouth(),box.getWest(),box.getNorth(),box.getEast()].join(','):'around:32,'+pt.join(',')
 const query='[out:json][timeout:12];way["building"]('+filter+');out geom;'
 const req=await fetch('https://overpass-api.de/api/interpreter?'+new URLSearchParams({data:query}),{signal:AbortSignal.any([signal,AbortSignal.timeout(18000)])})
 if(!req.ok)throw Error('OSM buildings unavailable ('+req.status+'). Try drawing by hand.')
 const {elements,remark}=await req.json()
 if(remark||!Array.isArray(elements))throw Error('Building search was interrupted. Try a smaller area.')
 const rings:Point[][]=elements.map((e:{geometry:{lat:number,lon:number}[]})=>e.geometry.map((v):Point=>[v.lat,v.lon]))
   .filter((r:Point[])=>r.length>3&&String(r[0])===String(r.at(-1))).map((r:Point[])=>r.slice(0,-1))
   .filter((r:Point[])=>!other||box.contains(centerOf(r))||booleanPointInPolygon(center,polygon([[...r,r[0]]])))
 if(!rings.length)throw Error('No mapped building here. Draw the roof or try a different box.')
 const score=(r:Point[])=>booleanPointInPolygon(center,polygon([[...r,r[0]]]))?0:L.latLng(centerOf(r)).distanceTo(center)
 return rings.sort((a,b)=>score(a)-score(b))[0]
}
export const bounds=L.latLng(location).toBounds(104)
function getSatellite(){
  const {VITE_SATELLITE:url,VITE_SATELLITE_MAX_ZOOM:level,VITE_SATELLITE_ATTRIBUTION:credit}=import.meta.env
  if(!url)return {url:imageryService+'/tile/{z}/{y}/{x}',zoom:23,
   credit:'Imagery © Esri, Vantor, Earthstar Geographics, GIS community'}
  const zoom=Number(level)
  if(!credit||!Number.isInteger(zoom)||zoom<1||zoom>23)throw Error('Configure satellite attribution and maximum native zoom (1–23).')
  return {url,zoom,credit}
}
export const satellite=getSatellite()
const bestLevel=coverage()
function tileRange(map:L.Map,area:L.LatLngBounds,z:number){
 const nw=map.project(area.getNorthWest(),z).divideBy(256).floor()
 const se=map.project(area.getSouthEast(),z).divideBy(256).ceil()
 return {left:nw.x,top:nw.y,width:se.x-nw.x,height:se.y-nw.y}
}
export function background(map:L.Map,isPhoto:boolean,onError:()=>void,report:(state:ImageStatus)=>void){
 const local:ImageStatus={source:'swiss',native:Math.log2(156543.034*Math.cos(location[0]*Math.PI/180)*2048/104)}
 const publish=(state:ImageStatus)=>{
  if(map.getZoom()>17&&bounds.contains(map.getCenter())){
   report(local)
  }else report(state)
 }
 const group=L.layerGroup().addTo(map)
 const source=isPhoto?satellite.url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
 const dynamic=isPhoto&&!import.meta.env.VITE_SATELLITE
 const tiles=L.tileLayer(source,{maxNativeZoom:dynamic?overviewLevel:isPhoto?satellite.zoom:19,maxZoom:23,zIndex:1,
  attribution:isPhoto?satellite.credit:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
 tiles.on('tileerror',onError)
 const photo=L.imageOverlay(import.meta.env.BASE_URL+'mies.jpg',bounds,{attribution:'© swisstopo',pane:'tilePane',zIndex:4,className:'aerial'})
 let detail:L.TileLayer|undefined,controller:AbortController|undefined,timer:number|undefined
 function cancel(){controller?.abort();window.clearTimeout(timer)}
 function removeDetail(){if(detail)group.removeLayer(detail);detail=undefined}
 async function updateDetail(area:L.LatLngBounds,zoom:number,signal:AbortSignal){
  try{
   const native=await bestLevel(zoom,z=>tileRange(map,area,z),AbortSignal.any([signal,AbortSignal.timeout(8500)]))
   if(signal.aborted)return
   if(native===overviewLevel)removeDetail()
   else if(detail?.options.maxNativeZoom!==native||!(detail.options.bounds instanceof L.LatLngBounds&&detail.options.bounds.contains(area))){
    removeDetail()
    // Constrain the detail layer to verified tiles, including during a pan.
    const box=tileRange(map,area,native)
    const extent=L.latLngBounds(map.unproject([box.left*256,box.top*256],native),
     map.unproject([(box.left+box.width)*256,(box.top+box.height)*256],native))
    detail=L.tileLayer(source,{maxZoom:23,minZoom:native-1,minNativeZoom:native,maxNativeZoom:native,zIndex:2,bounds:extent,noWrap:true})
    detail.on('tileerror',onError)
    group.addLayer(detail)
   }
   publish({source:'esri',native})
  }catch(e){
   if(!signal.aborted){
    removeDetail()
    publish({source:'esri',native:overviewLevel,error:String(e)})
   }
  }
 }
 function update(){
  cancel()
  const area=map.getBounds(),zoom=map.getZoom()
  const swiss=isPhoto&&bounds.intersects(area)&&zoom>17
  if(swiss)group.addLayer(photo)
  else group.removeLayer(photo)
  if(swiss&&bounds.contains(area)){
   group.removeLayer(tiles)
   removeDetail()
   report(local)
   return
  }
  group.addLayer(tiles)
  if(!isPhoto)return
  if(!dynamic)return publish({source:'custom',native:satellite.zoom})
  if(Math.ceil(zoom)<=overviewLevel){
   removeDetail()
   return publish({source:'esri',native:overviewLevel})
  }
  const {signal}=controller=new AbortController()
  publish({source:'esri',native:overviewLevel,checking:true})
  timer=window.setTimeout(()=>updateDetail(area,zoom,signal),260)
 }
 update()
 map.on('movestart',cancel).on('moveend',update)
 return ()=>{cancel();map.off('movestart',cancel).off('moveend',update);group.remove()}
}
