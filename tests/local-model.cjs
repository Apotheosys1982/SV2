// Explicit opt-in only. Uses a disposable browser context and downloads 753 MB.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 if(process.env.SV2_MODEL_TEST!=='yes')throw Error('Set SV2_MODEL_TEST=yes to allow the model download');
 const b=await chromium.launchPersistentContext('',{channel:'chrome'});
 try{
 const p=await b.newPage();
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))console.log(m.text().slice(0,170))});
 p.on('pageerror',e=>console.log(e.message));
 p.on('requestfailed',r=>{if(/gguf|wasm/.test(r.url()))console.log(r.failure().errorText)});
 await p.route(/https:\/\/(images\.pexels|fonts\.)/,r=>r.abort());
 await p.addInitScript(()=>{
    const Native=Worker;
    window.Worker=class extends Native {
      constructor(...args){
        super(...args);
        this.addEventListener('message',({data})=>{
          if(data.type!=='progress')console.info('Worker',data.type,data.answer||'',data.message||'');
        });
      }
    };
 });
 p.on('console',m=>{if(m.text().startsWith('Worker'))console.log(m.text())});
 await p.goto(process.env.SV2_URL||'http://127.0.0.1:8272/');
 const show=async()=>{await p.click('.ask-launcher');await p.click('#localSettings')};
 await show();
 await p.waitForTimeout(300);if(await p.isVisible('#downloadAI'))await p.click('#downloadAI');
 const ready=async()=>{
  await p.waitForFunction(()=>/ready ·|stopped|Not enough/.test(document.querySelector('#aiState').textContent),null,{timeout:910000});
  const msg=await p.innerText('#aiState');console.log(msg);assert.match(msg,/Local AI ready/);
 };
 const timer=setInterval(async()=>console.log(await p.innerText('#aiState').catch(()=>'')),10000);
 try{await ready()}finally{clearInterval(timer)}
 await p.reload();await show();await ready();
 await p.click('#localSettings');
 await p.fill('#biosphereAskInput','Help me choose a lesson about animals');
 await p.keyboard.press('Enter');
 const reply=p.locator('.message[data-model="local"]');
 await p.waitForSelector('.message[data-model]',{timeout:70000});
 console.log(await p.textContent('#aiState'),await p.locator('.message[data-model]').first().getAttribute('data-model'));
 await reply.waitFor({timeout:2000});
 console.log(await reply.innerText());
 await p.click('#localSettings');
 p.on('dialog',d=>d.accept());
 await p.click('#removeAI');
 await p.waitForFunction(()=>document.querySelector('#aiState').textContent.includes('Model removed'));
 console.log('model removed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
