import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
const exec=promisify(execFile)
const base=new URL('../public/showroom-model/',import.meta.url)
const runtime=[
 ['ort.wasm.min.mjs','6ef726f355b791129f7ddf3f62e7877a16b9b777abe87004b8ab306e6b9cf265'],
 ['ort-wasm-simd-threaded.mjs','30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8'],
 ['ort-wasm-simd-threaded.wasm','71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4'],
]
const checksum=b=>createHash('sha256').update(b).digest('hex')
const at=name=>new URL(name,base)
await mkdir(base,{recursive:true})
async function ensure(name,expected,urls){
 const file=at(name),tmp=at(name+'.part')
 if(await readFile(file).then(b=>checksum(b)===expected,()=>false))return
 for(const url of urls){
   try{
    await exec('curl',['--fail','--silent','--show-error','--location','--max-time','35','--max-filesize','20000000',url,'-o',fileURLToPath(tmp)],{timeout:37000})
    const got=checksum(await readFile(tmp))
    if(got!==expected)throw new Error('intégrité refusée')
    await rename(tmp,file)
    console.log('Showroom asset verified:',name)
    return
   }catch{await rm(tmp,{force:true})}
 }
 throw new Error('Impossible de préparer le modèle vérifié : '+name)
}
await Promise.all([
 ...runtime.map(([n,s])=>ensure(n,s,['https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'+n,'https://unpkg.com/onnxruntime-web@1.22.0/dist/'+n])),
 ensure('u2netp.onnx','309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',[
  'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx',
  'https://huggingface.co/edgetools/u2netp/resolve/main/u2netp.onnx',
 ])
])
