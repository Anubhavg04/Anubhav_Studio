'use client'
import {useState} from 'react'
import {Pattern} from './Pattern'
import {inventory,evidenceDecision,type StockStep} from '@/content/challenges'
import {retrieve} from '@/content/retrieval'
import {ArrowRight} from 'lucide-react'
import Link from 'next/link'

function Stock(){
 const [locked,lock]=useState(false)
 const [step,set]=useState<StockStep>('read')
 const state=inventory(locked,step)
 return <>
  <h3>Two orders. One unit.</h3>
  <div className="options" role="group" aria-label="Write policy">{['Unprotected','Optimistic locking'].map((label,i)=><button key={label} aria-pressed={locked===!!i} onClick={()=>{lock(!!i);set('read')}}>{label}</button>)}</div>
  <div className="stockView" aria-live="polite">
   <div>Order A<strong>{state.a}</strong></div><div>Available<strong>{state.stock}{locked?' · v'+state.version:''}</strong></div><div>Order B<strong>{state.b}</strong></div>
   <b className={state.oversold?'warn':''}>{state.approved} of 1 reserved{state.oversold?' · Oversold':''}</b>
  </div>
  <pre>{locked?'UPDATE stock SET qty = 0, version = 8\nWHERE id = 1 AND version = 7':'UPDATE stock SET qty = 0 WHERE id = 1'}</pre>
  <p role="status">{state.feedback}</p>
  <div className="options">
   {step==='read'?<button onClick={()=>set('a')}>Commit A</button>:step==='a'?<button onClick={()=>set('b')}>Attempt B</button>:state.canResolve?<><button onClick={()=>set('retry')}>Retry B</button><button onClick={()=>set('rollback')}>Roll back B</button></>:<button onClick={()=>set('read')}>Start again</button>}
  </div>
 </>
}
const cases=[
 [0,'Request a refund within 14 days of purchase.'],
 [1,'Delivery takes 3 calendar days after purchase.'],
 [2,'We accept cash on delivery.']
] as const
function Source(){
 const [i,choose]=useState(0)
 const [selected,select]=useState('')
 const [feedback,show]=useState('')
 const result=retrieve(cases[i][0])
 function decide(approve:boolean){
   show(evidenceDecision(selected,result.best?.id,cases[i][1]===result.draft,approve))
 }
 return <>
  <h3>{result.q}</h3>
  <div className="options" role="group" aria-label="Question">{['Refund','Parcel','Payment'].map((label,n)=><button key={label} aria-pressed={i===n} onClick={()=>{choose(n);select('');show('')}}>{label}</button>)}</div>
  <p>Choose a passage to cite, then check the draft against it.</p>
  <div className="options excerpts" role="group" aria-label="Candidate passages">
   {[...result.chunks,{id:'None',text:'No matching policy'}].map(c=><button key={c.id} aria-pressed={selected===c.id} onClick={()=>{select(c.id);show('')}}><b>{c.id}</b> {c.text}</button>)}
  </div>
  <p><strong>Proposed draft</strong> · {cases[i][1]}</p>
  {selected&&<><small>Local retrieval · {result.best?.id||'no match above cutoff'}</small><div className="options"><button onClick={()=>decide(true)}>Citation supports it</button><button onClick={()=>decide(false)}>Escalate</button></div></>}
  <p role="status">{feedback}</p>
 </>
}
const names=['StockPilot','ResolveDesk','Algorithms']
export default function Challenges(){
 const [id,set]=useState(0)
 return <div className="practice">
  <small>Conceptual simulations · Fictional data</small>
  <div className="options tabs" role="group" aria-label="Challenge">{names.map((label,i)=><button key={label} aria-pressed={i===id} onClick={()=>set(i)}>{label}</button>)}</div>
  {id===0?<Stock/>:id===1?<Source/>:<Pattern/>}
  {id<2&&<Link className="textLink" href={'/projects/'+names[id].toLowerCase()}>{names[id]} case study <ArrowRight/></Link>}
 </div>
}
