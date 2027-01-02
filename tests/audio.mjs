import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {monitor} from './listen.mjs'

const manifest={...JSON.parse(await readFile('content/audio.json','utf8')),...JSON.parse(await readFile('content/score.json','utf8'))}
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:320,height:690},reducedMotion:'reduce'})
 await p.addInitScript(monitor,false)
 const base='http://127.0.0.1:3100'
 const files=[]
 p.on('request',r=>{if(r.url().includes('/audio/'))files.push(r.url())})
 for(const path of ['/about','/projects','/lab?demo=rag','/now','/reading','/guestbook','/']){
   await p.goto(base+path)
   await p.evaluate(()=>document.fonts.ready)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path)
 }
 assert.equal(files.length,0)
 await p.getByText('Enter with sound').click()
 await p.waitForFunction(()=>window.heard.level?.()>.015)
 await p.locator('.spokenStrip').waitFor()
 await p.locator('.guideHit').waitFor({state:'hidden'})
 await p.getByText('Skip greeting').click()
 await p.locator('.room-meet .spokenStrip').waitFor()
 assert.ok((await p.locator('.spokenStrip').textContent()).includes(manifest.tea.text))
 await p.locator('.guideHit').click()
 await p.locator('nav a[href="/"]').click()
 await p.locator('.hostHit').click()
 await p.waitForFunction(s=>document.querySelector('.spokenStrip')?.textContent.includes(s),manifest.hello.text)
 await p.locator('.sound').click()
 await p.getByRole('checkbox').uncheck()
 await p.getByText('Mute sound').click()
 await p.waitForTimeout(380)
 assert.equal(await p.evaluate(()=>window.heard.level()),0)
 await p.reload()
 await p.locator('.sound').click()
 assert.equal(await p.getByRole('checkbox').isChecked(),false)
 assert.equal(await p.evaluate(()=>window.heard.opened),0)
 const clips=await p.evaluate(async items=>{
   const decoder=new OfflineAudioContext(1,1,48000)
   const result=[]
   for(const [key,item] of Object.entries(items)){
     const response=await fetch(item.src)
     const buffer=await decoder.decodeAudioData(await response.arrayBuffer())
     const x=buffer.getChannelData(0)
     let peak=0,sum=0
     for(const sample of x){peak=Math.max(peak,Math.abs(sample));sum+=sample*sample}
     result.push({key,ms:Math.round(buffer.duration*1000),rms:Math.sqrt(sum/x.length),peak})
   }
   return result
 },manifest)
 for(const {key,ms,rms,peak} of clips){
   assert.ok(Math.abs(ms-manifest[key].ms)<100,key)
   assert.ok(peak>.05&&rms>.001,key)
 }
 await mkdir('.cache/qa',{recursive:true})
 await writeFile('.cache/qa/audio.json',JSON.stringify(clips,null,2))
 console.log(clips.length,'decodes, narrow layouts, no pre-activation downloads, skip, replay, mute, persisted captions and silent reload passed')
}finally{await browser.close()}
