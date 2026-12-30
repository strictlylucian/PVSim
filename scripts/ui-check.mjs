import ts from 'typescript'
import {readdirSync,readFileSync} from 'node:fs'
import {basename} from 'node:path'
const primitives=new Set(['button','select','input','label','textarea','form','section','a','meter'])
for(const folder of ['src','scripts','tests']){
 for(const file of readdirSync(folder,{recursive:true}).filter(x=>/\.(tsx?|mjs|css|js|jsx)$/.test(x))){
  const path=folder+'/'+file,source=readFileSync(path,'utf8')
  if(source.trimEnd().split('\n').length>300)throw Error(path+' exceeds 300 lines')
  if(!file.endsWith('tsx')&&!file.endsWith('jsx'))continue
  const root=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
  function visit(node){
   if(ts.isJsxAttribute(node)&&node.name.getText()==='style')throw Error(path+' uses inline styles')
   if(ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node)){
    const tag=node.tagName.getText()
    if(primitives.has(tag)&&basename(file)!=='ui.tsx')throw Error(path+' must use shared primitive for '+tag)
    if(tag==='dialog'&&basename(file)!=='Modal.tsx')throw Error(path+' must use Modal')
   }
   ts.forEachChild(node,visit)
  }
  visit(root)
 }
}
console.log('Shared controls, styling and 300-line boundaries checked.')
