const folder=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'sv2-'+ 'worksheets-'));
console.log(folder);
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert'),{execFileSync:exec}=require('child_process');
(async()=>{const b=await chromium.launch({channel:'chrome'}),p=await b.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>console.error(e.message));await p.route(/https:/,r=>r.abort());
for(const entry of JSON.parse(fs.readFileSync('lessons/manifest.json')).lessons){
const l=JSON.parse(fs.readFileSync(entry.file))
await p.goto('http://127.0.0.1:8272/?lesson='+l.id);await p.waitForSelector('#ans-01');await p.waitForFunction(()=>[...document.querySelectorAll('.shell .print-img')].every(i=>i.naturalWidth));
await p.waitForFunction(()=>document.querySelectorAll('.shell .drawing').length===6);console.log('fallback',await p.locator('.drawing').count())
if(await p.locator('.teacher-mode').count())await p.click('#teacherToggle')
await p.fill('#ans-01','Synthetic field note')
for(const mode of ['student','teacher']){
 if(mode==='teacher')await p.click('#teacherToggle')
 const path=folder+'/'+l.id+'-'+mode+'.pdf'
 await p.pdf({path,format:'Letter',preferCSSPageSize:true})
 const txt=exec('pdftotext',['-layout',path,'-']).toString(), flat=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),t=flat(txt)
 const prompts=l.sections.flatMap(s=>[s.prompt,s.promptE,s.promptF].filter(Boolean))
 assert(l.sections.every(s=>t.includes(flat(s.title))));
 assert(prompts.every(s=>t.includes(flat(s.label)) && t.includes(flat(s.teacherKey))===(mode==='teacher')));
 assert(t.includes('syntheticfieldnote')&&!t.includes('asktheguide'));
 console.log(l.id,mode,txt.split('\f').slice(0,-1).map(i=>i.trim().length).join(','),'titles',l.sections.filter(s=>t.includes(flat(s.title))).length,'keys',prompts.filter(s=>t.includes(flat(s.teacherKey))).length,'labels',prompts.filter(s=>t.includes(flat(s.label))).length,'response',t.includes('syntheticfieldnote'),'chrome',t.includes('asktheguide'))
}
}await b.close()})().catch(e=>{console.error(e);process.exit(1)})
