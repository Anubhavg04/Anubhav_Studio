import {useEffect,useLayoutEffect,useRef} from 'react'
import {scenes} from '@/content/studio'

const controls='dialog,form,input,textarea,select,button,a,summary,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="slider"],[role="textbox"],[role="tab"],[role="listbox"],[role="menu"]'
function interactive(target:EventTarget|null){
 return target instanceof Element&&!!target.closest(controls)
}
function scrollable(target:EventTarget|null,horizontal:boolean){
 for(let el=target instanceof Element?target:null;el;el=el.parentElement){
  const style=getComputedStyle(el)
  if(/auto|scroll/.test(horizontal?style.overflowX:style.overflowY)
    &&(horizontal?el.scrollWidth-el.clientWidth:el.scrollHeight-el.clientHeight)>1)return true
 }
 return false
}

export function useSceneNavigation(index:number,travelling:boolean){
 const viewport=useRef<HTMLDivElement>(null)
 const wheel=useRef({last:-Infinity,total:0,locked:false})
 useLayoutEffect(()=>{viewport.current?.scrollTo(0,0)},[index])
 useEffect(()=>{
   const area=viewport.current
   if(!area)return
   const blocked=(e:KeyboardEvent|WheelEvent)=>e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
     document.hidden||!!document.querySelector('dialog[open],[aria-modal="true"]')||interactive(e.target)
   function step(delta:number){
     if(travelling||location.pathname!==scenes[index].url)return
     const next=(index+delta+scenes.length)%scenes.length
     window.history.pushState(null,'',scenes[next].url)
   }
   function key(e:KeyboardEvent){
     if(e.repeat||e.isComposing||blocked(e)||interactive(document.activeElement))return
     if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
     e.preventDefault()
     step(e.key==='ArrowRight'?1:-1)
   }
   const turn=(e:WheelEvent)=>{
     const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)
     if(blocked(e)||scrollable(e.target,horizontal)||area.scrollHeight>area.clientHeight+1)return
     const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?18:e.deltaMode===2?area.clientHeight:1)
     if(!delta)return
     const state=wheel.current
     const now=performance.now()
     if(now-state.last>220){state.total=0;state.locked=false}
     state.last=now
     if(travelling){state.locked=true;return}
     if(state.locked)return
     if(state.total*delta<0)state.total=0
     state.total+=delta
     if(Math.abs(state.total)<68)return
     state.locked=true
     if(e.cancelable)e.preventDefault()
     step(Math.sign(state.total))
   }
   window.addEventListener('keydown',key)
   area.addEventListener('wheel',turn,{passive:false})
   return ()=>{window.removeEventListener('keydown',key);area.removeEventListener('wheel',turn)}
 },[index,travelling])
 return viewport
}
