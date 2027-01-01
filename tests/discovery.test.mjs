import test from 'node:test'
import assert from 'node:assert/strict'
import {inventory,evidenceDecision} from '../content/challenges.ts'
test('Unprotected stale writes conceal overselling',()=>{
 const end=inventory(false,'b')
 assert.equal(end.approved,2)
 assert.equal(end.stock,0)
 assert.ok(end.oversold)
})
test('Version conflict avoids second approval through retry and rollback',()=>{
 assert.equal(inventory(true,'read').version,7)
 assert.equal(inventory(true,'a').version,8)
 assert.equal(inventory(true,'b').b,'Conflict')
 for(const step of ['b','retry','rollback']){
   const end=inventory(true,step)
   assert.equal(end.approved,1)
   assert.equal(end.stock,0)
   assert.equal(end.version,8)
 }
 assert.equal(inventory(true,'retry').b,'Sold out')
 assert.equal(inventory(true,'rollback').b,'Rolled back')
})
test('Citation relevance and accuracy are independent requirements',()=>{
 assert.match(evidenceDecision('P1','P1',true,true),/^Supported/)
 assert.match(evidenceDecision('P2','P1',true,true),/^Escalate/)
 assert.match(evidenceDecision('P2','P2',false,true),/^Escalate/)
 assert.match(evidenceDecision('None',undefined,false,false),/^Good escalation/)
})
