const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const files=require('../docs/qualification/distribution.json');
const base=process.env.SV2_URL;
assert.match(base||'',/^https:\/\/[a-f0-9]+--ariya-science\.netlify\.app\/$/);
const routes=Object.entries(files).filter(([p])=>p!=='_redirects');
for(const [path,digest] of Object.entries(files)){
 const match=/^seo-snapshots\/(.+)\.html$/.exec(path);
 if(match)routes.push([match[1].startsWith('subject-')?'subject/'+match[1].slice(8):'lesson/'+match[1],digest]);
}
routes.push(['',files['index.html']]);
const bad=[];
async function check(){
 while(routes.length){
  const [path,expected]=routes.shift();
  try{
   const r=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(45000)});
   const bytes=Buffer.from(await r.arrayBuffer());
   assert.equal(r.status,200);
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected);
  }catch(e){bad.push([path,e.message.slice(0,70)])}
 }
}
Promise.all(Array.from({length:5},check)).then(()=>{console.log('mismatches',bad);assert.equal(bad.length,0)});
