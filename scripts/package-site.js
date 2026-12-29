// Static packaging is deliberately allowlisted. Never publish the Git checkout.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const baseline = require('../docs/qualification/production.json');
const pin = require('../docs/surface-v0.1.0.json');
const manifest = require('../lessons/manifest.json');
for(const [subject,count] of [['science',6],['geography',3],['history',3]]){
  if(!manifest.subjects.some(s=>s.id===subject)) throw Error('Missing subject '+subject);
  for(let i=1;i<=count;i++){
    const id=(subject==='science'?'lesson':subject)+'-'+String(i).padStart(2,'0');
    if(!manifest.lessons.some(e=>e.id===id && e.subjectId===subject && e.file==='lessons/'+id+'.json'))
      throw Error('Missing original lesson '+id);
  }
}
const lessonFiles = manifest.lessons.flatMap(entry => {
  if (!/^lessons\/[a-z0-9-]+\.json$/.test(entry.file)) throw Error("Invalid lesson path");
  const lesson = JSON.parse(fs.readFileSync(path.join(root,entry.file)));
  if(lesson.id!==entry.id || lesson.sections.length!==5) throw Error('Unexpected section or ID change '+entry.id);
  const art = [lesson.hero,...lesson.sections].map(slot => slot.printImage);
  if (art.some(name => !/^assets\/images\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(name))) throw Error("Invalid art path");
  return [entry.file, 'seo-snapshots/' + entry.id + '.html', ...art];
});
const files = [...new Set([
  ...['entry.js','worker.js','native.wasm','compat.wasm','wllama-license.txt','hashes-license.txt'].map(f=>'guide/generated/'+f),
  'vendor/CognitionForge-LICENSE.txt','vendor/Apache-2.0.txt','vendor/llama-license.txt',
  ...lessonFiles, ...manifest.subjects.map(subject => 'seo-snapshots/subject-' + subject.id + '.html'),
  ...Object.keys(baseline).filter(name => !/^(scripts\/|makefile$|netlify.toml$|package.json$)/.test(name)),
  '_redirects', 'assets/tokens.css', 'library.js', 'field.css', 'site.webmanifest',
  'assets/share.jpg', ...[32,180,192,512].map(size => 'assets/icon-' + size + '.png')
])].sort();
const hash = (bytes, kind = 'sha256') => crypto.createHash(kind).update(bytes).digest('hex');
// The frozen Netlify inventory lowercased Backups. Git paths are case sensitive on CI.
const source = name => path.join(root, name.replace(/^lessons\/backups\//, "lessons/Backups/"));
function verify(frozen = false) {
  require('./build-guide.js')();
  const digests = {};
  for (const name of files) {
    if (name.includes('..') || path.isAbsolute(name) || /(^|\/)\./.test(name)) throw Error('Unsafe public path');
    const bytes = fs.readFileSync(source(name));
    digests[name] = hash(bytes);
    if (name === 'assets/tokens.css' && digests[name] !== pin.files['tokens.css']) throw Error('Surface token mismatch');
    if (frozen && baseline[name] && !['index.html','script.js','styles.css'].includes(name) && hash(bytes,'sha1') !== baseline[name]) {
      throw Error('Review changed production asset before repinning: ' + name);
    }
  }
  return digests;
}
if (require.main === module) {
  const digests = verify(process.argv.includes("--frozen"));
  const output = path.join(root, 'dist');
  if (!process.argv.includes('--check')) {
    const prior = fs.existsSync(output) ? fs.readdirSync(output,{recursive:true}) : [];
    if (prior.some(file => !files.includes(file) && !files.some(name => name.startsWith(file + '/')))) {
      throw Error('Unexpected output files. Use a clean checkout.');
    }
    for (const name of files) {
      const target = path.join(output,name);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.copyFileSync(source(name),target);
      if (hash(fs.readFileSync(target)) !== digests[name]) throw Error(name);
    }
  }
  console.log(JSON.stringify(digests,null,2));
}
module.exports = {verify};
