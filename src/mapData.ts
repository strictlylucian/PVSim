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
  if(!url)return {url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',zoom:19,
   credit:'Imagery © Esri, Vantor, Earthstar Geographics, GIS community'}
  const zoom=Number(level)
  if(!credit||!Number.isInteger(zoom)||zoom<1||zoom>23)throw Error('Configure satellite attribution and maximum native zoom (1–23).')
  return {url,zoom,credit}
}
export const satellite=getSatellite()
export function background(map:L.Map,isPhoto:boolean,onError:()=>void){
 const group=L.layerGroup().addTo(map)
 const source=isPhoto?satellite.url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
 const tiles=L.tileLayer(source,{maxNativeZoom:isPhoto?satellite.zoom:19,maxZoom:23,attribution:isPhoto?satellite.credit:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
 tiles.on('tileerror',onError)
 function update(){
  if(!isPhoto||!bounds.contains(map.getBounds()))group.addLayer(tiles)
  else group.removeLayer(tiles)
 }
 update()
 if(isPhoto){
  const photo=L.imageOverlay(import.meta.env.BASE_URL+'mies.jpg',bounds,{attribution:'© swisstopo',pane:'tilePane',zIndex:4,className:'aerial'})
  const track=()=>{if(bounds.intersects(map.getBounds())&&map.getZoom()>17)group.addLayer(photo);else group.removeLayer(photo)}
  track();map.on('moveend',track)
  group.once('remove',()=>map.off('moveend',track))
 }
 map.on('moveend',update)
 return ()=>{map.off('moveend',update);group.remove()}
}
