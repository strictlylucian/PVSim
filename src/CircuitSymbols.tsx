import {BatteryFull,Cpu,House,UtilityPole,PlugZap,Network,Cable,Gauge} from 'lucide-react'
import type {Part} from './circuit'

function Inverter({trackers,auxiliary}:{trackers:number,auxiliary:boolean}){
 return <>
  <path className="invTop" d="M-104 -163Q-104 -170 -97 -170H97Q104 -170 104 -163V-141H-104Z"/>
  <text className="invBrand" y="-150">INV   /   VICTRON</text>
  <g className="ports">
   {Array.from({length:trackers},(_,i)=><text key={i} x="-90" y={-111+i*164} className="solar" textAnchor="start">MPPT {i+1}</text>)}
   <text x="90" y="-111" textAnchor="end" className="ac">AC IN</text>
   <text x="90" y="27" textAnchor="end" className="ac">OUT 1</text>
   {auxiliary&&<text x="90" y="133" textAnchor="end" className="ac">OUT 2</text>}
   <text x="-53" y="155" className="storage">BAT</text>
   <text x="53" y="155" className="control">GX</text>
  </g>
  <g className="symbol" transform="translate(0 -57)">
   <rect x="-30" y="-25" width="60" height="50" rx="3"/>
   <path d="M-29 24L29 -24M-21 -15h20m-20 6h4m4 0h4m4 0h4M0 13q5 -13 10 0t10 0"/>
  </g>
  <text className="invName" y="-5">Multi RS Solar</text>
  <text className="sub" y="90">48 V   /   230 V</text>
  <path d="M-86 105H86" className="divider"/>
 </>
}

function ArraySymbol(){
 return <g transform="translate(0 -23)" className="moduleArt">
  <rect x="-43" y="-19" height="38" width="86" rx="2"/>
  <path d="M-43 0H43M-43 -9H43M-43 9H43M-32 -19v38m11 -38v38m10 -38v38M0 -19v38m11 -38v38m10 -38v38m11 -38v38"/>
 </g>
}

function Switching({breaker}:{breaker:boolean}){
 return <g className="symbol">
  <path d="M-26 -5H-15M15 -5H26M-13 -5L12 -18"/>
  <circle cx="-14" cy="-5" r="2.4"/><circle cx="14" cy="-5" r="2.4"/>
  {breaker&&<path d="M4 -19l6 11M5 -9l4 -9"/>}
 </g>
}

export function PartSymbol({part:v,trackers,auxiliary}:{part:Part,trackers:number,auxiliary:boolean}){
 if(v.kind==='inverter')return <Inverter trackers={trackers} auxiliary={auxiliary}/>
 if(v.kind==='switch'||v.kind==='breaker')return <>
  <Switching breaker={v.kind==='breaker'}/>
  <text className="tagName" y="21">{v.id}</text>
 </>
 if(v.kind==='surge')return <>
  <path className="symbol" d="M-32 -11l-10 13h8l-4 9 12-14h-9Z"/>
  <text x="11" y="5">{v.id} · SPD</text>
 </>
 const Icon={grid:UtilityPole,house:House,aux:PlugZap,bank:BatteryFull,bms:Cpu,bus:Cable,meter:Gauge,controller:Network}
 const Shape=v.kind==='array'||v.kind==='fuse'?null:Icon[v.kind]
 const tall=v.kind==='array'
 return <>
  {tall?<ArraySymbol/>:Shape?<Shape x={-15} y={-v.h/2+9} size={30} className="deviceGlyph"/>:
   <path className="symbol" d="M-26 -18H26M-17 -25H17V-11H-17Z"/>}
  <text y={tall?19:v.h/2-25}>{v.name}</text>
  <text className="sub" y={tall?39:v.h/2-8}>{v.detail}</text>
 </>
}
