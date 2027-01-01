'use client'
import { createContext,useState,useEffect,useRef,useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Menu,X, FileText, Moon, Pause, Play, Sun } from 'lucide-react'
import { scenes } from '@/content/studio'

export const Motion=createContext(false)
export const Light=createContext({night:false,switchLight:()=>{}})
const query='(prefers-reduced-motion: reduce)'
function watch(fn:()=>void){
  const m=matchMedia(query)
  m.addEventListener('change',fn)
  document.addEventListener('visibilitychange',fn)
  return ()=>{m.removeEventListener('change',fn);document.removeEventListener('visibilitychange',fn)}
}
function prefersStill(){return document.hidden?'hidden':matchMedia(query).matches?'reduced':'normal'}

import {VisitorTools} from './VisitorTools'
import {AudioProvider,SoundPanel} from './Audio'

export function Shell({children}:{children:React.ReactNode}){
  const path=usePathname()
  const room=scenes.some(s=>s.url===path)
  const tour=room||path==='/reading'
  const still=useSyncExternalStore(watch,prefersStill,()=>'reduced')
  const [paused,pause]=useState(false)
  const [night,toggle]=useState(false)
  const [manual,allow]=useState(false)
  const moving=still!=='hidden'&&(still==='normal'||manual)&&!paused
  const mode=night?'Switch to day':'Switch to night'
  const play=moving?'Pause motion':'Play motion'
  const menu=useRef<HTMLDialogElement>(null)
  useEffect(()=>{menu.current?.close()},[path])
  function follow(e:React.MouseEvent<HTMLDivElement>){
    if(!room||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
    const link=(e.target as Element).closest('a')
    if(!link||link.origin!==location.origin||link.target||link.hash)return
    const dest=scenes.find(s=>s.url===link.pathname)
    if(!dest)return
    e.preventDefault()
    if(link.closest('.rail')&&document.querySelector('.world.travelling'))return
    menu.current?.close()
    if(dest.url!==path||link.search!==location.search)window.history.pushState(null,'',dest.url+link.search)
    window.scrollTo({top:0,behavior:'instant'})
  }
  const switchLight=()=>toggle(n=>!n)
  return <Light.Provider value={{night,switchLight}}><AudioProvider inside={tour}><Motion.Provider value={moving}><div onClickCapture={follow} className={'site'+(night?' night':'')+(moving?' moving':'')+(tour?' immersive':' editorial')}>
    <a className="skip" href="#main">Skip to content</a>
    <header className="mast">
      <Link href="/" className="logo"><svg viewBox="0 0 44 36" fill="none" aria-hidden="true" stroke="currentColor" strokeLinecap="round">
        {Array.from({length:13},(_,i)=><path key={i} d="M4 27h8" transform={'rotate('+i*15+' 22 27)'}/>)}<path d="M4 32h36M16 27a6 6 0 0 1 12 0Z" fill="currentColor"/>
      </svg><span>Anubhav’s Studio</span></Link>
      <div className="tools">
        <Link className="topLink workLink" href="/projects">Projects</Link>
        <Link className="resumeLink" prefetch={false} href="/resume" aria-label="Resume"><FileText/><span>Resume</span></Link>
        <Link className="topLink readingLink" href="/reading">Writing</Link>
        <Link className="topLink" href="/guestbook">Contact</Link>
        <Link className="overviewLink" href={path==='/overview'?'/':'/overview'}>{path==='/overview'?'Studio tour':'Professional overview'}<ArrowUpRight/></Link>
        <VisitorTools path={path}/>
        <span className="separator"/>
        {tour&&<><SoundPanel/><button className="round" aria-label={play} title={play} onClick={()=>{pause(moving);allow(true)}}>{moving?<Pause/>:<Play/>}</button></>}
        <button className="round light" title={mode} aria-label={mode} onClick={switchLight}>{night?<Moon/>:<Sun/>}</button>
        <button className="round menu" aria-label="Open navigation" onClick={()=>menu.current?.showModal()}><Menu/></button>
      </div>
    </header>
    <dialog ref={menu} className="directory" aria-label="Studio directory"><button className="close round" aria-label="Close" onClick={()=>menu.current?.close()}><X/></button>
      <h2>Studio directory</h2>
      {[...scenes.map(s=>[s.title,s.url]),['Reading Room','/reading'],['Professional overview','/overview'],['Resume','/resume'],['Privacy','/privacy']].map(([label,url])=>
        <Link key={url} href={url} onClick={()=>menu.current?.close()}>{label}<ArrowUpRight/></Link>)}
      <button className="textLink" onClick={switchLight}>{mode}</button>
    </dialog>
    <noscript><nav className="plainNav" aria-label="Quick links">
      <Link href="/overview">Professional overview</Link><Link href="/resume">Resume</Link><Link href="/guestbook">Contact</Link>
    </nav></noscript>
    {children}
  </div></Motion.Provider></AudioProvider></Light.Provider>
}
