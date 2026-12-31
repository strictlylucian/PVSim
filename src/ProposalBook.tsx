import type {RefObject} from 'react'
import {Link} from './ui'
import {download} from './download'
import {money} from './quote'
import {format,type Project} from './project'
import type {Offer} from './offers'
import {Assumptions,BillImpact,EnergyYear,Equipment,Headline,NextSteps,PriceLines,ProjectTitle,ProposalIdentity,RoofSketch,type PictureProps} from './ProposalContent'
import styles from './customer.css?inline'
import './customer.css'

function Difference({p,offers,selected}:{p:Project,offers:Offer[],selected:Offer}){
 const base=offers[0]
 if(selected===base)return null
 const change=selected.price.total-base.price.total
 const savings=selected.bill.benefit-base.bill.benefit
 const priced=selected.price.priced&&base.price.priced
 const price=priced?(change===0?'the same installed price':money(p,Math.abs(change),true)+(change>0?' more':' less')+' upfront')+' and ':''
 const annual=Math.abs(savings)<.005?'the same annual savings':money(p,Math.abs(savings),true)+(savings>0?' more':' less')+' saved per year'
 return <p>Compared with “{base.name}”, choosing “{selected.name}” means {price}{annual}.
  {priced&&change>0&&savings>=.005&&' The extra cost takes about '+(change/savings).toFixed(1)+' years to recover at these rates.'}
 </p>
}
export function CompareTable({p,offers,selected}:{p:Project,offers:Offer[],selected:Offer}){
 if(offers.length<2)return null
 return <div className="customerGroup"><h3>System comparison</h3>
  <div className="compareRows">
   {offers.map(o=><div className="compareRow" aria-current={o===selected?'true':undefined} key={o.name}>
    <strong>{o.name}</strong>
    <span>{o.s.count} panels · {(o.batteries*5.12).toFixed(2)} kWh storage</span>
    <span>{format(o.s.energy)} kWh/yr</span>
    <span>{money(p,o.bill.benefit)}/yr savings</span>
    <b>{o.price.priced?money(p,o.price.total,true):'Price pending'}</b>
   </div>)}
  </div>
  <Difference {...{p,offers,selected}}/>
 </div>
}

type Props=PictureProps&{offers:Offer[]}
function Paper({p,o,layout,offers}:Props){
 return <>
  <div className="paperPage">
   <ProposalIdentity p={p}/>
   <ProjectTitle p={p}/>
   <h3 className="optionTitle">{o.name}</h3>
   <Headline p={p} o={o}/>
   <div className="clientGrid"><div><RoofSketch {...{p,o,layout}}/><p>Roof plan · North up · {o.s.count} panels</p></div>
    <Equipment p={p} o={o}/></div>
   <div className="clientGrid"><BillImpact p={p} o={o}/><EnergyYear o={o}/></div>
   <CompareTable p={p} offers={offers} selected={o}/>
  </div>
  <div className="paperPage">
   <ProposalIdentity p={p}/>
   <div className="proposalTitle"><h2>{o.name}</h2><p>{p.site}</p></div>
   <PriceLines p={p} o={o}/>
   <NextSteps p={p} o={o}/>
   <Assumptions p={p} o={o}/>
  </div>
 </>
}
export function ProposalBook({host,p,o,layout,offers}:Props&{host:RefObject<HTMLDivElement|null>}){
 const choices=[o,...offers.filter(v=>v!==o)]
 return <div className="print"><div className="book client" ref={host}>
  {choices.length>1&&<nav aria-label="System options">
   {choices.map((v,i)=><Link href={'#system-'+i} key={i}>{v.name}</Link>)}
  </nav>}
  {choices.map((v,i)=><article className="paper" id={'system-'+i} key={i}>
   <Paper {...{p,o:v,layout,offers}}/>
  </article>)}
 </div></div>
}
export function saveProposal(element:HTMLDivElement){
 // Only customer-facing rendered markup leaves the app. No project, coordinates, notes or scripts.
 const page='<!doctype html><html lang="en"><head><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;">'+
  '<title>Solar proposal</title><style>body{margin:0;font:14px/1.5 system-ui;background:#edf1f6}*{box-sizing:border-box}'+styles+
  '</style></head><body>'+element.outerHTML+'</body></html>'
 download(page,'Solar-proposal.html','text/html;charset=utf-8')
}
