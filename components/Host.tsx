'use client'
import {useRef,useEffect,useContext,useState} from 'react'
import {scenes} from '@/content/studio'
import {Motion} from './Shell'
import {conversation,perform,stop} from './journey'
import {useAudio,tracks,type Cue} from './Audio'

const sequence:Record<string,number[]>={
 follow:[12,13,14,15,12,13,14,15,3,4,5,3,0,1,0,8,9,8],
 book:[8,0,6,7,3,4,5,4,0,1,0,10,11],
 shelf:[2,7,0,1,6,7,8,9,8,6,7,8],
 speaking:[0,6,7,0,6,7,1,0,3,5,3,8,9,8,0,6,7],
 nod:[0,1,10,11,0,2]
}
const prompts=['Hello!','The sunny seat is yours.','Choose a project.','Try an experiment.','Take a peek.','One last stop.','Pick a story.']
export function Nook({index,replay,flight=false,aside}:{index:number,replay?:()=>void,flight?:boolean,aside?:string}){
 const {voice,captions,failed,quiet}=useAudio()
 const speaking=voice&&tracks[voice].speaker==='Nook'
 const play=useContext(Motion)
 const ref=useRef<HTMLSpanElement>(null)
 const approach=useRef(0)
 const [awake,wake]=useState(false)
 const mood=flight?'fly':speaking?voice:aside?'nod':voice?'listen':'rest'
 useEffect(()=>{
   const el=ref.current
   if(!el)return
   if(!play){
     el.style.backgroundImage=''
     el.style.backgroundSize=''
     el.style.backgroundPosition=''
     return
   }
   const img=new Image()
   let timer:ReturnType<typeof setTimeout>,disposed=false
   if(flight)approach.current=3
   const landing=[2,3,15]
   const frames=flight?[12,13,14,15]:mood==='listen'?[2,2,1,2,0]:mood==='rest'?[0,0,2,0,1,0]:sequence[mood]||sequence.speaking
   img.src='/loft/nook-action.webp'
   let i=0,round=0
   const next=()=>{
     if(disposed)return
     const flyingIn=!flight&&approach.current>0
     const id=flyingIn?landing[--approach.current]:frames[i++]
     el.style.backgroundPosition=id%4*100/3+'% '+Math.floor(id/4)*100/3+'%'
     const beat=flyingIn?70:flight||id>=12?88:id===1?95:speaking?(id===7?125:190):id===2?420:265
     let pause=0
     if(!flyingIn&&i===frames.length){
       i=0;round++
       if(!flight)pause=speaking?450:2050+((round*1361+index*560)%3150)
     }
     timer=setTimeout(next,beat+pause)
   }
   img.decode().then(()=>{
     if(disposed)return
     el.style.backgroundImage='url('+img.src+')'
     el.style.backgroundSize='400% 400%'
     next()
   }).catch(()=>{})
   return ()=>{disposed=true;clearTimeout(timer)}
 },[play,mood,flight,index,speaking])
 useEffect(()=>{
  if(!awake)return
  const timer=setTimeout(()=>wake(false),2800)
  return ()=>clearTimeout(timer)
 },[awake])
 const text=speaking?tracks[voice].text:aside||(awake?prompts[index]:'')
 const label=(captions||failed||quiet)&&!flight&&text&&(!voice||speaking)
 return <div className={'nook'+(flight?' flight':'')+(mood==='follow'?' arriving':'')+(speaking?' chatting':'')}>
   <span className="perch"/>
   <span ref={ref} className="owl"/>
   {!flight&&<button className="guideHit" aria-label="Talk to Nook" title="Talk to Nook" onClick={()=>{wake(true);replay?.()}}/>}
   {label&&<div className={'nookLine'+(speaking?' dialogue':'')} role="status"><b>Nook</b>{text}</div>}
 </div>
}

export function Host({index,line,serial,travelling}:{index:number,line?:string,serial:number,travelling:boolean}){
  const ref=useRef<HTMLSpanElement>(null)
  const play=useContext(Motion)
  const {voice,audio,captions,quiet,failed}=useAudio()
  const [replay,start]=useState(0)
  const [x,y,scale]=stop(index)
  const speaking=voice&&tracks[voice].speaker==='Anubhav'
  const cue=travelling?null:voice
  useEffect(()=>{
    const el=ref.current
    if(!el)return
    if(!play){
      el.style.backgroundImage='url(/loft/'+scenes[index].id+'-still.webp)'
      el.style.backgroundSize=''
      el.style.backgroundPosition=''
      return
    }
    if(travelling)return
    return perform(el,index,conversation(index,cue),()=>void audio.fx('keys'))
  },[index,play,replay,cue,serial,audio,travelling])
  const words=speaking?tracks[voice].text:!voice?(line||(index===0?'Hey, I’m Anubhav!':'')):''
  function greet(){
    const greetings:Cue[]=['hello','hello','hello','race','hello','goodbye']
    start(n=>n+1)
    audio.say(greetings[index])
  }
  return <div className="performer" inert={travelling} style={{left:x*100+'%',top:y*100+'%',width:27*scale+'%'}}>
    <span className="ground"/>
    <span ref={ref} className="sprite" style={{backgroundImage:'url(/loft/'+scenes[index].id+'-still.webp)'}}/>
    <button type="button" className="hostHit" title="Say hi to Anubhav" aria-label="Say hi to Anubhav" onClick={greet}/>
    {!travelling&&words&&(captions||failed||quiet)&&<span className={'speech'+(speaking?' spoken':'')} role="status">{speaking&&<b>Anubhav</b>}{words}</span>}
  </div>
}
