import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {monitor} from './listen.mjs'
import {mkdir} from 'node:fs/promises'

const base='http://127.0.0.1:3100'
const out='.cache/qa/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(13000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(monitor,false)
 await p.addInitScript(()=>{
   const wires=new WeakMap()
   const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(target,...args){
     wires.set(this,target)
     return connect.call(this,target,...args)
   }
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.loop&&this.buffer.duration>33&&this.loopEnd===33){
       const bus=wires.get(wires.get(this))
       window.music={bus,source:this,at:args[0],offset:args[1]}
       const a=this.context.createAnalyser()
       bus.connect(a)
       const samples=new Float32Array(a.fftSize)
       window.wrap=[]
       const probe=()=>{
         const t=this.context.currentTime-args[0]
         if(t>=31.75){
           a.getFloatTimeDomainData(samples)
           window.wrap.push([t,Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)])
         }
         if(t<32.25)requestAnimationFrame(probe)
       }
       probe()
     }
     return start.apply(this,args)
   }
 })
 const shot=async id=>p.screenshot({path:out+'cine-'+id+'.jpg',quality:90})
 await p.goto(base)
 await p.waitForTimeout(750)
 assert.equal(await p.evaluate(()=>window.heard.opened),0)
 await p.locator('.entry .gold').click()
 await p.waitForFunction(()=>window.music?.bus.gain.value>0&&window.music.bus.gain.value<.26&&document.querySelector('.speech.spoken'))
 await p.locator('.hinge').waitFor()
 await p.waitForTimeout(900)
 await shot('open')
 const guide=await p.locator('.world .owl').elementHandle()
 await p.getByText('Skip greeting').click()
 await p.locator('.travelling').waitFor()
 const crossing=await p.evaluate(owl=>{
   const title=document.querySelector('.caption')
   return {sameGuide:owl===document.querySelector('.flight .owl'),hidden:getComputedStyle(title).visibility,inert:title.inert}
 },guide)
 assert.deepEqual(crossing,{sameGuide:true,hidden:'hidden',inert:true})
 await p.keyboard.press('ArrowRight')
 await p.waitForURL(base+'/projects')
 await p.locator('.room-desk .nookLine').waitFor()
 await p.waitForTimeout(500)
 assert.ok(await p.evaluate(owl=>owl===document.querySelector('.room-desk .owl'),guide))
 assert.ok(await p.locator('.room-desk .caption').isVisible())
 await shot('projects')
 await p.locator('.display').click()
 await p.locator('.back').waitFor()
 await p.locator('.workLink').click()
 await p.locator('.display').waitFor()
 await p.locator('.readingLink').click()
 await p.locator('.readingVolume').waitFor()
 await p.waitForTimeout(1200)
 await shot('reading')
 await p.locator('.overviewLink').click()
 await p.waitForURL(base+'/overview')
 await p.waitForFunction(()=>window.music?.bus.gain.value>.75)
 await p.locator('.sound').click()
 const slider=name=>p.getByRole('slider',{name})
 await slider('Music').fill('30')
 await slider('Dialogue').fill('0')
 await slider('Ambience and effects').fill('0')
 await p.waitForFunction(()=>Math.abs(window.music.bus.gain.value-.30)<.02)
 assert.equal(await p.getByRole('checkbox').isDisabled(),true)
 await slider('Music').fill('78')
 await slider('Dialogue').fill('100')
 await slider('Ambience and effects').fill('68')
 await p.keyboard.press('Escape')
 await p.locator('.overviewLink').click()
 await p.locator('.room-welcome').waitFor()
 await p.locator('.lightHit').click()
 const settle=async id=>{
   await p.locator('.world.room-'+id+':not(.travelling) .nightPlate').waitFor()
   await p.waitForTimeout(950)
   await shot(id+'-night')
 }
 await settle('welcome')
 for(const [path,id] of [['about','meet'],['projects','desk'],['lab','lab'],['now','think']]){
   await p.locator('nav a[href="/'+path+'"]').click()
   await settle(id)
 }
 let accept=false
 await p.route('**/api/notes',r=>r.request().method()==='GET'?r.fulfill({json:{entries:[]}}):r.fulfill({status:accept?202:503,json:accept?{pending:true}:{error:'Test refusal'}}))
 await p.locator('nav a[href="/guestbook"]').click()
 await settle('bye')
 await p.locator('.guest .gold').click()
 await p.getByLabel('Display name').fill('Review')
 await p.getByLabel('Message',{exact:true}).fill('Isolated example')
 const submit=()=>p.getByText('Submit note').click()
 await submit()
 await p.getByText('Test refusal').waitFor()
 assert.equal(await p.locator('.freshInk').count(),0)
 accept=true
 await submit()
 await p.locator('.freshInk').waitFor()
 await p.waitForTimeout(1300)
 await shot('signed')
 await p.waitForFunction(()=>window.wrap?.at(-1)?.[0]>32.22,null,{timeout:40000})
 const result=await p.evaluate(()=>({
   opened:window.heard.opened,songs:window.heard.events.filter(x=>x.loop&&x.duration>33&&x.duration<35).length,
   roomLoops:window.heard.events.filter(x=>x.loop&&x.duration<33).length,
   loop:[window.music.source.loopStart,window.music.source.loopEnd,window.music.offset],
   frames:window.wrap.length,minRms:Math.min(...window.wrap.map(x=>x[1])),
   clock:window.music.source.context.currentTime-window.music.at
 }))
 console.log(result)
 assert.deepEqual(result.loop,[1,33,1])
 assert.equal(result.songs,1)
 assert.equal(result.opened,1)
 assert.equal(result.roomLoops,1)
 assert.ok(result.frames>=3&&result.minRms>.00001)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
