export type StockStep='read'|'a'|'b'|'retry'|'rollback'
export function inventory(locked:boolean,step:StockStep){
 const committed=step!=='read'
 const second=committed&&step!=='a'
 const oversold=second&&!locked
 const stock=committed?0:1
 const approved=Number(committed)+Number(oversold)
 const rejected=locked&&second
 return {stock,approved,oversold,version:committed?8:7,a:committed?'Reserved':'Read 1',
 b:!second?'Read 1':oversold?'Reserved':step==='retry'?'Sold out':step==='rollback'?'Rolled back':'Conflict',
 feedback:!committed?'Both transactions read one unit at version 7. Each plans to write zero.':
 !second?'A reserves the last unit. B still has a copy of the old count.':
 oversold?'B also wrote zero. The stored count looks fine, but two orders were promised one unit. The second write lost the first reservation.':
 step==='retry'?'Roll back B, then retry in a fresh transaction. Version 8 has zero available, so the stock check rejects B.':
 step==='rollback'?'B’s transaction is discarded. Only A’s reservation remains. A caller can decide whether to retry.':
 'B expected version 7. The row is now version 8, so the conditional update affects zero rows. No second reservation can commit.',
 canResolve:rejected&&step==='b'}
}
export function evidenceDecision(selected:string,retrieved:string|undefined,accurate:boolean,approve:boolean){
 const supported=!!retrieved&&selected===retrieved&&accurate
 const reason=!retrieved?'The manual has no payment policy. No passage supports the proposed answer.':
 selected!==retrieved?'The claim needs '+retrieved+'. Your citation does not establish it.':
 !accurate?'The passage gives a different time limit. A relevant citation can still contradict the claim.':
 'The selected passage supports both the time limit and the event it refers to.'
 return (approve===supported?(supported?'Supported. ':'Good escalation. '):supported?'A supported draft can go to review. ':'Escalate this draft. ')+reason
}
