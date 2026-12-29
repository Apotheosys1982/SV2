import {coordinate,lessonSource} from './learning.mjs';
import {modelControls} from './model.mjs';

const $=id=>document.getElementById(id);
const generate=modelControls();
const settings=$('localSettings'), panel=$('modelPanel');
document.querySelector('.guide-tools').hidden=false;
settings.onclick=()=>{
  panel.hidden=!panel.hidden;
  settings.setAttribute('aria-expanded',String(!panel.hidden));
};

let sources,last;
async function library(){
  const read=async path=>{
    const response=await fetch(path);
    if(!response.ok)throw Error('Source missing');
    return response.json();
  };
  const manifest=await read('lessons/manifest.json');
  return Promise.all(manifest.lessons.map(async entry=>{
    const lesson=await read(entry.file);
    if(lesson.id!==entry.id)throw Error('Conflicting source');
    return lessonSource(entry,lesson);
  }));
}

const talk=$('talk'), listen=$('listen'), state=$('voiceState'), synth=window.speechSynthesis;
let recognition,auto=false,latest='',turn=0;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function silence(){
  if(recognition){const old=recognition; recognition=null; old.abort();}
  talk.textContent='Talk';
  synth?.cancel();
  state.textContent='';
}
function speak(text){
  if(!auto || !text)return;
  const voice=synth?.getVoices().find(v=>v.localService && /^en/i.test(v.lang));
  if(!voice){
    auto=false;
    update();
    state.textContent='No local English voice found. Check your device’s speech settings.';
    return;
  }
  synth.cancel();
  const line=new SpeechSynthesisUtterance(text);
  line.voice=voice;
  line.rate=0.94;
  line.onerror=e=>{
    if(!['interrupted','canceled'].includes(e.error))state.textContent='Speech unavailable. You can still read the reply.';
  };
  synth.speak(line);
}
function update(){
  listen.textContent=auto?'Sound off':'Read aloud';
  listen.setAttribute('aria-pressed',String(auto));
}
listen.onclick=()=>{
  auto=!auto;
  silence();update();
  speak(latest||'What would you like to explore?');
};
synth?.getVoices();
talk.onclick=async()=>{
  if(recognition){silence();return;}
  silence();
  const id=++turn;
  const fallback='On-device speech is unavailable. Type or use your keyboard’s dictation.';
  try{
    if(!Recognition || !('processLocally' in Recognition.prototype))throw Error();
    const mic=new Recognition();
    mic.processLocally=true;
    mic.lang='en-US';
    mic.maxAlternatives=1;
    const options={langs:[mic.lang],processLocally:true};
    if(Recognition.available){
      const available=await Recognition.available(options);
      if(id!==turn)return;
      if(available==='downloadable' && Recognition.install){
        if(!confirm('Download the English speech pack through your browser? Ask a grown-up first.'))return;
        state.textContent='Installing English speech…';
        if(!await Recognition.install(options))throw Error();
        if(id!==turn)return;
      }else if(available!=='available')throw Error();
    }
    recognition=mic;
    talk.textContent='Cancel';
    state.textContent='Listening on this device…';
    mic.onresult=event=>{
      if(recognition!==mic)return;
      const question=event.results[0][0].transcript.trim();
      silence();
      if(!question)return;
      auto=true;update();
      document.dispatchEvent(new CustomEvent('guide-question',{detail:question}));
    };
    mic.onerror=()=>{
      if(recognition===mic){silence();state.textContent=fallback;}
    };
    mic.onend=()=>{if(recognition===mic)silence();};
    mic.start();
  }catch{if(id===turn){silence();state.textContent=fallback;}}
};

window.lessonGuide={
  stop(){
    ++turn;silence();latest='';last=null;auto=false;update();
  },
  reply(text){latest=text;speak(text);},
  async answer(question,active){
    sources??=library().catch(error=>{sources=null;throw error;});
    const records=await sources;
    if(active && !records.some(r=>r.id===active))return null;
    const id=turn;
    const {reply,trace,local}=await coordinate({question,active,last,records},generate());
    if(!reply||id!==turn)return null;
    const {item}=reply;
    const facts=records.find(r=>r.id===item.id).facts;
    last={id:item.id,next:facts.findIndex(f=>f.text===item.text)+1};
    return {...reply,trace,local};
  }
};
