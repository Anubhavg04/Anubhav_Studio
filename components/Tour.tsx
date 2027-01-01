import {ArrowUpRight} from 'lucide-react'
import Link from 'next/link'
import {projects} from '@/content/projects'
import {World} from './World'

export function WorkList(){
  return <div className="workList">{projects.map(p=><Link href={'/projects/'+p.slug} key={p.slug}>
    <div><strong>{p.name}</strong></div><span>{p.line}</span><ArrowUpRight/>
  </Link>)}</div>
}

export function Tour({index}:{index:number}){return <World first={index}/>}
