'use client'

import {ArrowRight, Maximize2, RotateCcw} from 'lucide-react'
import {Retrieval} from './Retrieval'
import {questions,ragLabels,reasoning} from '@/content/retrieval'
import {flows} from '@/content/flows'

export type Trace={topic:number,step:number,question?:number}
export type Run=({topic,step}:Trace)=>void
const paths=[
  ['Client','Verify JWT','Order','Commit','Kafka'],
  ['Version 7','A commits','B conflicts','Retry B'],
  ['Lookup','Cache miss','Cache hit'],
  ['Outbox','Queue','Consumer'],
  ['Build','Canary','Observe']
]
const readouts=[
  ['POST  /orders/confirm','JWT ✓  ·  Role checked','Reserve 1 unit','COMMIT  ·  Ledger saved','AFTER_COMMIT  →  publish'],
  ['1 available  ·  v7','0 available  ·  v8','0 writes  ·  ROLLBACK','Sold out  ·  no reservation'],
  ['Product #12','Load from PostgreSQL','Return cached record'],
  ['Order + outbox committed','Delivery pending','Deduplicate  →  ACK'],
  ['Tests  →  artifact','Send a little traffic','Errors  ·  latency  ·  queue']
]
type Node=[string,number,number]
type Edge=[number,number]
const stations:Node[][]=[
  [['Client',52,79],['Auth',151,79],['Order',250,79],['SQL',349,79],['Broker',448,79]],
  [['Order A',66,37],['Order B',66,120],['Inventory',246,79],['Ledger',431,79]],
  [['API',59,79],['Cache',234,35],['SQL',435,79],['Result',234,123]],
  [['Write',65,79],['Outbox',186,79],['Queue',311,79],['Worker',438,79]],
  [['Build',65,79],['Release',186,79],['Traffic',311,79],['Metrics',438,79]]
]
const routes:Edge[][]=[
  [[0,1],[1,2],[2,3],[3,4]],
  [[0,2],[1,2],[2,3]],
  [[0,1],[1,2],[1,3],[2,3]],
  [[0,1],[1,2],[2,3]],
  [[0,1],[1,2],[2,3]]
]
const pulses=[
  [[],[0],[1],[2],[3]],
  [[0,1],[0,2],[1],[1]],
  [[0],[1,3],[0,2]],
  [[0],[1],[2]],
  [[0],[1],[2]]
]
export function Circuit({state}:{state:Trace}){
 const {topic:t,step:s}=state,nodes=stations[t]
 if(t===5)return <Retrieval step={s} question={state.question}/>
 const conflict=t===1&&s===2
 return <div className={'circuit'+(conflict?' conflict':'')} aria-label={paths[t][s]+'. '+readouts[t][s]}>
  <div className="boardTitle"><span>{flows[t].name} / {paths[t][s]}</span><span>0{s+1} / 0{flows[t].steps.length}</span></div>
  <svg viewBox="0 0 500 160" className="circuitMap" aria-hidden="true" key={t+'-'+s}>
    {routes[t].map(([a,b],i)=>{
      const active=pulses[t][s].includes(i)
      const d='M'+nodes[a][1]+','+nodes[a][2]+' L'+nodes[b][1]+','+nodes[b][2]
      return <g key={i} className={active?'lit':''}><path d={d} fill="none" strokeWidth={active?5:3}/>
        {active&&<circle r="6" className="packet" style={{offsetPath:'path("'+d+'")',animationDelay:(i===2||i===3?'.35s':'0s')}}/>}
      </g>
    })}
    {nodes.map(([label,x,y],i)=>{
      const bright=pulses[t][s].some(k=>routes[t][k][1]===i)||(t===0&&s===0&&i===0)
      return <g key={label} className={bright?'target':''}>
       <rect x={x-43} y={y-22} width={86} height={44} rx={10}/>
       <text x={x} y={y+5} textAnchor="middle">{label}</text>
      </g>
    })}
  </svg>
  <strong>{readouts[t][s]}</strong>
 </div>
}
export function FlowNav({state,run,expand,challenge}:{state:Trace,run:Run,expand?:()=>void,challenge?:()=>void}){
 const {topic,step}=state
 const flow=flows[topic],rag=topic===5,last=step===(rag?ragLabels:flow.steps).length-1
 return <div className="flowNav">
   <div>{rag?<div className="ragChoice"><button onClick={()=>run({topic:0,step:0})}>← StockPilot</button><select value={state.question??0} aria-label="Example question" onChange={e=>run({topic:5,step:0,question:Number(e.target.value)})}>{questions.map((q,i)=><option key={q} value={i}>{q}</option>)}</select></div>:<div className="groupButtons" role="group" aria-label="Simulation">{flows.map((f,i)=>
    <button aria-pressed={i===topic} key={f.name} onClick={()=>run({topic:i,step:0})}>{f.name}</button>)}<button onClick={()=>run({topic:5,step:0,question:0})}>RAG</button></div>}
    <p aria-live="polite"><b>{expand&&!rag&&topic>=3?'Concept example · ':''}{rag?ragLabels[step]:flow.steps[step][0]}.</b> {rag?reasoning(state.question)[step]:flow.steps[step][1]}</p>
   </div>
   <div className="labActions">
    <button className="gold" onClick={()=>run({...state,step:last?0:step+1})}>{last?'Restart':'Next step'}{last?<RotateCcw/>:<ArrowRight/>}</button>
    {challenge&&<button className="softLink challengeStart" onClick={challenge}>Challenges <ArrowRight/></button>}
    {expand&&<button className="softLink" onClick={expand}><Maximize2/>Board details</button>}
   </div>
 </div>
}
export const lineFor=({topic,step}:Trace)=>[
 ['Let’s follow an order.','Who can confirm it?','One unit to reserve.','All or nothing.','Only after commit!'],
 ['Two orders. One unit.','A gets there first.','B’s version is stale!','Check stock again.'],
 ['Is it in the cache?','Back to the database.','A shorter path!'],
 ['Save both together.','Send it to the queue.','Watch for duplicates.'],
 ['Build it once.','Start small.','Watch the tail latency.'],
 ['Start with the article.','One idea per passage.','Find related terms.','Compare the scores.','Keep the source ID.','Write a draft.','Check the evidence.']
][topic][step]
