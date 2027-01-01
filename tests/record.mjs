import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {setTimeout as delay} from 'node:timers/promises'

import {monitor} from './listen.mjs'
import {align} from './mix.mjs'
let mix
await mkdir('.cache/qa',{recursive:true})
await mkdir('.cache/v31screen',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const context=await browser.newContext({viewport:{width:1280,height:800}})
await context.addInitScript(monitor,true)
const p=await context.newPage()
p.setDefaultTimeout(12000)
const session=await context.newCDPSession(p)
const frames=[]
const tasks=[]
session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
 const name='v31screen/'+String(frames.length).padStart(5,'0')+'.jpg'
 tasks.push(writeFile('.cache/'+name,Buffer.from(data,'base64')))
 frames.push({name,t:metadata.timestamp})
 session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
})
const click=async (selector,wait=1500)=>{
 const target=p.locator(selector).first()
 await target.hover()
 await delay(150)
 await target.click()
 await delay(wait)
}
const enter=async (path,wait=1900)=>{
 await click('nav a[href="'+path+'"]',1850)
 await p.locator('.world:not(.travelling)').waitFor()
 await delay(wait)
}
const close=async()=>{await p.keyboard.press('Escape');await delay(760)}
try{
 await p.goto('http://127.0.0.1:3100/')
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(2400)
 await session.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1280,maxHeight:800,everyNthFrame:2})
 await delay(780)
 await click('.entry .gold',500)
 await p.waitForURL('**/about',{timeout:24000})
 await p.locator('.room-meet .nookLine.dialogue').waitFor()
 await delay(3710)
 await click('.coffeeHit',850)
 await click('.tea .gold',960)
 await click('.libraryHit',4650)
 await click('.shelfFilter button:last-child',1220)
 await click('.reading aside>a',550)
 await click('.askButton',700)
 await p.getByLabel('Ask a question').fill('Show me a Java project')
 await click('.askBody form button',2050)
 await close()
 await p.locator('.room-meet').waitFor()
 await enter('/projects',4300)
 await click('.display',1400)
 for(let i=2;i<=5;i++)await click('.pathDemo button:nth-child('+i+')',800)
 await click('.back',500)
 for(let i=2;i<=3;i++)await click('.chooser .groupButtons button:nth-child('+i+')',1200)
 await enter('/lab',4510)
 const advance=(ms=1040)=>click('.caption .labActions .gold',ms)
 await advance()
 await click('.caption .groupButtons button:nth-child(2)',5200)
 await advance()
 await advance(1570)
 await advance()
 await click('.caption .groupButtons button:nth-child(6)',4800)
 for(let i=1;i<=6;i++)await advance(i===5?4650:i===6?2300:1360)
 await click('.challengeStart',1100)
 const option=async(label,ms=830)=>{
   await p.locator('dialog[open]').getByRole('button',{name:label,exact:true}).click()
   await delay(ms)
 }
 await option('Commit A')
 await option('Attempt B',1410)
 await option('Optimistic locking')
 await option('Commit A')
 await option('Attempt B',1230)
 await option('Retry B',1320)
 await option('ResolveDesk')
 await option('P1 Refunds are available within 14 days of purchase.')
 await option('Citation supports it',1410)
 await option('Algorithms')
 await option('Work from both ends',1260)
 await close()
 await enter('/now',3400)
 await click('.noteHit',1850)
 await close()
 await click('.lightHit',1000)
 await click('.lightHit',500)
 await enter('/guestbook',9150)
 await click('.objectBook .spot',1550)
 await close()
 await delay(920)
 mix=await p.evaluate(()=>window.heard.finish())
 await session.send('Page.stopScreencast')
 await Promise.all(tasks)
}finally{await browser.close()}
if(frames.length<10)throw Error('Insufficient screen frames')
// JPEG encoding may finish out of order. Use presentation time for both tracks.
frames.sort((a,b)=>a.t-b.t)
const last=frames.at(-1).t
const timeline=frames.filter(({t},i)=>t!==frames[i+1]?.t)
const manifest=timeline.map(({name,t},i)=>"file '"+name+"'\nduration "+((timeline[i+1]?.t??last+.3)-t).toFixed(6)).join('\n')
const offset=mix.start-frames[0].t
await writeFile('.cache/v31movie.txt',manifest+'\n')
await writeFile('.cache/sound.webm',Buffer.from(mix.data,'base64'))
await writeFile('.cache/qa/playback.json',JSON.stringify({offset,frames:frames.length,seconds:frames.at(-1).t-frames[0].t,events:mix.events.map(e=>({...e,at:e.at/1000-frames[0].t}))},null,2))
execFileSync(ffmpeg.path,['-loglevel','error','-f','concat','-safe','0','-i','.cache/v31movie.txt',...align(),'-map','0:v:0','-map','1:a:0','-vf','fps=24,format=yuv420p','-c:a','aac','-b:a','128k','-c:v','libx264','-threads','3','-crf','19','-preset','veryfast','-movflags','+faststart','-y','.cache/qa/studio.mp4'],{windowsHide:true,stdio:'inherit'})
await import('./check-recording.mjs')
console.log('Captured',frames.length,'Chrome frames and',mix.events.length,'sound events')
