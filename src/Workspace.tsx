import type {EditorState} from './useWorkspace'
import {CircuitEditor} from './CircuitEditor'
import {Cabinet} from './Cabinet'
import type {ElectricalProps} from './ElectricalPanel'

export default function Workspace(props:ElectricalProps&EditorState&{undo?:()=>void,redo?:()=>void}){
 return props.tab==='Cabinet'?<Cabinet {...props}/>:<CircuitEditor {...props}/>
}
