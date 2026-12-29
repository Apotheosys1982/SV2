import {CacheManager,Wllama} from '@wllama/wllama'
import {sha256} from '@noble/hashes/sha2.js'
import {bytesToHex} from '@noble/hashes/utils.js'
import {phoneModel as model} from './phone-model.mjs'

const emit=(type,data={})=>postMessage({type,...data})
let engine,busy=false,phase='storage'
// Never materialize the whole GGUF in JS. Use one bounded read buffer on
// cache hits. Resume a partial download only after hashing its prefix.
async function acquire(allow){
 const root=await navigator.storage.getDirectory()
 const folder=await root.getDirectoryHandle("cache",{create:true})
 const file=await folder.getFileHandle(model.file,{create:true})
 const io=await file.createSyncAccessHandle()
 const warm=io.getSize()===model.size
 let digest=sha256.create()
 let at=0,percent=-1
 function consume(bytes){
   digest.update(bytes)
   at+=bytes.length
   const next=Math.floor(100*at/model.size)
   if(next!==percent)emit('progress',{warm,percent:percent=next})
 }
 try{
   if(io.getSize()>model.size)io.truncate(0)
   const saved=io.getSize()
   if(saved){
     phase='cache verification'
     const block=new Uint8Array(1024*1024)
     while(at<saved){
       const n=io.read(block,{at})
       if(!n)throw Error('Short read')
       consume(block.subarray(0,n))
     }
   }
   for(let attempt=0;at<model.size;attempt++){
     phase='download'
     if(allow!==true)throw Error('Download permission required')
     try{
       const headers=at?{Range:'bytes='+at+'-'}:{}
       const r=await fetch(model.url,{headers,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
       if(!r.ok)throw Error('Download failed')
       if(at&&r.status===200){
         io.truncate(0)
         at=0
         digest=sha256.create()
       }
       const reader=r.body.getReader()
       while(true){
         const {value,done}=await reader.read()
         if(done)break
         if(at+value.length>model.size||io.write(value,{at})!==value.length)throw Error('Incomplete write')
         consume(value)
       }
       if(at!==model.size)throw Error('Interrupted download')
       io.flush()
     }catch(error){
       if(at>=model.size||attempt>=2||error.name==='QuotaExceededError')throw error
       io.flush()
       await new Promise(done=>setTimeout(done,1000*(attempt+1)))
     }
   }
   phase='integrity check'
   if(at!==model.size||bytesToHex(digest.digest())!==model.sha){
     io.truncate(0)
     throw Error('Model integrity mismatch')
   }
 }finally{io.close()}
 // CacheManager registers the OPFS path for direct reads into Wasm.
 const blob=await new CacheManager().open(model.file)
 if(blob?.size!==model.size)throw Error('Model unavailable')
 return {blob,warm}
}
async function load({allow,start}){
 const {blob,warm}=await acquire(allow)
 const readMs=Date.now()-start
 emit('init')
 phase='CPU initialization'
 engine=new Wllama({default:'/guide/generated/native.wasm'},{suppressNativeLog:true})
 engine.setCompat({wasm:'/guide/generated/compat.wasm'})
 await engine.loadModel([blob],{n_ctx:768,n_batch:64,n_ubatch:32,n_threads:1,n_gpu_layers:0,rpc_workers:0,warmup:false})
 emit('ready',{id:model.id,sha:model.sha,total:model.size,cached:true,warm,readMs,setupMs:Date.now()-start})
}
async function generate(q){
 phase='response'
 // BioSphere accepts only an evidence index. No free-form generation reaches a child.
 const messages=[{role:'system',content:'You rank numbered options. Choose the closest match from the list. Output a single digit from 1 to the number of choices.'},{role:'user',content:q}]
 if((await engine.tokenize(q)).length>590)return emit('length')
 const exchanges=0
 const start=performance.now()
 const result=await engine.createChatCompletion({messages,max_tokens:6,temperature:0,seed:12,stream:true})
 let first,answer='',tokens=0
 for await(const item of result){
   const s=item.choices?.[0]?.delta?.content
   if(s){first??=performance.now();answer+=s;tokens++}
   if(item.usage?.completion_tokens)tokens=item.usage.completion_tokens
 }
 if(!answer.trim())return emit('empty')
 const elapsed=performance.now()-start
 emit('done',{exchanges,answer:answer.trim(),firstMs:(first??start)-start,tokens,elapsed,tps:tokens*1000/elapsed})
}
onmessage=async({data})=>{
 if(busy)return
 busy=true
 try{
   if(data.type==='load')await load(data)
   else if(engine)await generate(data.q)
 }catch(e){

   const tip=e.name==='QuotaExceededError'?'Free some device storage and retry.':phase==='storage'?'Close other BioSphere Kids tabs and try a regular Safari tab.':phase==='download'?'Retry to resume the download.':'Try restarting BioSphere Kids.'
   emit('error',{message:'Qwen stopped during '+phase+' ('+e.name+'). '+tip})
 }finally{busy=false}
}
