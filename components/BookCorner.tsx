'use client'
import {useEffect} from 'react'
import {Nook} from './Host'
import {useAudio} from './Audio'
import {Volume2} from 'lucide-react'
export function BookCorner(){
 const {audio}=useAudio()
 useEffect(()=>{
  audio.change()
  audio.fx('paper')
  audio.guide(['shelf'],360)
  return ()=>audio.change()
 },[audio])
 return <div className="corner">
   <div className="readingVolume" aria-hidden="true"><i/><i/><i/></div>
   <Nook index={6} replay={()=>audio.say('shelf')}/>
   <button className="softLink" onClick={()=>audio.say('shelf')}><Volume2/> Replay welcome</button>
 </div>
}
