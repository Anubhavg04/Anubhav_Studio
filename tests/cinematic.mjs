import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {setTimeout as delay} from 'node:timers/promises'

import {monitor} from './listen.mjs'
import {align} from './mix.mjs'
let mix
await mkdir('delivery',{recursive:true})
await mkdir('.cache/qa',{recursive:true})
await mkdir('.cache/cine-frames',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const context=await browser.newContext({viewport:{width:1280,height:720}})
await context.addInitScript(monitor,true)
const p=await context.newPage()
p.setDefaultTimeout(12000)
const session=await context.newCDPSession(p)
const frames=[]
const tasks=[]
session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
 const name='cine-frames/'+String(frames.length).padStart(5,'0')+'.jpg'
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
 await click('nav a[href="'+path+'"]',1080)
 await p.locator('.world:not(.travelling)').waitFor()
 await delay(wait)
}

try{
 await p.goto('http://127.0.0.1:3100/')
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(2400)
 await session.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1280,maxHeight:720,everyNthFrame:2})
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
 await p.locator('.room-meet').waitFor()
 await enter('/projects',4050)
 for(let i=2;i<=3;i++)await click('.chooser .groupButtons button:nth-child('+i+')',1930)
 await enter('/lab',3870)
 const advance=()=>click('.caption .labActions .gold',1450)
 await advance()
 await advance()
 await click('.caption .groupButtons button:nth-child(2)',4240)
 await advance()
 await enter('/now',4510)
 await click('.lightHit',4020)
 await enter('/guestbook',9800)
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
await writeFile('.cache/cine-movie.txt',manifest+'\n')
await writeFile('.cache/sound.webm',Buffer.from(mix.data,'base64'))
await writeFile('.cache/qa/playback.json',JSON.stringify({offset,frames:frames.length,seconds:frames.at(-1).t-frames[0].t,events:mix.events.map(e=>({...e,at:e.at/1000-frames[0].t}))},null,2))
execFileSync(ffmpeg.path,['-loglevel','error','-f','concat','-safe','0','-i','.cache/cine-movie.txt',...align(true),'-map','0:v:0','-map','1:a:0','-vf','fps=24,format=yuv420p','-c:a','aac','-b:a','160k','-c:v','libx264','-threads','3','-crf','19','-preset','veryfast','-movflags','+faststart','-y','delivery/Anubhav-Studio-Living-World.mp4'],{windowsHide:true,stdio:'inherit'})

console.log('Captured',frames.length,'Chrome frames and',mix.events.length,'sound events')
