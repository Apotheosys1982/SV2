const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.SV2_URL||'http://127.0.0.1:8272/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:740},reducedMotion:'reduce'});
  p.setDefaultTimeout(8500);
  const errors=[],downloads=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/huggingface|gguf|wasm/.test(r.url()))downloads.push(r.url())});
  await p.route(/https:\/\/(images\.pexels|fonts\.)/,r=>r.abort());
  // Simulate only the browser's speech APIs. The app, lesson data and coordinator are real.
  await p.addInitScript(()=>{
   window.spoken=[];
   Object.defineProperty(window,'speechSynthesis',{value:{
    cancel(){},getVoices(){return [{lang:'en-US',localService:true}]},
    speak(s){window.spoken.push(s.text)}
   }});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   window.SpeechRecognition=class{
    get processLocally(){return this.local}
    set processLocally(value){this.local=value}
    start(){if(!this.local)throw Error();this.onresult({results:[[{transcript:'I like maps'}]]})}
    abort(){}
   };
  });
  if(width===320)await p.route('**/answer-pack.json',async route=>{
    await new Promise(done=>setTimeout(done,1500));
    await route.continue();
  });
  await p.goto(base);
  await p.waitForSelector('.collection a');
  await p.click('.ask-launcher');
  await p.click('#talk');
  await p.waitForSelector('[data-source="geography-01"]');
  assert.match(await p.evaluate(()=>window.spoken.at(-1)),/Maps & Globes/);
  const ask=async text=>{
   await p.fill('#biosphereAskInput',text);await p.keyboard.press('Enter');
   await p.locator('[data-pending]').waitFor({state:'detached'});
   return p.locator('.message.assistant').last().innerText();
  };
  assert.match(await ask('Tell me more'),/Maps & Globes/);
  assert.match(await ask('I like history'),/History Detectives|Early America|Independence/);
  assert.match(await ask('Why do plants need sunlight?'),/sunlight/i);
  assert.match(await ask('Do animals live on Mars?'),/couldn’t find/);
  assert.match(await ask('Read my saved answers'),/can’t read/);
  await p.click('#localSettings');
  assert.ok(await p.isVisible('#downloadAI'));
  assert.equal(await p.evaluate(()=>Array.from(document.querySelectorAll('.assistant-panel *')).some(e=>e.getBoundingClientRect().right>innerWidth+2)),false);
  assert.deepEqual(downloads,[]);assert.deepEqual(errors,[]);
  await p.click('#localSettings');
  await ask('I like maps');
  await p.locator('.message.assistant').last().locator('a').first().click();
  await p.waitForSelector('#ans-01');assert.match(p.url(),/geography-01/);
  console.log(width,'PASS');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
