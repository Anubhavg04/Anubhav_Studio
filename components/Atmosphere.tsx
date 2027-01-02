'use client'
import {useContext,type CSSProperties} from 'react'
import {Motion,Light} from './Shell'
import {scenes} from '@/content/studio'

// Positions use the same 9.6 × 5.4 camera gate as the room plates, in sixtieths.
const lenses=[
 [266,342,319,92,230,200,1],[151,360,234,80,417,190,-1],
 [31,172,86,76,486,199,1],[21,149,80,73,61,214,-1],
 [336,526,410,75,520,202,-1],[34,246,115,80,61,206,1]
]
type Style=CSSProperties&Record<`--${string}`,string>
function Swift({left,right,altitude,index}:{left:number,right:number,altitude:number,index:number}){
 const y=altitude-26+index*9
 const span=right-left+52
 const route='M '+(left-24)+' '+y+' q '+(span*.28)+' -19 '+(span*.52)+' -5 t '+(span*.48)+' -12'
 return <g fill="#442739">
   <animateMotion path={route} dur="19s" begin={(-.35+index*.33)+'s'} keyPoints="0;1;1" keyTimes="0;0.28;1" calcMode="linear" repeatCount="indefinite" rotate="auto"/>
   <g transform={'scale('+(index===0?.79:index===1?.47:.57)+')'}>
    <path d="M-6 0L-7 -1.5 -1 -.6Q2 -2 3 -.3L5 0 2 .4Q.4 1.4 -4 .4L-7 1.6Z"/>
    <g className={'pinions bird'+index}>
     <path d="M-1 .5 Q-3 -5 -8 -6 Q-2 -6 1 -.3Z"/>
     <path d="M-1 -.1 Q2 -6 7 -7 Q3 -4 1 .5Z"/>
    </g>
   </g>
 </g>
}

export function Atmosphere({index,step}:{index:number,step:number}){
 const moving=useContext(Motion)
 const {night}=useContext(Light)
 const [left,right,x,y,px,py,direction]=lenses[index]
 const id=scenes[index].id
 const style:Style={'--sky':'url(/loft/'+id+'-sky.webp)','--city':'url(/loft/'+id+'-city.webp)','--leaves':'url(/loft/'+id+'-leaves.webp)',
   '--sun':x/5.76+'%','--altitude':y/3.24+'%'}
 return <div className="atmosphere" aria-hidden="true" style={style}>
   <div className="outside">
     {night&&<div className="moonWash"/>}
     <svg viewBox="0 0 576 324">
       {night&&Array.from({length:48},(_,k)=><circle key={k} className={'star s'+k%3} cx={left+(k*69.89)%(right-left)} cy={9+(k*11.17)%115} fill="#ffffe1" r={k%5?.46:.81}/>)}
       {moving&&!night&&[0,1,2].map(j=><Swift key={j} index={j} left={left} right={right} altitude={y}/>)}
     </svg>
     <div className="cloudBank"/>
   </div>
   {night&&<div className="distant"><svg viewBox="0 0 576 324">
     {Array.from({length:55},(_,k)=><rect key={k} x={left+8+(k*17)%(right-left)} y={105+(k*11)%113} width="1.5" height="2" rx=".25" className={'lamp s'+k%3} fill={k%4?'#ffca86':'#b8dfff'}/>)}
   </svg></div>}
   <div className="sunFall"/>
   {moving&&<>
    <div className="leafLight"/>
    <svg viewBox="0 0 576 324">
      <g transform={'translate('+px+' '+py+') scale('+direction+' 1)'}>
       <g className="frond">
        <path d="M0 0 Q2 -29 19 -54" fill="none" stroke="#264621" strokeWidth="1.15"/>
        <path d="M10 -39Q3 -61 24 -63Q24 -48 10 -39" fill="#647622"/>
        <path d="M10 -39Q12 -55 24 -63Q24 -48 10 -39" fill="#273f1d"/>
       </g>
       <g className="frond other">
        <path d="M0 0 Q-12 -35 -20 -39" fill="none" stroke="#21471e" strokeWidth="1"/>
        <path d="M-11 -25 Q-34 -31 -34 -48 Q-11 -42 -11 -25" fill="#1d512b"/>
        <path d="M-11 -25 Q-34 -31 -34 -48Z" fill="#477127"/>
       </g>
      </g>
    </svg>
    <div className="sunMotes">{[0,1,2,3,4,5,6,7].map(j=><i key={j} style={{left:(j*31%100)+'%',top:(j*43%100)+'%',animationDelay:-j*2.9+'s'}}/>)}</div>
   </>}
   {index===1&&<div className="steam"><i/><i/><i/></div>}
   {index===3&&<svg className="rackLight" key={step} viewBox="0 0 576 324">
     {Array.from({length:7},(_,i)=><g key={i} transform={'translate(526 '+(121+i*19.55)+')'}>
      <circle cy="0" r="1.25" fill="#a1dda7" style={{animationDelay:-i*.45+'s'}}/>
      <circle cx="8" r="1.3" fill="#ffd584" style={{animationDelay:-i*.84+'s'}}/>
     </g>)}
   </svg>}
   {index===4&&<div className="writingDesk"><i className="paperLeaf"/></div>}
 </div>
}
