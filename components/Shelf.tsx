'use client'
import {useState,useEffect} from 'react'
import {ArrowUpRight} from 'lucide-react'
import {useAudio} from './Audio'
import {articles} from '@/content/writing'
const categories=['All',...new Set(articles.map(a=>a.category))]
export function Shelf(){
 const {audio}=useAudio()
 const [filter,set]=useState('All')
 useEffect(()=>{
  function showLinkedArticle(){if(location.hash)set('All')}
  window.addEventListener('hashchange',showLinkedArticle)
  return ()=>window.removeEventListener('hashchange',showLinkedArticle)
 },[])
 return <>
  <div className="shelfFilter jsOnly" role="group" aria-label="Article category">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>{if(filter!==c){void audio.fx("paper");set(c)}}}>{c}</button>)}</div>
  <div className="openPages" key={filter} aria-live="polite">{articles.filter(a=>filter==='All'||filter===a.category).map(a=><article key={a.id} id={a.id}>
   <time dateTime={a.date}>{new Date(a.date).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})}</time> · {a.category}{a.kind==='Article'?'':' · '+a.kind}
   <h2>{a.title}</h2><p>{a.description}</p>
   <div>{Object.entries(a.links).map(([name,url])=><a key={url} href={url} rel="noopener noreferrer" target="_blank">Read on {name}<ArrowUpRight/></a>)}</div>
  </article>)}</div>
 </>
}
