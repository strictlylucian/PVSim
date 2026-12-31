import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ChevronRight,Contact,Download,Pencil,Plus,Presentation,Printer,ReceiptText,Tags,Trash2,X} from 'lucide-react'
import {Button,Section} from './ui'
import {IconButton,type Plan} from './shared'
import {format} from './project'
import {Modal} from './Modal'
import {BillForm} from './Bill'
import {SunlightStatus} from './SolarResource'
import type {Sunlight} from './useSunlight'
import {money,priceBasis,localDate} from './quote'
import {emptyProposal} from './proposalSchema'
import {optionPatch,proposalOptions,type Offer} from './offers'
import {AlternativeEditor,DetailsEditor,PriceEditor} from './QuoteEditor'
import {ProposalMap} from './ProposalMap'
import {ProposalBook,CompareTable,saveProposal} from './ProposalBook'
import {Assumptions,BillImpact,Equipment,EnergyYear,Headline,NextSteps,PriceLines,ProjectTitle,ProposalIdentity} from './ProposalContent'
import './proposal.css'

type Props=Plan&{sunlight:Sunlight,navigate:(step:number)=>void,presenting:boolean,present:(show:boolean)=>void}
function SetupAction({icon:Icon,label,hint,edit}:{icon:typeof Contact,label:string,hint:string,edit:()=>void}){
 return <Button className="actionRow" onClick={edit} aria-haspopup="dialog">
  <Icon/><span>{label}<small>{hint}</small></span><ChevronRight/>
 </Button>
}
function ChoiceList({offers,active,choose}:{offers:Offer[],active:Offer,choose:(o:Offer)=>void}){
 if(offers.length<2)return null
 return <div className="optionChoices" role="group" aria-label="Compare systems">
  {offers.map((v,i)=><Button className="secondary" key={i} aria-pressed={active===v} onClick={()=>choose(v)}>{v.name}</Button>)}
 </div>
}
export function Proposal(props:Props){
 const {p,s,layout,sunlight,navigate,presenting,present,change}=props
 const [modal,edit]=useState(''),[selected,pick]=useState(0),[editing,index]=useState(0)
 const book=useRef<HTMLDivElement>(null),workspace=useRef<HTMLElement>(null)
 const q=p.proposal??emptyProposal
 const all=useMemo(()=>proposalOptions(p,layout,s),[p,layout,s])
 const base=all[0],valid=all.filter(v=>!v.problem),o=valid.includes(all[selected])?all[selected]:base
 const ready=!o.problem
 const close=()=>edit('')
 const editor={...props,close}
 const priceIssue=!!s.energy&&!!q.rates&&!o.price.priced
 const step=!s.demand?1:!s.capacity?0:!s.yieldKwh||s.requested>s.capacity||!s.checks[3][1]?2:3
 function choose(v:Offer){pick(all.indexOf(v))}
 function alternative(i:number){index(i);edit('option')}
 function show(value:boolean){
  present(value)
  window.scrollTo(0,0)
  requestAnimationFrame(()=>{
   workspace.current?.focus()
   workspace.current?.querySelector('.stage')?.scrollTo(0,0)
  })
 }
 useEffect(()=>{
  if(!presenting)return
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')show(false)}
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[presenting])
 function apply(){
  if(!o.option||!ready)return
  const patch=optionPatch(o.option),cost=q.rates?o.price.total:o.option.cost
  const options=q.options.filter(v=>v!==o.option)
  change({...patch,cost,proposal:{...q,options,basis:priceBasis({...p,...patch,cost},o.s.count)}})
  pick(0);close()
 }
 const resolve=()=>priceIssue?edit('price'):navigate(step)
 const remedy=priceIssue?'Edit pricing':'Open '+['Roof','Home','Panels','Electrical'][step]
 const actions=<div className="proposalActions">
  <Button className="secondary" disabled={!ready} onClick={()=>window.print()}><Printer/>Print / PDF</Button>
  <Button className="secondary" disabled={!ready} onClick={()=>saveProposal(book.current!)}><Download/>Customer copy</Button>
 </div>
 return <main ref={workspace} id="workspace" className={presenting?'presentation':'sales'} tabIndex={-1}>
  {!presenting&&<aside>
   <div className="scroll">
    <Section>
     <h1>Customer proposal</h1>
     <div className="proposalSetup">
      <SetupAction icon={Contact} label="Customer and installer" hint={q.customer||'Names, contact, scope and next steps'} edit={()=>edit('details')}/>
      <SetupAction icon={ReceiptText} label="Electricity bill" hint={s.demand?format(s.demand)+' kWh/yr · '+(p.annualKwh?'Billed usage':'Appliances'):'Enter annual usage and rates'} edit={()=>edit('bill')}/>
      <SetupAction icon={Tags} label="Installation pricing" hint={(!s.count&&q.rates?'Rates saved':base.price.priced?money(p,base.price.total,true):'To confirm')+' · '+(q.rates?'Itemised':base.price.confirmed?'Fixed':'Estimate')} edit={()=>edit('price')}/>
     </div>
     {q.until&&q.until<localDate()&&<small className="warn">This proposal has expired. Review the price and validity date.</small>}
    </Section>
    <Section>
     <h3>Compare options</h3>
     <div>{all.map((v,i)=><div key={i} className={'roofRow'+(v===o?' active':'')}>
      <Button onClick={()=>v.problem?i?alternative(i-1):resolve():choose(v)} aria-pressed={v===o}>
       <strong>{v.name}<small>{v.problem||v.s.count+' panels · '+(v.batteries*5.12).toFixed(2)+' kWh'}</small></strong>
      </Button>
      {i>0&&<>
       <IconButton name={'Edit '+v.name} click={()=>alternative(i-1)}><Pencil/></IconButton>
       <IconButton name={'Remove '+v.name} click={()=>{
        change({proposal:{...q,options:q.options.filter((_,j)=>j!==i-1)}});pick(0)
       }}><Trash2/></IconButton>
      </>}
     </div>)}</div>
     {q.options.length<2&&<Button className="secondary full" disabled={!!base.problem} onClick={()=>alternative(q.options.length)}><Plus/>Add option</Button>}
     {o.option&&<Button className="text" onClick={()=>edit('apply')}>Use this design in the project<ArrowRight/></Button>}
     {!ready&&<Button className="text" onClick={resolve}>{remedy}<ArrowRight/></Button>}
     {all.length>1&&valid.length<all.length&&<small className="warn">Options with unresolved checks are excluded from the customer copy.</small>}
    </Section>
    <Section>
     <h3>Share with your customer</h3>{actions}
     <small>Print the selected system with a comparison. The offline HTML copy includes every available option, the site and customer details.</small>
    </Section>
   </div>
   <SunlightStatus sunlight={sunlight}/>
   <footer>
    <IconButton name="Previous step" click={()=>navigate(4)}><ArrowLeft/></IconButton>
    <Button className="primary" disabled={!ready} onClick={()=>show(true)}><Presentation/>Present to customer</Button>
   </footer>
  </aside>}
  <div className="stage">
   <article className="client screen">
    <div className="pitchTools">
     {presenting?<><Button className="secondary" onClick={()=>show(false)}><X/>Exit presentation</Button>{actions}</>:
      <Button className="primary mobilePresent" disabled={!ready} onClick={()=>show(true)}><Presentation/>Present to customer</Button>}
    </div>
    {(presenting||q.business||q.contact||q.reference||q.until)&&<ProposalIdentity p={p}/>}
    <div className="pitchTitle">
     <ProjectTitle p={p}/>
     <ChoiceList offers={valid} active={o} choose={choose}/>
    </div>
    {ready?<>
     <Headline p={p} o={o}/>
     <div className="clientGrid property"><ProposalMap {...{p,o,layout}}/><Equipment p={p} o={o}/></div>
     <div className="clientGrid"><BillImpact p={p} o={o}/><EnergyYear o={o}/></div>
     <CompareTable p={p} offers={valid} selected={o}/>
     <div className="clientGrid"><PriceLines p={p} o={o}/><NextSteps p={p} o={o}/></div>
     <Assumptions p={p} o={o}/>
    </>:<div className="customerGroup">
     <h3>Complete the design</h3><p>{o.problem}</p>
     <Button className="text" onClick={resolve}>{remedy}<ArrowRight/></Button>
    </div>}
   </article>
   {ready&&<ProposalBook {...{p,o,layout}} offers={valid} host={book}/>}
  </div>
  {modal==='details'&&<DetailsEditor {...editor}/>}
  {modal==='bill'&&<BillForm p={p} save={change} close={close}/>}
  {modal==='price'&&<PriceEditor {...editor}/>}
  {modal==='option'&&<AlternativeEditor {...editor} i={editing} pick={pick}/>}
  {modal==='apply'&&<Modal title="Use this design?" close={close}>
   <div className="settings"><p>{o.name} will replace the proposed system with {o.s.count} panels and {(o.batteries*5.12).toFixed(2)} kWh storage. This resets manual swaps, string allocation and completed reviews. You can undo the change.</p>
    <Button className="primary full" onClick={apply}>Apply design</Button>
   </div>
  </Modal>}
 </main>
}
