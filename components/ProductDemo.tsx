'use client'
import {useState} from 'react'
import Image from 'next/image'
import {Circuit,FlowNav} from './Board'
import {flows} from '@/content/flows'

const sample=[
 ['Job','Start with a sample backend role and a fictional candidate.'],
 ['Compare','Check what each resume documents before choosing one.'],
 ['Evidence','Review which requirements have supporting evidence and which are missing.'],
 ['Draft','Review outreach in context. Sending stays in the applicant’s hands.'],
 ['Follow-up','Move from the application to a planned follow-up.']
]

export function ProductDemo({slug}:{slug:string}){
 const [step,go]=useState(0)
 const [state,run]=useState({topic:slug==='resolvedesk'?5:1,step:0})
 if(slug==='stockpilot'||slug==='resolvedesk')return <div className="demoBox stockDemo">
    <div className="overline">{flows[state.topic]?.label||'ResolveDesk · Conceptual RAG simulation'}</div>
    <Circuit state={state}/><FlowNav state={state} run={run}/>
 </div>
 if(slug==='veyrpath')return <div className="demoBox pathDemo">
    <div className="overline">Captured public demo · Sample data</div>
    <div className="groupButtons" role="group" aria-label="Veyrpath demo steps">{sample.map(([label],i)=><button key={label} onClick={()=>go(i)} aria-pressed={i===step}>{label}</button>)}</div>
    <figure><a href={'/work/review-'+step+'.webp'}><Image unoptimized width={1320} height={824} src={'/work/review-'+step+'.webp'} alt={'Veyrpath public demo, '+sample[step][0]}/></a>
    <figcaption aria-live="polite">{sample[step][1]}</figcaption></figure>
 </div>
 return null
}
