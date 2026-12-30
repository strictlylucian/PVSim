import type {ComponentProps} from 'react'
export function Button(props:ComponentProps<'button'>){return <button {...props}/>}
export function Input(props:ComponentProps<'input'>){return <input {...props}/>}
export function TextArea(props:ComponentProps<'textarea'>){return <textarea {...props}/>}
export function Label(props:ComponentProps<'label'>){return <label {...props}/>}
export function Form(props:ComponentProps<'form'>){return <form {...props}/>}
export function Select(props:ComponentProps<'select'>){return <select {...props}/>}
export function Section(props:ComponentProps<'section'>){return <section {...props}/>}
export function Link(props:ComponentProps<'a'>){return <a rel="noopener noreferrer" {...props}/>}
export function Meter(props:ComponentProps<'meter'>){return <meter {...props}/>}
export function Bar({fraction}:{fraction:number}){
 return <svg aria-hidden="true" viewBox="0 0 20 100" preserveAspectRatio="none" height="105">
  <rect y={100-fraction*100} width={20} height={fraction*100} rx={2}/>
 </svg>
}
