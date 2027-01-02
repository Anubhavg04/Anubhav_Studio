'use client'
import Link from 'next/link'
import {usePathname,useSearchParams} from 'next/navigation'
import {lazy,Suspense,useEffect,useLayoutEffect,useCallback,useRef,useContext,useState,type CSSProperties} from 'react'
import {ArrowRight,ArrowUpRight,ChevronLeft,ChevronRight,FileText,X, SkipForward, NotebookPen, Coffee, LibraryBig,BellRing, Volume2,LampDesk} from 'lucide-react'
import {Motion,Light} from './Shell'
import {useAudio,tracks,type Cue} from './Audio'
import {Atmosphere} from './Atmosphere'
import {Host,Nook} from './Host'
import {travel,focus,shotLength} from './journey'
import {Exhibition, Display} from './Exhibition'
import {Circuit,FlowNav,lineFor,type Trace} from './Board'
import {Guestbook,Presence} from './Community'
import {Contact} from './Contact'
import {scenes,person,toolkit,now} from '@/content/studio'
import {useSceneNavigation} from './useSceneNavigation'
import {flows} from '@/content/flows'
import camera from '@/content/camera.json'
import Image from 'next/image'

const Challenges=lazy(()=>import('./Challenges'))
const guideLines:Cue[]=['follow','tea','screen','lab','notebook','book']
const doors=scenes.map(room=>room.label)
const box=([x,y,w,h]:number[]):CSSProperties=>({left:(x-w/2)*100+'%',top:(y-h/2)*100+'%',width:w*100+'%',height:h*100+'%'})
const titles={skills:'On the bookshelf',tea:'Take a seat',notes:'Workshop notebook',board:'Engineering lab',challenges:'Try a challenge'}
type Detail=keyof typeof titles
const url=(i:number)=>scenes[(i+scenes.length)%scenes.length].url
function Meter({index}:{index:number}){
  return <footer className="rail">
    <Presence/>
    <nav aria-label="Studio rooms">
      {scenes.map((room,i)=><Link key={room.id} href={room.url} aria-current={i===index?'page':undefined}>
         <span className="stop"/><span>{doors[i]}</span>
      </Link>)}
    </nav>
    <div className="travelButtons">
     <Link href={url(index-1)} aria-label={'Previous room, '+doors[(index+5)%6]}><ChevronLeft/></Link>
     <Link href={url(index+1)} aria-label={'Next room, '+doors[(index+1)%6]}><ChevronRight/></Link>
    </div>
  </footer>
}
function Subtitles(){
 const {voice,captions,quiet,failed}=useAudio()
 if(!voice||!(captions||quiet||failed))return null
 return <div className="spokenStrip" role="status"><b>{tracks[voice].speaker}</b> {tracks[voice].text}</div>
}
function Film({index,from,children,actors,done}:{index:number,from:number,children:React.ReactNode,actors:React.ReactNode,done:()=>void}){
 const target=useRef<HTMLDivElement>(null)
 const previous=useRef<HTMLElement|null>(null)
 const still=from===index
 const {night}=useContext(Light)
 const ids=still?[index]:[from,index]
 useLayoutEffect(()=>{
   const stage=target.current
   if(!stage)return
   if(still){
     previous.current=stage.querySelector('.performer')
     return
   }
   const outgoing=previous.current
   previous.current=null
   return travel(stage,from,index,done,outgoing)
 },[index,from,still,done])
 useEffect(()=>{
   const compact=matchMedia('(max-width:740px)').matches
   if(!still||matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator as Navigator & {connection?:{saveData:boolean}}).connection?.saveData)return
   const timer=setTimeout(()=>{
     for(const dest of [index+1,index-1])if(scenes[dest]){
       const im=new window.Image()
       im.fetchPriority='low'
       im.src='/loft/'+scenes[dest].id+(night?'-night':'')+(compact?'-small':'')+'.webp'
     }
   },1500)
   return ()=>clearTimeout(timer)
 },[index,still,night])
 return <div className="aperture" ref={target}>
   <div className="film" style={{'--focus':focus[index]*100+'%','--shot':shotLength(from,index)+'ms'} as CSSProperties}>
     <div className="track">
       {ids.map(i=><div className="scenePlate" key={i} style={{left:Math.sign(i-index)*100+'%'}}>
        <picture className={night?'nightPlate':undefined}>
        <source media="(max-width:740px)" srcSet={'/loft/'+scenes[i].id+(night?'-night-small.webp':'-small.webp')}/>
        <Image width={1600} height={900} alt={i===index?scenes[i].alt:''} loading="eager" unoptimized fetchPriority={index===i?'high':'auto'} src={'/loft/'+scenes[i].id+(night?'-night.webp':'.webp')}/>
       </picture>
       </div>)}
     </div>
     <div className="grading"/>
     {!still&&<div className="walker"><span className="ground"/></div>}
     <div className="proscenium">{ids.map(i=><div className="wings" key={i} style={{left:Math.sign(i-index)*100+'%'}}/>)}</div>
     {still&&children}
     {actors}
   </div>
   {still&&<Subtitles/>}
 </div>
}
function Notes(){
 return <><p>Studio notes · {now.updated}</p>
   <dl className="notes">{now.entries.map(([tag,name,line])=><div key={tag}><dt>{tag}</dt><dd><strong>{name}</strong>{line}</dd></div>)}
   <div><dt>Practice</dt><dd><strong>{now.rating.url?<a href={now.rating.url} target="_blank" rel="noopener noreferrer">LeetCode ↗</a>:'LeetCode'} · {now.rating.value}</strong>{now.rating.source} in {now.rating.when}</dd></div></dl></>
}
function Library(){
 return <>
   <dl className="notes">{toolkit.map(([area,line])=><div key={area}><dt>{area}</dt><dd>{line}</dd></div>)}</dl>
   <p>{person.education}</p>
   <Link className="textLink" href="/overview">Professional overview <ArrowUpRight/></Link>
 </>
}

