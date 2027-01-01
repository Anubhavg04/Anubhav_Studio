import {ragLabels,retrieve} from '@/content/retrieval'
export function Retrieval({step,question=0}:{step:number,question?:number}){
 const {chunks,ranked,best,draft,grounded}=retrieve(question)
 return <div className="retrieval">
  <div className="boardTitle"><span>Retrieval lab · Simulation</span><span>{step+1} / 7</span></div>
  <div className="pathway">{ragLabels.map((s,i)=><span key={s} className={i===step?'current':i<step?'past':''}>{s}</span>)}</div>
  <div className="passages" key={step+'-'+question}>
   {step<=3?(step===3?ranked:chunks).map(c=><div key={c.id} className={step===3&&best===c?'match':''}>
    <strong>{step?c.id:'•'}</strong><span>{c.text}</span>{step===2&&<code>[{c.v.join(' ')}]</code>}{step===3&&<code>{c.sim.toFixed(2)}</code>}
   </div>):<div className="quote"><strong>{step===4?'Context':step===5?'Draft':grounded?'Agent review':'Escalate'}</strong>
    <span>{step===4?best?.text||'No matching passage':draft||'No supported answer.'}</span></div>}
   {step===6&&best&&<small>Source {best.id} · “{best.text}”</small>}
  </div>
  <strong>{step<3?'Example support policies':step===3?'Cosine similarity · cutoff 0.50':best?'Reference · '+best.id:'No evidence · ask a person'}</strong>
 </div>
}
