import {ModelRegistry,modelSession} from '@barros/cooperative-runtime';
import {phoneModel as model} from './phone-model.mjs';

export function modelControls(){
  const $=id=>document.getElementById(id);
  const start=$('downloadAI'),stop=$('stopAI'),remove=$('removeAI'),status=$('aiState');
  let session,worker,pending,timer,epoch=0;
  const say=text=>{status.textContent=text;};
  const folder=async()=> (await navigator.storage.getDirectory()).getDirectoryHandle('cache',{create:true});
  async function bytes(){
    try{return (await (await (await folder()).getFileHandle(model.file)).getFile()).size;}
    catch{return 0;}
  }
  function finish(err,value){
    clearTimeout(timer);
    const job=pending;
    pending=null;
    if(err)job?.reject(err);else job?.resolve(value);
  }
  function quit(){
    worker?.terminate();worker=null;
    finish(Error('Stopped'));
  }
  function send(data,ms){
    return new Promise((resolve,reject)=>{
      pending={resolve,reject};
      timer=setTimeout(()=>finish(Error('Timed out')),ms);
      worker.postMessage(data);
    });
  }
  const registry=new ModelRegistry().register({id:model.id,bytes:model.size,revision:model.sha},()=>{
    let owned;
    return {async init({allow}){
      owned=worker=new Worker('/guide/generated/worker.js',{type:'module'});
      worker.onmessage=({data})=>{
        if(worker!==owned)return;
        if(data.type==='progress')say((data.warm?'Checking':'Downloading')+' · '+data.percent+'%');
        if(data.type==='init')say('Starting local AI…');
        if(data.type==='ready' && data.sha===model.sha && data.total===model.size)finish(null,true);
        if(data.type==='done')finish(null,data.answer);
        if(['length','empty'].includes(data.type))finish(null,'0');
        if(data.type==='error')finish(Error(data.message));
      };
      worker.onerror=()=>{if(worker===owned)finish(Error('Worker unavailable'));};
      await send({type:'load',allow,start:Date.now()},900000);
    },
    infer:q=>send({type:'ask',q},30000), cancel:()=>{if(owned===worker)quit();}, dispose:()=>{if(owned===worker)quit();}
    };
  });
  function idle(message){
    ++epoch;
    quit();session?.close();session=null;
    stop.hidden=true;start.hidden=false;start.disabled=false;
    say(message);
  }
  async function enable(allow){
    const run=++epoch;
    start.hidden=true;stop.hidden=false;stop.textContent='Cancel setup';
    say('Checking local storage…');
    try{
      const saved=await bytes();
      if(run!==epoch)return;
      if(!allow && saved!==model.size)throw Error('Missing cache');
      const storage=await navigator.storage.estimate();
      if(run!==epoch)return;
      if(storage.quota-storage.usage < model.size-saved) return idle('Not enough browser storage. The guide still works.');
      session=modelSession(registry,model.id);
      await session.initialize({consent:true,allow});
      if(run!==epoch)return;
      try{localStorage.setItem('biosphere.ai','enabled');}catch{}
      remove.hidden=false;stop.textContent='Turn off local AI';
      say('Local AI ready · answers use published lesson passages.');
    }catch(error){
      if(run===epoch){
        idle('Setup stopped. '+error.message+' The built-in guide is ready.');
        remove.hidden=false;
      }
    }
  }
  start.onclick=async()=>{
    const allow=start.dataset.cached!=='yes';
    await enable(allow);
    if(!session){start.dataset.cached='no';start.textContent='Download local AI · 753 MB';}
  };
  stop.onclick=()=>{
    try{localStorage.setItem('biosphere.ai','off');}catch{}
    idle('Local AI off. Your lessons and saved answers stay here.');
    refresh(false);
  };
  remove.onclick=async()=>{
    if(!confirm('Remove only the downloaded BioSphere model from this browser?'))return;
    stop.onclick();
    try{await (await folder()).removeEntry(model.file);say('Model removed. Your answers have not changed.');}
    catch{say('Could not remove the file. Close other BioSphere tabs and retry.');}
    refresh(false);
  };
  async function refresh(auto){
    const check=epoch;
    if(!window.isSecureContext || !navigator.storage?.getDirectory || !window.Worker || !window.WebAssembly){
      start.disabled=true;say('Local AI needs a browser with secure private file storage. The guide is available.');return;
    }
    const size=await bytes();
    if(check!==epoch)return;
    remove.hidden=!size;
    const cached=size===model.size;
    start.dataset.cached=cached?'yes':'no';
    start.textContent=cached?'Use saved model':size?'Resume download · 753 MB total':'Download local AI · 753 MB';
    let enabled=false;
    try{enabled=localStorage.getItem('biosphere.ai')==='enabled';}catch{}
    if(auto && cached && enabled)enable(false);
  }
  refresh(true);
  return ()=>session?.model ? async prompt=>{
    const current=session;
    say('Choosing a lesson passage on this device…');
    try{
      const result=await current.model.infer(prompt);
      if(current===session)say('Local AI ready · answers use published lesson passages.');
      return result;
    }catch{
      if(current===session)idle('Local AI stopped. The built-in guide is ready.');
      return null;
    }
  }:undefined;
}
