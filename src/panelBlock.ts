export type Cell={row:number,col:number}

// Find a compact window containing the requested number of usable slots.
// Each horizontal strip uses a sliding window of column totals, so holes and
// separate roof fragments never count as occupied space.
export function panelBlock(cells:Cell[],count:number){
 if(count===0)return []
 if(count===cells.length)return cells.map((_,i)=>i)
 const height=1+Math.max(...cells.map(c=>c.row))
 const width=1+Math.max(...cells.map(c=>c.col))
 const rows=Array.from({length:height},()=>[] as number[])
 for(const {row,col} of cells)rows[row].push(col)
 let best=Infinity,centre=Infinity,window=[0,0,0,0]
 for(let top=0;top<height;top++){
  if(!rows[top].length)continue
  const totals=new Uint32Array(width)
  for(let bottom=top;bottom<height;bottom++){
   const h=bottom-top+1
   if(h+1>best)break
   if(!rows[bottom].length)continue
   for(const col of rows[bottom])totals[col]++
   let left=0,n=0
   for(let right=0;right<width;right++){
    n+=totals[right]
    if(n<count)continue
    while(n-totals[left]>=count)n-=totals[left++]
    const w=right-left+1
    const score=w+h+2*(w*h-count)
    const distance=(top+bottom-height+1)**2+(left+right-width+1)**2
    if(score<best||score===best&&distance<centre){
     best=score;centre=distance;window=[left,top,right,bottom]
    }
   }
  }
 }
 const [left,top,right,bottom]=window
 return cells.flatMap(({row,col},i)=>row>=top&&row<=bottom&&col>=left&&col<=right?[i]:[]).slice(0,count)
}

export function groupPanels(parts:{cells:Cell[]}[],positions:number[],indices:number[]){
 const counts=parts.map(()=>0)
 for(const index of indices)counts[positions[index]]++
 let offset=0
 const selected=parts.map(({cells},i)=>{
  const ids=panelBlock(cells,counts[i]).map(k=>offset+k)
  offset+=cells.length
  return ids
 })
 const cursors=parts.map(()=>0)
 return indices.map(index=>{
  const face=positions[index]
  return selected[face][cursors[face]++]
 })
}
