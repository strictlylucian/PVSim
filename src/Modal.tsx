import {useEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'
import {IconButton} from './shared'
export function Modal({title,close,children,wide=false}:{title:string,close:()=>void,children:ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} className={wide?'wide':''} aria-label={title} onCancel={close}
  onClick={e=>{if(e.target===ref.current)close()}}>
   <div className="dialogBody"><div className="dialogHead"><h2>{title}</h2><IconButton name="Close" click={close}><X/></IconButton></div>
    {children}</div>
 </dialog>
}
