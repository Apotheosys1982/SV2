import {executive} from '@barros/cooperative-runtime';

const plain = text => String(text).toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim();
const skip = new Set('i me you could would can do does did why when where what how are and for about please tell help my want like love interested more another choose learn learning lesson lessons give some the was that this have with know from show next explain should which study find read something topic let lets into today'.split(' '));
const terms = text => [...new Set(plain(text).split(' ').filter(w=>w.length>2 && !skip.has(w)).map(w=>w.length>4?w.replace(/s$/,''):w))];
const relevance = (words,text) => words.filter(w=>terms(text).includes(w)).length;

// This projection deliberately excludes exercises, keys and saved responses.
export function lessonSource(entry, lesson) {
  const title = lesson.meta.title;
  const facts = lesson.sections.flatMap(section => [
    {label:section.title, text:section.lede, section:section.id},
    ...section.cards[0].items.map(text=>({label:section.title,text,section:section.id}))
  ]);
  const vocabulary = lesson.heroCopy.keyVocabulary.map(({term,def})=>({
    label:'Key Vocabulary',term,text:term + ' means ' + def
  }));
  return {id:entry.id,subject:entry.subjectId,title,goal:lesson.heroCopy.learningTargets[0],facts,vocabulary};
}
function search({task}){
  const {question,records,active,last} = task;
  const q = plain(question);
  const words = terms(q);
  const follow = /^(tell me more|more|another fact|what else|why|give me an example|show me more)$/.test(q);
  const suggest = /\b(suggest|recommend|pick|choose|start with|which lesson|what lesson|what should|help me decide|i like|i love|interested in|want to learn|another lesson|something else|i enjoy)\b/.test(q) ||
    /^(science|geography|history|animals|maps|the past|nature|places|plants)$/.test(q);
  const requested = records.find(r=>q.includes(r.subject))?.subject;
  const options = records.map(r=>{
    const score = relevance(words,r.title)*6 + relevance(words,r.goal)*3 +
      relevance(words,r.vocabulary.map(v=>v.term).join(' '))*4 +
      relevance(words,r.facts.map(f=>f.text).join(' '));
    return {r,score};
  }).filter(({r})=>!requested || requested===r.subject).sort((a,b)=>b.score-a.score);
  if(suggest) {
    let choices = options.filter(({score})=>score>0);
    if(!choices.length) choices = requested?options:options.filter(({r},i,list)=>list.findIndex(x=>x.r.subject===r.subject)===i);
    if(/another lesson|something else/.test(q))choices=options.filter(x=>x.r.id!==last?.id && x.r.id!==active);
    return {type:'choose',items:choices.slice(0,3).map(({r})=>({id:r.id,title:r.title,text:r.goal,subject:r.subject}))};
  }
  if (follow && last) {
    const r=records.find(r=>r.id===last.id);
    if(r) return {type:'read',items:[...r.facts.slice(last.next),...r.facts.slice(0,last.next)].slice(0,3).map(f=>({...f,id:r.id,title:r.title}))};
  }
  const candidates = [];
  const definition=q.replace(/^(what is |whats |what are |define |explain )?(a |an |the )?/,'').replace(/^what does (.+) mean$/,'$1');
  for(const {r} of options){
    for(const f of [...r.vocabulary,...r.facts]){
      const exact = f.term && plain(f.term)===definition;
      const hits = relevance(words,f.text);
      if(!exact && (!hits || hits<words.length))continue;
      candidates.push({...f,id:r.id,title:r.title,score:exact?100+(r.id===active?1:0):hits*4+relevance(words,f.label)+(r.id===active?2:0)});
    }
  }
  const items=candidates.sort((a,b)=>b.score-a.score).slice(0,3);
  return {type:'read',items:items[0]?.score>=100?[items[0]]:items};
}

const execute = executive({
  search:{description:'Find relevant published lessons and observations',run:search},
  choose:{description:'Rank relevant evidence',model:true,async run({task,deps,ask}){
    const {items}=deps.search;
    if(!ask || items.length<2)return null;
    const menu=items.map((item,i)=>String(i+1)+'. '+item.title+' '+item.text.slice(0,225)).join('\n');
    const value = await ask((deps.search.type==='choose'?'Pick the lesson best matching the learner’s interests. ':'Find the best supporting passage. ')+task.question.slice(0,320)+'\n'+menu+'\nBest option number:');
    const digit=/^([1-3])\.?$/.exec(value)?.[1];
    return digit && Number(digit)<=items.length ? Number(digit)-1 : null;
  }},
  answer:{description:'Return published evidence with a learner-controlled link',run({deps}){
    const {items,type}=deps.search;
    const pick=items[deps.choose??0];
    if(!pick)return null;
    const link=item=>({title:item.title,id:item.id,section:item.section});
    if(type==='choose')return {answer:'Try '+pick.title+'. Here’s what you’ll learn: “'+pick.text+'”',links:[pick,...items.filter(i=>i!==pick)].map(link),item:pick};
    return {answer:pick.text+' ('+pick.title+', '+pick.label+')',links:[link(pick)],item:pick};
  }}
},{budget:1});

export async function coordinate(task,generate) {
  const {results,trace}=await execute(task,[{id:'search'},{id:'choose',needs:['search']},{id:'answer',needs:['search','choose']}],{generate});
  return {reply:results.answer,trace,local:results.choose!=null};
}
