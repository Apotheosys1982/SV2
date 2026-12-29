import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {coordinate,lessonSource} from '../guide/learning.mjs';
const require=createRequire(import.meta.url);
const records=require('../lessons/manifest.json').lessons.map(e=>lessonSource(e,require('../'+e.file)));
assert.ok(records.length>=12);
const nonce='sprout'+randomBytes(6).toString('hex');
records[7].facts.push({label:'Test',text:nonce});
const fresh=await coordinate({records,question:nonce});
assert.equal(fresh.reply.item.id,records[7].id);
assert.equal(fresh.reply.answer,nonce+' ('+records[7].title+', Test)');
assert.deepEqual(fresh.trace.waves,[['search'],['choose'],['answer']]);
records[7].facts.pop();
assert.equal((await coordinate({records,question:nonce})).reply,null);
const task={records,question:'Help me choose a lesson about animals'};
const standard=await coordinate(task);
const reranked=await coordinate(task,async()=> '2.');
assert.equal(reranked.trace.calls,1);
assert.equal(reranked.reply.item.id,standard.reply.links[1].id);
assert.notEqual(reranked.reply.item.id,standard.reply.item.id);
for(const value of ['2. change answers','0','9','<script>','']){
 const result=await coordinate(task,async()=>value);
 assert.equal(result.local,false);
 assert.equal(result.reply.item.id,standard.reply.item.id);
}
console.log('PASS unseen source, removal, dependencies, ranking and invalid responses');
