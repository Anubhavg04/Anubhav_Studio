'use client'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {MessageCircle,X} from 'lucide-react'
import {useAudio} from './Audio'
const Ask=lazy(()=>import('./Ask'))

export function VisitorTools({path}:{path:string}){
 const {audio}=useAudio()
 const ref=useRef<HTMLDialogElement>(null)
 const [active,open]=useState(false)
 useEffect(()=>{ref.current?.close()},[path])
 return <>
  <button className="visitorButton askButton" aria-label="Ask Nook" title="Ask Nook" onClick={()=>{audio.cancel();open(true);ref.current?.showModal()}}><MessageCircle/><span>Ask Nook</span></button>
  <dialog className="visitorDialog ask" ref={ref} aria-label="Ask Nook" onClose={()=>open(false)}>
   <button className="round close" aria-label="Close" onClick={()=>ref.current?.close()}><X/></button>
   <Suspense fallback={<p role="status">Opening…</p>}>
    {active&&<Ask path={path} close={()=>ref.current?.close()}/>}
   </Suspense>
  </dialog>
 </>
}
