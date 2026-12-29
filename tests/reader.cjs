const folder=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'sv2-'+ 'reader-'));
console.log(folder);
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const base=process.env.SV2_URL||'http://127.0.0.1:8272/',out=folder+'/',manifest=JSON.parse(fs.readFileSync('lessons/manifest.json'));
(async()=>{const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});p.setDefaultTimeout(12000);p.on('pageerror',e=>console.log('ERROR',e.message));
const snap=async(name)=>p.screenshot({path:out+name+'.jpg',quality:88});
const goto=async(id='')=>{await p.goto(base+(id?'?lesson='+id:''),{waitUntil:'domcontentloaded'});await p.waitForSelector(id?'#ans-01':'.collection a');await p.evaluate(()=>document.fonts.ready)}
const widths=async name=>{for(const width of [1440,1280,1081,1024,768,720,650,390,360,320]){
 await p.setViewportSize({width,height:width===1280?800:900});
 const bad=await p.evaluate(()=>[...document.querySelectorAll('.mast *,main *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1 && el.clientWidth>0 && !el.closest('[hidden]')).map(el=>el.className).slice(0,5))
 assert.deepEqual(bad,[],name+' width '+width)
 if([1440,390,320,768,1280].includes(width))await snap(name+width)
}await p.setViewportSize({width:1440,height:900})}
await goto();assert.equal(await p.locator('.collection a').count(),12);
await p.evaluate(()=>Promise.all([...document.querySelectorAll('.collection img,figure img')].map(i=>{i.loading='eager';return i.decode().catch(()=>{})})))
await widths('home')
await p.click('.subjects button:last-child');assert.equal(await p.locator('.collection a:visible').count(),3)
await p.fill('input[type=search]','zzxyzxx');assert.equal(await p.locator('.collection a:visible').count(),0)
await p.fill('input[type=search]','detectives');await p.locator('.collection a:visible').click();await p.waitForSelector('#ans-01');await p.goBack();await p.waitForSelector('#library');await p.goForward();await p.waitForSelector('#ans-01');console.log('search, history pass')
await p.evaluate(()=>localStorage.setItem('biosphere_kids_v3::answers::lesson-01',JSON.stringify({'ans-01':'Existing fixture','ans-06':'Earlier'})))
for(const e of manifest.lessons){
 const l=JSON.parse(fs.readFileSync(e.file));await goto(l.id)
 if(l.id==='lesson-01'){assert.equal(await p.inputValue('#ans-01'),'Existing fixture');assert.equal(await p.inputValue('#ans-06'),'Earlier')}
 else assert.equal(await p.inputValue('#ans-01'),'')
 const fields=await p.locator('.shell textarea.answer:visible').all();assert.equal(fields.length,l.id==='lesson-06'?5:6);
 for(const [i,f] of fields.entries()){assert(await f.getAttribute('aria-label'));await f.fill(l.id+' / '+i)}
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#ans-01')
 for(const [i,f] of fields.entries())assert.equal(await f.inputValue(),l.id+' / '+i)
 for(const s of l.sections){
 const section=p.locator('#'+s.id)
 assert.equal(await section.locator('h2').innerText(),s.title)
 if(s.callout)assert.equal(await section.locator('.callout p').innerText(),s.callout)
 for(const [i,card] of s.cards.entries())assert.deepEqual(await section.locator('.mini .card').nth(i).locator('li').allTextContents(),card.items)
 }
 const media=await p.evaluate(()=>[...document.querySelectorAll('.shell [data-media],.shell [data-hero-media]')].map(n=>[n.style.backgroundImage,n.querySelector('img').getAttribute('src')]))
 for(const [i,m] of [l.hero,...l.sections].entries()){assert(media[i][0].includes(m.screenImage.split('?')[0]),media[i][0]);assert.equal(media[i][1],m.printImage)}
 if(['lesson-01','geography-01','history-03'].includes(l.id)){
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(500);await widths(l.id)
 await p.focus('[data-hero-media]');await p.keyboard.press('Enter');await p.waitForSelector('.focus-mode.is-open');await snap('focus-'+l.id);await p.keyboard.press('Escape');await p.waitForSelector('.focus-mode.is-open',{state:'hidden'});assert(await p.locator('[data-hero-media]:focus').count())
 await p.click('.ask-launcher');await p.fill('#biosphereAskInput','What is this lesson about?');await p.keyboard.press('Enter');await p.waitForTimeout(900);console.log('guide',await p.locator('.message.assistant').last().innerText().then(t=>t.slice(0,86)));await snap('guide-'+l.id);await p.keyboard.press('Escape')
 await p.click('#teacherToggle');await p.locator('#s1 .teacher').scrollIntoViewIfNeeded();await snap('teacher-'+l.id);await p.click('#teacherToggle')
 }
 console.log(l.id,'ok',fields.length)
}
await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('denied')}}));await goto('history-01');await p.fill('#ans-01','unsaved');console.log('denied',await p.innerText('#saveState'))
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
