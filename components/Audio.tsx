'use client'
import {createContext,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {Volume2,VolumeX,X,Play} from 'lucide-react'
import manifest from '@/content/audio.json'
import score from '@/content/score.json'

export const tracks={...manifest,...score}
export type Cue=keyof typeof tracks
type Bus='music'|'ambience'|'dialogue'
type Levels=Record<Bus,number>
type State={consent:boolean,quiet:boolean,volume:number,levels:Levels,voice:Cue|null,last:Cue|null,visiting:boolean,failed:boolean,captions:boolean}
const initial:State={consent:false,quiet:true,volume:.72,levels:{music:.78,ambience:.68,dialogue:1},voice:null,last:null,visiting:false,failed:false,captions:true}
const storage='studio-listening-v3'
const clamp=(n:unknown,d:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(n,1)):d
type Channel={source:AudioBufferSourceNode,level:GainNode}
class Mixer{
 private ctx?:AudioContext
 private output?:GainNode
 private buses?:Record<Bus,GainNode>
 private cache=new Map<Cue,Promise<AudioBuffer>>()
 private effects=new Map<Cue,Channel>()
 private bed?:Channel
 private song?:Channel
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
   const {volume,quiet,captions,levels}=JSON.parse(localStorage.getItem(storage)||'{}')
   const {music,ambience,dialogue}=initial.levels
   this.update({volume:Math.max(.01,clamp(volume,initial.volume)),quiet:quiet!==false,captions:captions!==false,
    levels:{music:clamp(levels?.music,music),ambience:clamp(levels?.ambience,ambience),dialogue:clamp(levels?.dialogue,dialogue)}})
  }catch{}
 }
 private save(){
  const {volume,quiet,captions,levels}=this.state
  try{localStorage.setItem(storage,JSON.stringify({volume,quiet,captions,levels}))}catch{}
 }
 private audible(){return this.active&&!document.hidden&&this.state.consent&&!this.state.quiet}
 private fade(ch?:Channel){
  if(!ch||!this.ctx)return
  const at=this.ctx.currentTime
  const voice=ch===this.spoken
  ch.level.gain.cancelScheduledValues(at)
  ch.level.gain.setTargetAtTime(0,at,voice ? .009 : .032)
  try{ch.source.stop(at+(voice ? .05 : .16))}catch{}
 }
 private mix(){
  if(!this.ctx||!this.buses||!this.output)return
  const at=this.ctx.currentTime,{levels,voice}=this.state
  const speaking=!!voice&&levels.dialogue>0
  const glide=(node:GainNode,target:number,time:number)=>{
    // Preserve the instantaneous level if a second gesture interrupts a ramp.
    const current=node.gain.value
    node.gain.cancelScheduledValues(at)
    node.gain.setValueAtTime(current,at)
    node.gain.setTargetAtTime(target,at,time)
  }
  glide(this.output,this.audible()?this.state.volume:0,.015)
  glide(this.buses.music,levels.music*(speaking ? .29:1),speaking ? .055:.32)
  glide(this.buses.ambience,this.inside?levels.ambience*(speaking ? .49:1):0,.105)
  glide(this.buses.dialogue,levels.dialogue,.016)
 }
 private buffer(id:Cue){
   let saved=this.cache.get(id)
   if(!saved){
     const ctx=this.ctx!
     saved=fetch(tracks[id].src).then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b))
     this.cache.set(id,saved)
     saved.catch(()=>{if(this.cache.get(id)===saved)this.cache.delete(id)})
   }
   return saved
 }
 private outputClip(buffer:AudioBuffer,id:Cue,bus:Bus,loop=false){
   const ctx=this.ctx!,source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer
   source.loop=loop
   if(id==='theme'){
     // The master has one second of cyclic padding on each side, outside these points.
     source.loopStart=1
     source.loopEnd=33
   }
   level.gain.value=loop?0:tracks[id].gain
   if(loop)level.gain.setTargetAtTime(tracks[id].gain,ctx.currentTime+.055,.19)
   source.connect(level).connect(this.buses![bus])
   const channel={source,level}
   source.onended=()=>{
    source.disconnect()
    level.disconnect()
    if(this.effects.get(id)===channel)this.effects.delete(id)
    if(this.spoken===channel)this.spoken=undefined
   }
   source.start(ctx.currentTime+.055,source.loopStart)
   return channel
 }
 private async loop(id:'theme'|'room'){
   const ctx=this.ctx
   if(!ctx||!this.audible()||(id==='theme'?this.song:this.bed||!this.inside))return
   try{
    const b=await this.buffer(id)
    if(this.ctx!==ctx||!this.audible())return
    if(id==='theme'&&!this.song)this.song=this.outputClip(b,id,'music',true)
    if(id==='room'&&this.inside&&!this.bed)this.bed=this.outputClip(b,id,'ambience',true)
   }catch{if(this.ctx===ctx)this.update({failed:true})}
 }
 private resume(){
   if(!this.ctx||!this.audible())return
   void this.ctx.resume().catch(()=>this.update({failed:true}))
   this.mix()
   void this.loop('theme')
   void this.loop('room')
 }
 enable(loud:boolean){
   this.update({consent:true,quiet:!loud,failed:false})
   this.save()
   if(!loud){this.change();this.mix();return}
   try{
     if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
      const master=this.output=ctx.createGain()
      master.gain.value=0
      master.connect(ctx.destination)
      this.buses={music:ctx.createGain(),ambience:ctx.createGain(),dialogue:ctx.createGain()}
      for(const node of Object.values(this.buses))node.connect(master)
     }
     this.resume()
   }catch{this.update({failed:true,quiet:true})}
 }
 volume(n:number){this.update({volume:n});this.mix();this.save()}
 level(bus:Bus,n:number){this.update({levels:{...this.state.levels,[bus]:n}});this.mix();this.save()}
 captions(value:boolean){this.update({captions:value});this.save()}
 async fx(id:Cue){
   const s=this.scene
   if(!this.audible()||!this.inside||!this.ctx||!this.state.levels.ambience||this.effects.has(id))return
   try{
     const b=await this.buffer(id)
     if(s===this.scene&&this.audible()&&!this.effects.has(id))this.effects.set(id,this.outputClip(b,id,'ambience'))
   }catch{if(s===this.scene)this.update({failed:true})}
 }
 cancel(){
   this.serial++
   clearTimeout(this.timer)
   this.fade(this.spoken);this.spoken=undefined
   if(this.state.voice||this.state.visiting)this.update({voice:null,visiting:false})
   this.mix()
 }
 change(){
   this.scene++
   this.cancel()
   for(const ch of this.effects.values())this.fade(ch)
   this.effects.clear()
   this.update({last:null})
 }
 setRoom(inside:boolean){
   this.inside=inside
   this.mix()
   if(inside)void this.loop('room')
   else this.change()
 }
 hide=()=>{
   if(document.hidden){
     this.change()
     if(this.ctx)void this.ctx.suspend().catch(()=>{})
   }else this.resume()
 }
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
     if(!id){this.update({voice:null,visiting:false});this.mix();done?.();return}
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
     this.mix()
     const advance=()=>{if(valid())this.timer=setTimeout(()=>void speak(i+1),id==='call'?290:150)}
     if(sample&&this.audible()&&this.ctx?.state==='running'){
       // The audio clock can stall under load while wall-clock timers keep running.
       // Only a finished source may hand the conversation to the next speaker.
       this.spoken=this.outputClip(sample,id,'dialogue')
       this.spoken.source.addEventListener('ended',advance,{once:true})
     }else{
       if(sample&&this.audible())this.update({failed:true})
       this.timer=setTimeout(advance,tracks[id].ms)
     }
     if(id==='call')void this.fx('door')
     if(id==='follow')void this.fx('wings')
   }
   if(ids.length>1)this.update({visiting:true})
   this.timer=setTimeout(()=>void speak(0),delay)
 }
 say(id:Cue){this.sequence([id])}
 close(){this.active=false;this.change();this.bed=undefined;this.song=undefined;this.buses=undefined;this.cache.clear();void this.ctx?.close();this.ctx=undefined;this.output=undefined}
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
 return {audio,...state,captions:state.captions||!state.levels.dialogue,audible:state.consent&&!state.quiet}
}
export function SoundPanel({tour}:{tour:boolean}){
 const {audio,audible,volume,levels,failed,captions,last,consent}=useAudio()
 const ref=useRef<HTMLDialogElement>(null)
 if(!tour&&!consent)return null
 return <>
   <button className="round sound" title="Sound and captions" aria-label="Sound and captions" onClick={()=>ref.current?.showModal()}>{audible?<Volume2/>:<VolumeX/>}</button>
   <dialog className="audioPanel" ref={ref} aria-labelledby="soundTitle">
     <button className="round close" aria-label="Close" onClick={()=>ref.current?.close()}><X/></button>
     <h2 id="soundTitle">Sound and captions</h2>
     <p>Music follows you through the studio. It softens while Anubhav or Nook speaks.</p>
     <button className="gold" onClick={()=>{audio.enable(!audible);if(!audible)void audio.fx('bell')}}>{audible?<VolumeX/>:<Volume2/>}{audible?'Mute sound':'Enable sound'}</button>
     <label>Master volume · {Math.round(volume*100)}%<input aria-label="Master volume" type="range" min="1" max="100" value={Math.round(volume*100)} onChange={e=>audio.volume(Number(e.target.value)/100)}/></label>
     {(['music','ambience','dialogue'] as const).map(bus=><label key={bus}>
       {{music:'Music',ambience:'Ambience & effects',dialogue:'Dialogue'}[bus]} · {Math.round(levels[bus]*100)}%
       <input aria-label={{music:'Music',ambience:'Ambience and effects',dialogue:'Dialogue'}[bus]} type="range" min="0" max="100" value={Math.round(levels[bus]*100)} onChange={e=>audio.level(bus,Number(e.target.value)/100)}/>
     </label>)}
     <label><input type="checkbox" disabled={!levels.dialogue} checked={captions} onChange={e=>audio.captions(e.target.checked)}/> Show dialogue captions</label>
     {last&&<button className="textLink" onClick={()=>{ref.current?.close();audio.say(last)}}><Play/>Replay last line</button>}
     {failed&&<p role="status">A sound could not play. Captions are still available.</p>}
   </dialog>
   {failed&&<span role="status" className="audioNotice">Some audio unavailable</span>}
 </>
}
