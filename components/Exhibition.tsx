'use client'
import Image from 'next/image'
import Link from 'next/link'
import {ArrowRight,ArrowUpRight} from 'lucide-react'
import { projects } from '@/content/projects'
import {Circuit} from './Board'
import {Retrieval} from './Retrieval'

export function Display({selected}:{selected:number}){
  const project=projects[selected]
  return <Link key={project.slug} className="display" href={'/projects/'+project.slug} aria-label={'Open '+project.name+' case study'}>
    {project.image?<Image unoptimized src={'/work/'+project.slug+'.webp'} width={1320} height={824} alt={project.image}/>:project.slug==='resolvedesk'?<Retrieval step={3}/>:<Circuit state={{topic:1,step:2}}/>}
    <span><ArrowUpRight/></span>
  </Link>
}
export function Exhibition({selected,select}:{selected:number,select:(id:number)=>void}){
  const p=projects[selected]
  return <div className="exhibition">
   <div className="exhibitTitle"><div className="micro">Selected work</div><h1>{p.name}</h1><p>{p.line}</p></div>
   <div className="chooser"><div className="groupButtons" role="group" aria-label="Featured projects">{projects.map((project,id)=><button key={project.slug} aria-pressed={id===selected} onClick={()=>select(id)}>{project.name}</button>)}</div>
    <div className="showLinks">
      <Link className="gold" href={'/projects/'+p.slug}>Case study <ArrowRight/></Link>
      {p.demo?<a target="_blank" rel="noopener noreferrer" href={p.demo} className="softLink">Try demo <ArrowUpRight/></a>:p.live?<a href={p.live} target="_blank" rel="noopener noreferrer" className="softLink">Website <ArrowUpRight/></a>:p.slug==='resolvedesk'?<Link className="softLink" href="/lab?demo=rag">Try RAG <ArrowRight/></Link>:<Link className="softLink" href="/lab">Simulate <ArrowRight/></Link>}
    </div>
   </div>
  </div>
}
