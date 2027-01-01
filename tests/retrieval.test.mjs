import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,reasoning,ragLabels} from '../content/retrieval.ts'
for(const [i,id] of ['P1','P2',null,'P3'].entries()){
 test('Grounding for sample question '+i,()=>{
   const data=retrieve(i)
   assert.equal(data.best?.id??null,id)
   assert.equal(data.grounded,!!id)
   assert.equal(reasoning(i).length,ragLabels.length)
   if(id)assert.ok(data.draft.includes(data.best.text.match(/\d+/)[0]))
   else assert.ok(!data.draft&&data.ranked.every(c=>c.sim===0))
 })
}
