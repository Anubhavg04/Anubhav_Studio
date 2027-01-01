import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
await mkdir('.cache/qa',{recursive:true})
const cues=JSON.parse(await readFile('content/audio.json','utf8'))
const base='http://127.0.0.1:3100'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1024,height:730}})
 await p.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start
  window.samples=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   window.testClock=this.context
   window.samples.push({duration:this.buffer.duration,at:args[0]})
   return start.apply(this,args)
  }
 })
 await p.goto(base)
 await p.getByText('Enter with sound').click()
 const host=p.locator('.speech.spoken')
 await host.waitFor()
 await p.evaluate(()=>window.testClock.suspend())
 await p.waitForTimeout(cues.hello.ms+700)
 assert.ok((await host.textContent()).includes(cues.hello.text))
 await p.evaluate(()=>window.testClock.resume())
 await p.waitForFunction(s=>document.querySelector('.speech.spoken')?.textContent.includes(s),cues.call.text)
 const samples=await p.evaluate(()=>window.samples)
 const find=id=>samples.find(e=>Math.abs(e.duration-cues[id].ms/1000)<.01)
 const first=find('hello'),second=find('call')
 assert.ok(second.at>=first.at+first.duration)
 await p.locator('nav a[href="/lab"]').click()
 await p.locator('.room-lab:not(.travelling)').waitFor()
 await p.waitForTimeout(4100)
 assert.equal(await p.evaluate(d=>window.samples.some(s=>Math.abs(s.duration-d)<.01),cues.follow.ms/1000),false)
 assert.equal(new URL(p.url()).pathname,'/lab')
 await p.locator('.resumeLink').click()
 await p.waitForURL(/\/overview(#resume)?$/)
 await p.getByText('Print overview').waitFor()
 await writeFile('.cache/qa/speech.json',JSON.stringify({suspendedMs:cues.hello.ms+700,first,second,staleVoiceCancelled:true,headerResume:true},null,2))
 console.log('Audio suspension, non-overlap, navigation cancellation and resume link passed')
}finally{await browser.close()}
