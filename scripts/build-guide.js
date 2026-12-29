const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname,'..');
const file = name => path.join(root,name);
const out = file('guide/generated');
const hash = name => createHash('sha256').update(fs.readFileSync(file(name))).digest('hex');
function build() {
  for(const [name,digest] of Object.entries({
    executive:'0b25cfefc7a6a17f645c114b8537eeaf11c0fbe39643b10200fdf6b27477285f',
    models:'cda1890aacbe4902014b4cb5e934042560d743b6919492248303618511b7c829'
  })) if(hash('node_modules/@barros/cooperative-runtime/src/'+name+'.js')!==digest) throw Error('Runtime mismatch');
  fs.mkdirSync(out,{recursive:true});
  for (const entry of ['entry','worker']) {
    require('esbuild').buildSync({absWorkingDir:root,entryPoints:['guide/'+entry+'.mjs'],bundle:true,
      platform:'browser',format:entry==='worker'?'esm':'iife',target:'es2022',minify:true,
      outfile:path.join(out,entry+'.js')});
  }
  for(const [target,source] of Object.entries({
    'native.wasm':'@wllama/wllama/esm/wasm/wllama.wasm',
    'compat.wasm':'@wllama/wllama-compat/wasm/wllama.wasm',
    'wllama-license.txt':'@wllama/wllama/LICENCE',
    'hashes-license.txt':'@noble/hashes/LICENSE'
  })) fs.copyFileSync(file('node_modules/'+source),path.join(out,target));
}
if(require.main===module) build();
module.exports = build;