export function World({first}:{first:number}){
 const path=usePathname()
 const current=scenes.findIndex(s=>s.url===path)
 const index=current===-1?first:current
 const motion=useContext(Motion)
 const {night,switchLight}=useContext(Light)
 const {audio,voice,visiting:intro,consent,quiet}=useAudio()
 const [drink,pour]=useState('')
 const [cameraState,move]=useState({end:index,start:index})
 const [selected,select]=useState(0)
 const ragLink=useSearchParams().get('demo')==='rag'
 const [trace,setTrace]=useState<Trace>({topic:ragLink?5:0,step:0})
 const [signal,prompt]=useState(0)
 const [bookReady,ready]=useState(false)
 const sign=useRef<HTMLButtonElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const [detail,show]=useState<Detail>('skills')
 const [pending,change]=useState(false)
 const [visiting,visit]=useState(index)
 if(visiting!==index){
   if(index===3&&ragLink)setTrace({topic:5,step:0})
   visit(index)
   move({end:index,start:motion?visiting:index})
   prompt(0)
 }
 if(!motion&&cameraState.start!==index)move({start:index,end:index})
 const from=motion?cameraState.start:index
 const shifting=from!==index
 const room=scenes[index]
 const viewport=useSceneNavigation(index)
 useEffect(()=>{
   document.title=room.title+' · Anubhav’s Studio'
   const link=document.querySelector<HTMLLinkElement>('link[rel=canonical]')
   if(link)link.href=new URL(room.url,link.href).href
   dialog.current?.close()
 },[room])
 useEffect(()=>{
   if(shifting){
      void audio.fx('wings')
      if(Math.abs(index-from)===1)void audio.fx('steps')
   }else if(index){
     if(index===2)void audio.fx('wake')
     audio.guide(index===5?['book','goodbye']:[ragLink&&index===3?'source':guideLines[index]],410)
   }
   return ()=>audio.change()
 },[audio,index,shifting,from,ragLink])
 useEffect(()=>{
   if(shifting||!consent||quiet||document.hidden)return
   const timers:ReturnType<typeof setTimeout>[]=[]
   const schedule=(fn:()=>void,delay:number)=>timers.push(setTimeout(fn,delay))
   if(motion&&index===4)schedule(()=>void audio.fx('paper'),1550)
   if(!night&&motion){
     let pass=index
     function flock(){
       void audio.fx(pass++%2?'bird1':'bird0')
       schedule(flock,19000)
     }
     schedule(flock,1100)
   }
   schedule(()=>void audio.fx('breeze'),5100+index*410)
   return ()=>timers.forEach(clearTimeout)
 },[audio,consent,quiet,motion,night,index,shifting])
 function arrive(sound:boolean){
   audio.enable(sound)
   if(sound)void audio.fx('bell')
   audio.sequence(['hello','call','follow'],()=>{
     if(location.pathname==='/')window.history.pushState(null,'','/about')
   },sound?600:80)
 }
 function open(kind:Detail){
   audio.cancel()
   if(kind==='notes'||kind==='skills')void audio.fx('paper')
   if(kind==='tea')void audio.fx('cup')
   show(kind);change(true)
   dialog.current?.showModal()
 }
 function run(t:Trace){
   setTrace(t);prompt(n=>n+1)
   audio.cancel()
   if(dialog.current?.open)return
   if(t.step===0&&t.topic===1)audio.guide(['race'],0)
   else if(t.step===0&&t.topic===5)audio.guide(['source'],0)
   else if(t.topic===5&&t.step===5)audio.say('evidence')
   else if(t.step===1)void audio.fx('keys')
 }
 const line=index===3?lineFor(trace):index===2&&signal?['Compare the resumes.','Watch the last unit.','Check the citation.'][selected]:undefined
 const settle=useCallback(()=>move(state=>({...state,start:state.end})),[])
 return <main id="main" className={'world room-'+room.id+(shifting?' travelling':'')+(intro?' introducing':'')+(voice?' talking':'')}>
  <div className="roomViewport" ref={viewport}><div className="theatre">
   <Film index={index} from={from} done={settle} actors={<>
     {index!==1&&<Host key={room.id} index={index} line={line} serial={signal} travelling={shifting}/>}
     <Nook index={index} flight={shifting} replay={()=>{void audio.fx('wings');audio.say(guideLines[index])}} aside={drink&&index===1?drink+' it is!':undefined}/>
   </>}>
     <Atmosphere key={room.id} index={index} step={trace.topic*10+trace.step}/>
     {index===0&&(voice==='call'||voice==='follow')&&<span className="hinge" aria-hidden="true"/>}
     {index===2&&<div className="glass" style={box(camera.monitor)}><Display selected={selected}/></div>}
     {index===3&&<button aria-label="Explore the whiteboard" className="glass board" style={box(camera.board)} onClick={()=>open('board')}><Circuit state={trace}/></button>}
     {(index===0||index===4)&&<button className="lightHit" aria-label={night?'Brighten the lamp':'Dim the lamp'} title="Change the lighting" onClick={()=>{void audio.fx('lamp');switchLight()}}><LampDesk/></button>}
     {index===0&&<>
       <button className="spot doorHit" onClick={()=>arrive(consent?!quiet:true)}><BellRing/>{intro?'Replay':'Ring bell'}</button>
       <Link className="spot paperHit" href="/resume"><FileText/>Resume</Link>
     </>}
     {index===1&&<>
      {drink&&<div className="cupOnTable" aria-hidden="true"><Coffee/><i/><i/></div>}
      <Link href="/reading" className="spot libraryHit"><LibraryBig/>Reading Room</Link>
      <button className="spot coffeeHit" onClick={()=>open('tea')}><Coffee/>Tea or coffee?</button>
     </>}
     {index===4&&<>
       <button className="spot noteHit" onClick={()=>open('notes')}><NotebookPen/>Open notebook</button>
       <button className="spot shelfHit" onClick={()=>open('skills')}><LibraryBig/>Skills</button>
     </>}
     {index===5&&bookReady&&<div className="objectBook"><button className="spot" onClick={()=>sign.current?.click()}><NotebookPen/>Guestbook</button></div>}
   </Film>
   {shifting&&<button className="skipShot" onClick={settle}>Skip motion <SkipForward/></button>}
   <div className="caption" key={room.id} inert={shifting}>
    {index===0&&<div className="invitation">
      <div className="micro">{person.role}</div>
      <h1>Welcome to<br/>my <em>studio.</em></h1>
      <p>{person.welcome}</p>
      <div className="showLinks entry">
       {intro?<Link href="/about" className="gold">Skip greeting <SkipForward/></Link>:<>
       <button className={consent&&quiet?'softLink':'gold'} onClick={()=>arrive(true)}><Volume2/>Enter with sound</button>
       <button className={consent&&quiet?'gold':'softLink'} onClick={()=>arrive(false)}>Quiet visit <ArrowRight/></button></>}
      </div>
      <div className="shortcuts"><Link href="/projects" className="softLink">View projects <ArrowUpRight/></Link><Link href="/overview" className="softLink">Overview & resume <ArrowUpRight/></Link></div>
    </div>}
    {index===1&&<div className="invitation">
      <div className="micro">Software engineer</div><h1>Anubhav <em>Gupta.</em></h1>
      <p>{person.lounge}</p>
      <p className="specialty">{person.specialty}</p>
      <div className="showLinks"><Link href="/overview" className="gold">Overview & resume <ArrowUpRight/></Link>
       <button className="softLink" onClick={()=>open('skills')}>Skills & education</button></div>
    </div>}
    {index===2&&<Exhibition selected={selected} select={n=>{select(n);prompt(v=>v+1);audio.cancel();if(!motion)void audio.fx('keys')}}/>}
    {index===3&&<><h1 className="srOnly">Engineering lab</h1><FlowNav state={trace} run={run} expand={()=>open('board')} challenge={()=>open('challenges')}/></>}
    {index===4&&<div className="bench">
      <div><div className="micro">Workshop · {now.updated}</div><h1>On the <em>bench.</em></h1></div>
      <div><p>{now.entries[1][2]}</p>
      <div className="showLinks"><button className="gold" onClick={()=>open('notes')}>Learning notes <ArrowUpRight/></button>
      <Link className="softLink" href="/guestbook">Guestbook <ArrowRight/></Link></div></div>
    </div>}
    {index===5&&<div className="invitation">
      <div className="micro">The guestbook</div><h1>Let’s stay<br/><em>in touch.</em></h1>
      <Contact/><Guestbook sign={sign} ready={ready}/>
      <div className="showLinks"><Link href="/" className="softLink">Back to entrance</Link></div>
    </div>}
   </div>
  </div></div>
  <Meter index={index}/>
  <dialog className={'folio '+detail} ref={dialog} onClose={()=>change(false)} aria-labelledby="folioTitle">
    <button className="close round" aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button>
    <h2 id="folioTitle">{titles[detail]}</h2>
    {pending&&<>
      {detail==='notes'&&<Notes/>}
      {detail==='tea'&&<><p>There’s a spot by the window. What can I get you?</p>
       <div className="showLinks">{['Tea','Coffee','Water'].map(d=><button key={d} className="gold" onClick={()=>{pour(d);void audio.fx('cup');dialog.current?.close()}}>{d}</button>)}</div></>}
      {detail==='skills'&&<Library/>}
      {detail==='challenges'&&<Suspense fallback={<p>Opening the lab…</p>}><Challenges/></Suspense>}
      {detail==='board'&&<><p>{flows[trace.topic]?.label||'ResolveDesk · Local RAG simulation'}</p><Circuit state={trace}/><FlowNav state={trace} run={run}/><Link className="textLink" href={trace.topic===5?'/projects/resolvedesk':'/projects/stockpilot'}>{trace.topic===5?'ResolveDesk':'StockPilot'} case study <ArrowRight/></Link></>}
    </>}
  </dialog>
 </main>
}
