'use client'
import {useState,useEffect,useRef,useCallback,type FormEvent} from 'react'
import { BookOpen,PenLine,Users,X } from 'lucide-react'
import Link from 'next/link'
import {useAudio} from './Audio'

const key='studio-visitor-v1'
type Stats={total:number,active:number,preview:boolean}
type Note={name:string,message:string,id:string}
function post(path:string,body:object){
  return fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
}
function Close(){return <form method="dialog"><button className="round close" aria-label="Close"><X/></button></form>}

export function Presence(){
  const [stats,set]=useState<Stats|null>(),[enabled,enable]=useState(false),[error,warn]=useState('')
  const modal=useRef<HTMLDialogElement>(null)
  const update=useCallback(async()=>{
    if(document.hidden)return
    try{
      const id=localStorage.getItem(key)
      enable(!!id)
      const r=id?await post('visits',{id,consent:true}):await fetch('/api/visits')
      let body=await r.json()
      if(body.ignored)body=await (await fetch('/api/visits')).json()
      if(!r.ok||typeof body.active!=='number'||typeof body.total!=='number')throw Error()
      set(body)
    }catch{set(null)}
  },[])
  useEffect(()=>{
    const run=()=>{void update()}
    const timer=setInterval(run,30000)
    document.addEventListener('visibilitychange',run)
    window.addEventListener('storage',run)
    const first=setTimeout(run,30)
    return ()=>{clearTimeout(first);clearInterval(timer);document.removeEventListener('visibilitychange',run);window.removeEventListener('storage',run)}
  },[update])
  async function consent(){
    warn('')
    try{
      const id=localStorage.getItem(key)
      if(id){
        localStorage.removeItem(key)
        enable(false)
        if(!(await post('visits',{id,forget:true})).ok)throw Error()
      }else localStorage.setItem(key,crypto.randomUUID())
      await update()
    }catch{warn('Could not finish the request. Check browser storage and your connection.')}
  }
  return <div className="presence">
    <button className="counts" aria-label="Visitor stats" onClick={()=>{modal.current?.showModal();void update()}}>
      <Users/><span>{stats?<><strong>{stats.total} {stats.total===1?'browser':'browsers'}</strong> · {stats.active} active
      <small>{stats.preview?'Preview · opt-in':'Opted in'} · last 90s</small></>:stats===null?'Stats unavailable':'Checking visitors…'}</span>
    </button>
    <dialog ref={modal} aria-labelledby="visitors"><Close/><h2 id="visitors">Studio visitors</h2>
      {stats?<><p>{stats.preview?'Local / preview counts':'Opted-in browsers'}</p>
        <p><strong>{stats.total}</strong> unique browsers<br/><strong>{stats.active}</strong> active in the last 90 seconds</p>
        <p>Counts use a random ID saved in this browser with your permission. IDs expire from the count after a year of inactivity. Clearing storage can count you again.</p>
      </>:<p>{stats===null?'Statistics unavailable.':'Checking counts…'}</p>}
      <p><Link href="/privacy">Privacy and retention</Link></p>
      {(enabled||stats)&&<button className="btn primary small" onClick={consent}>{enabled?'Stop counting and remove my ID':'Count this browser'}</button>}
      {stats===null&&<button className="textLink" onClick={()=>update()}>Retry</button>}
      <span role="status">{error}</span>
    </dialog>
  </div>
}

export function Guestbook({sign,ready}:{sign:React.Ref<HTMLButtonElement>,ready:(value:boolean)=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const {audio}=useAudio()
  const [signature,signing]=useState(0)
  const [entries,set]=useState<Note[]|null>(),[sending,busy]=useState(false),[message,say]=useState(''),[read,view]=useState(false)
  const load=useCallback(async()=>{
    try{
      const r=await fetch('/api/notes')
      if(!r.ok)throw Error()
      set((await r.json()).entries)
      ready(true)
    }catch{set(null);ready(false)}
  },[ready])
  useEffect(()=>{const first=setTimeout(load,0);return ()=>clearTimeout(first)},[load])
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=event.currentTarget
    busy(true)
    signing(0);say('Submitting…')
    try{
      const res=await post('notes',Object.fromEntries(new FormData(form)))
      const data=await res.json()
      if(res.status===202&&data.pending===true){signing(n=>n+1);void audio.fx('paper');say('Thank you! Your note is waiting for review.');form.reset()}
      else say(data.error||'Please try again later.')
    }catch{say('Connection interrupted. Please try again.')}
    finally{busy(false)}
  }
  function open(list:boolean){
    signing(0)
    audio.cancel()
    void audio.fx('paper')
    say('')
    view(list)
    if(list)void load()
    modal.current?.showModal()
  }
  return <div className="guest">
    {entries===null?<><p className="note">The guestbook is unavailable. You can still reach me by email.</p><button className="textLink" onClick={load}>Retry</button></>:<>
      <button ref={sign} className="gold" disabled={!entries} onClick={()=>open(false)}><PenLine/>{entries?'Sign the guestbook':'Opening guestbook…'}</button>
      <button className="softLink" disabled={!entries} onClick={()=>open(true)}><BookOpen/>Read entries</button>
    </>}
    <dialog className="ledger" ref={modal} aria-labelledby="book"><Close/><h2 id="book">{read?'Studio notes':'Leave a note'}</h2>
    {read?<>{entries?.length?entries.map(note=><article key={note.id}><strong>{note.name}</strong><p>{note.message}</p></article>):<p>{entries?'No approved notes yet.':'Entries unavailable.'}</p>}</>:
      <form onSubmit={submit}>
        <p>Approved notes and display names are public. Leave out personal details and links. <Link href="/privacy">Privacy</Link></p>
        <label>Display name<input required name="name" maxLength={40} autoComplete="off"/></label>
        <label>Message<textarea name="message" required maxLength={300} minLength={3}/></label>
        <input className="trap" aria-hidden="true" tabIndex={-1} name="website" autoComplete="off"/>
        <div className="formBottom"><small>Up to 300 characters</small><button className="btn primary small" disabled={sending}>Submit note</button></div>
        <div className="feedback" role="status">{message}</div>
        {signature>0&&<svg key={signature} className="freshInk" aria-hidden="true" viewBox="0 0 174 32" fill="none">
          <path d="M4 24Q14 25 26 11C46 -10 30 27 23 27C17 26 39 11 39 19S41 31 51 14Q50 27 57 22T66 18Q64 26 73 20T88 19Q86 27 100 18C115 7 104 25 117 20S139 22 163 12M45 29Q101 24 166 25" pathLength="1"/>
        </svg>}
      </form>}
    </dialog>
  </div>
}
