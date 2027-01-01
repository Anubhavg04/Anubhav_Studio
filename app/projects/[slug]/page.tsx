import {notFound} from 'next/navigation'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,ArrowUpRight} from 'lucide-react'
import {projects,repoUrl} from '@/content/projects'
import {ProductDemo} from '@/components/ProductDemo'
import '@/app/cases.css'

type Props={params:Promise<{slug:string}>}
export async function generateMetadata({params}:Props){
 const {slug}=await params
 const project=projects.find(p=>p.slug===slug)
 return {title:project?.name,description:project?.summary,alternates:{canonical:'/projects/'+slug}}
}
export default async function Study({params}:Props){
 const {slug}=await params
 const i=projects.findIndex(p=>p.slug===slug)
 if(i<0)notFound()
 const p=projects[i],next=projects[(i+1)%projects.length]
 return <main id="main" className={'page study '+p.slug}>
  <Link href="/projects" className="back"><ArrowLeft/>All projects</Link>
  <div className="introCase"><div className="storyTitle">
  <div className="eyebrow"><i/>{p.line}</div>
  <h1>{p.name}</h1><p className="lead">{p.summary}</p>
  <p>{p.tech.join('  /  ')}</p><p className="note">{p.status}</p>
  <div className="actions">{p.demo&&<a className="btn primary" href={p.demo} target="_blank" rel="noopener noreferrer">Try the demo <ArrowUpRight/></a>}
    {p.live&&<a className="btn" href={p.live} target="_blank" rel="noopener noreferrer">Website <ArrowUpRight/></a>}
    {p.repo&&<a className="btn" href={repoUrl(p)} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight/></a>}
  </div>
  </div>
   {<ProductDemo slug={p.slug}/>}
  </div>
  <div className="designPair">
    <div><h2>The problem</h2><p>{p.problem}</p></div>
    <div><h2>Design decision</h2><p>{p.decision}</p></div>
  </div>
  <section className="systemPath"><h2>Architecture</h2><ol>{p.path.map(([stage,description],index)=>
    <li key={stage}><details name="project-path" open={index===0}>
       <summary><span>{index+1}</span>{stage}</summary>
       <p>{description}</p>
    </details></li>
  )}</ol></section>
  <div className="buildStory"><div>{p.sections.map(([title,body])=><div key={title}><h2>{title}</h2><p>{body}</p></div>)}</div>
    <figure><figcaption>Illustrative logic · Simplified</figcaption><pre><code>{p.snippet}</code></pre></figure>
  </div>
  <section><h2>Result & checks</h2><div><p>{p.outcome}</p>
   {['stockpilot','resolvedesk'].includes(slug)&&<Link className="textLink" href={slug==='resolvedesk'?'/lab?demo=rag':'/lab'}>Open the engineering lab <ArrowRight/></Link>}
  </div></section>
  <section><h2>Next iteration</h2><div><p>{p.nextStep}</p></div></section>
  {p.evidence.length>0&&<section><h2>Source files</h2><div className="sourceList">{p.evidence.map(([name,path])=><a className="textLink" href={repoUrl(p)+'/blob/main/'+path} target="_blank" rel="noopener noreferrer" key={name}>{name}<ArrowUpRight/></a>)}</div></section>}
  <Link className="btn primary" href={'/projects/'+next.slug}>Next · {next.name}<ArrowRight/></Link>
 </main>
}
