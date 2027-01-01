'use client'
import {useState,useRef,useEffect} from 'react'
import {ArrowRight,Search} from 'lucide-react'
import Link from 'next/link'
import {answerFor} from '@/content/guide'
export default function Ask({path,close}:{path:string,close:()=>void}){
 const [query,type]=useState('')
 const [response,set]=useState<ReturnType<typeof answerFor>>()
 const input=useRef<HTMLInputElement>(null)
 useEffect(()=>input.current?.focus(),[])
 function submit(q:string){
  if(!q.trim()){input.current?.focus();return}
  type(q);set(answerFor(q,path))
 }
 return <div className="askBody">
   <div className="guideTitle"><span aria-hidden="true"/><div><small>Studio guide</small><h2>Ask Nook</h2></div></div>
   <p>I match keywords to Anubhav’s work and writing. Your question stays here and clears when you close this window.</p>
   <form onSubmit={e=>{e.preventDefault();submit(query)}}>
     <input ref={input} maxLength={220} autoComplete="off" aria-label="Ask a question" placeholder="Show me a Java project" value={query} onChange={e=>{type(e.target.value);set(undefined)}}/>
     <button aria-label="Find answers"><Search/></button>
   </form>
   <div className="askExamples">{['What’s here?','Java','AI work','Current work','Skills','Writing','Resume'].map(label=><button key={label} onClick={()=>submit(label)}>{label}</button>)}</div>
   <div role="status">{response&&<div className="answer">
    <p>{response.answer}</p>
    <small>Explore the sources</small>
    {response.sources.map(s=><Link href={s.href} key={s.href} onClick={close}>{s.title}<ArrowRight/></Link>)}
   </div>}</div>
 </div>
}
