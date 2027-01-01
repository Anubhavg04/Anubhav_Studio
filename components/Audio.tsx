'use client'
import {createContext,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {Volume2,VolumeX,X,Play} from 'lucide-react'
import manifest from '@/content/audio.json'

export type Cue=keyof typeof manifest
export const tracks=manifest
type State={consent:boolean,quiet:boolean,volume:number,voice:Cue|null,last:Cue|null,visiting:boolean,failed:boolean,captions:boolean}
const initial:State={consent:false,quiet:true,volume:.72,voice:null,last:null,visiting:false,failed:false,captions:true}
const storage='studio-listening-v3'
type Channel={source:AudioBufferSourceNode,level:GainNode}
class Mixer{
 private ctx?:AudioContext
 private output?:GainNode
 private cache=new Map<Cue,Promise<AudioBuffer>>()
 private effects=new Set<Channel>()
 private bed?:Channel
 private spoken?:Channel
 private timer?:ReturnType<typeof setTimeout>
 private serial=0
 private scene=0
 private welcomed=new Set<Cue>()
 private listeners=new Set<()=>void>()
 private state=initial
 private inside=false
 private active=true
 get=()=>this.state
 on=(listener:()=>void)=>{this.listeners.add(listener);return ()=>{this.listeners.delete(listener)}}
 private update(next:Partial<State>){
   this.state={...this.state,...next}
   for(const f of this.listeners)f()
 }
 load(){
  this.active=true
  try{
   const {volume,quiet,captions}=JSON.parse(localStorage.getItem(storage)||'{}')
   this.update({volume:typeof volume==='number'?Math.min(1,Math.max(.01,volume)):initial.volume,quiet:quiet!==false,captions:captions!==false})
  }catch{}
 }
 private save(){
  const {volume,quiet,captions}=this.state
  try{localStorage.setItem(storage,JSON.stringify({volume,quiet,captions}))}catch{}
 }
 private audible(){return this.active&&this.inside&&!document.hidden&&this.state.consent&&!this.state.quiet}
 private fade(ch?:Channel){
  if(!ch||!this.ctx)return
  const at=this.ctx.currentTime
  ch.level.gain.cancelScheduledValues(at)
  ch.level.gain.setTargetAtTime(0,at,.012)
  try{ch.source.stop(at+.06)}catch{}
 }
 private gain(){
  if(!this.ctx||!this.output)return
  this.output.gain.setTargetAtTime(this.audible()?this.state.volume:0,this.ctx.currentTime,.016)
 }
 private buffer(id:Cue){
   let saved=this.cache.get(id)
   if(!saved){
     const ctx=this.ctx!
     saved=fetch(manifest[id].src).then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b))
     this.cache.set(id,saved)
     saved.catch(()=>this.cache.delete(id))
   }
   return saved
 }
 private outputClip(buffer:AudioBuffer,id:Cue,loop=false){
   const ctx=this.ctx!,source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer
   source.loop=loop
   level.gain.value=manifest[id].gain
   source.connect(level).connect(this.output!)
   const channel={source,level}
   source.onended=()=>{source.disconnect();level.disconnect();this.effects.delete(channel)}
   source.start(ctx.currentTime+.055)
   return channel
 }
 private async ambience(){
   if(!this.audible()||this.bed||!this.ctx)return
   try{
    const b=await this.buffer('room')
    if(this.audible()&&!this.bed)this.bed=this.outputClip(b,'room',true)
   }catch{this.update({failed:true})}
 }
 enable(loud:boolean){
   this.update({consent:true,quiet:!loud,failed:false})
   this.save()
   if(!loud){this.gain();this.cancel();return}
   try{
     if(!this.ctx){
      this.ctx=new AudioContext()
      this.output=this.ctx.createGain()
      this.output.gain.value=0
      this.output.connect(this.ctx.destination)
     }
     void this.ctx.resume().catch(()=>this.update({failed:true}))
     this.gain()
     void this.ambience()
   }catch{this.update({failed:true,quiet:true})}
 }
 volume(n:number){this.update({volume:n});this.gain();this.save()}
 captions(value:boolean){this.update({captions:value});this.save()}
 async fx(id:Cue){
   const s=this.scene
   if(!this.audible()||!this.ctx)return
   try{
     const b=await this.buffer(id)
     if(s===this.scene&&this.audible())this.effects.add(this.outputClip(b,id))
   }catch{this.update({failed:true})}
 }
 cancel(){
   this.serial++
   clearTimeout(this.timer)
   this.fade(this.spoken);this.spoken=undefined
   if(this.state.voice||this.state.visiting)this.update({voice:null,visiting:false})
 }
 change(){
   this.scene++
   this.cancel()
   for(const ch of this.effects)this.fade(ch)
   this.effects.clear()
   this.update({last:null})
 }
 setRoom(inside:boolean){
   this.inside=inside
   this.gain()
   if(inside)void this.ambience()
   else{this.change();this.fade(this.bed);this.bed=undefined}
 }
 hide=()=>{this.gain();if(document.hidden){this.change();this.fade(this.bed);this.bed=undefined}else void this.ambience()}
 guide(ids:Cue[],delay:number){
   if(!this.welcomed.has(ids[0]))this.sequence(ids,undefined,delay,true)
 }
 sequence(ids:Cue[],done?:()=>void,delay=0,greeting=false){
   this.cancel()
   const turn=this.serial
   const valid=()=>this.active&&this.inside&&this.serial===turn&&!document.hidden
   const speak=async(i:number)=>{
     if(!valid())return
     const id=ids[i]
     if(!id){this.update({voice:null,visiting:false});done?.();return}
     let sample:AudioBuffer|undefined
     if(this.audible()&&this.ctx){
       try{
        sample=await Promise.race([this.buffer(id),new Promise<undefined>(resolve=>setTimeout(resolve,2200))])
        if(!sample&&valid())this.update({failed:true})
       }catch{if(valid())this.update({failed:true})}
     }
     if(!valid())return
     if(greeting)this.welcomed.add(id)
     this.update({voice:id,last:id})
     const advance=()=>{if(valid())this.timer=setTimeout(()=>void speak(i+1),150)}
     if(sample&&this.audible()&&this.ctx?.state==='running'){
       // The audio clock can stall under load while wall-clock timers keep running.
       // Only a finished source may hand the conversation to the next speaker.
       this.spoken=this.outputClip(sample,id)
       this.spoken.source.addEventListener('ended',advance,{once:true})
     }else{
       if(sample&&this.audible())this.update({failed:true})
       this.timer=setTimeout(advance,manifest[id].ms)
     }
     if(id==='call')void this.fx('door')
     if(id==='follow')void this.fx('wings')
   }
   if(ids.length>1)this.update({visiting:true})
   this.timer=setTimeout(()=>void speak(0),delay)
 }
 say(id:Cue){this.sequence([id])}
 close(){this.active=false;this.change();this.bed=undefined;this.cache.clear();void this.ctx?.close();this.ctx=undefined;this.output=undefined}
}
const SoundContext=createContext<Mixer|null>(null)
export function AudioProvider({inside,children}:{inside:boolean,children:React.ReactNode}){
 const [audio]=useState(()=>new Mixer())
 useEffect(()=>{
   audio.load()
   document.addEventListener('visibilitychange',audio.hide)
   return ()=>{document.removeEventListener('visibilitychange',audio.hide);audio.close()}
 },[audio])
 useEffect(()=>audio.setRoom(inside),[audio,inside])
 return <SoundContext.Provider value={audio}>{children}</SoundContext.Provider>
}
export function useAudio(){
 const audio=useContext(SoundContext)!
 const state=useSyncExternalStore(audio.on,audio.get,()=>initial)
 return {audio,...state,audible:state.consent&&!state.quiet}
}
export function SoundPanel(){
 const {audio,audible,volume,failed,captions,last}=useAudio()
 const ref=useRef<HTMLDialogElement>(null)
 return <>
   <button className="round sound" title="Sound and captions" aria-label="Sound and captions" onClick={()=>ref.current?.showModal()}>{audible?<Volume2/>:<VolumeX/>}</button>
   <dialog className="audioPanel" ref={ref} aria-labelledby="soundTitle">
     <button className="round close" aria-label="Close" onClick={()=>ref.current?.close()}><X/></button>
     <h2 id="soundTitle">Sound and captions</h2>
     <p>The voices and room sounds play from this device. Each new visit starts silently.</p>
     <button className="gold" onClick={()=>{audio.enable(!audible);if(!audible)void audio.fx('bell')}}>{audible?<VolumeX/>:<Volume2/>}{audible?'Mute sound':'Enable sound'}</button>
     <label>Volume · {Math.round(volume*100)}%<input type="range" min="1" max="100" value={Math.round(volume*100)} onChange={e=>audio.volume(Number(e.target.value)/100)}/></label>
     <label><input type="checkbox" checked={captions} onChange={e=>audio.captions(e.target.checked)}/> Show dialogue captions</label>
     {last&&<button className="textLink" onClick={()=>{ref.current?.close();audio.say(last)}}><Play/>Replay last line</button>}
     {failed&&<p role="status">A sound could not play. Captions are still available.</p>}
   </dialog>
   {failed&&<span role="status" className="audioNotice">Some audio unavailable</span>}
 </>
}
