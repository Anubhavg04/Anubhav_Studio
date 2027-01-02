import {chromium} from '@playwright/test'
import {writeFile,mkdir} from 'node:fs/promises'
import os from 'node:os'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'})
 const cdp=await browser.newBrowserCDPSession()
 const {gpu}=await cdp.send('SystemInfo.getInfo')
 const renderer=gpu.auxAttributes.glRenderer || gpu.devices[0].deviceString
 await p.goto('http://127.0.0.1:3100/')
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(1200)
 const bytes=()=>p.evaluate(()=>performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0))
 const cold=await bytes()
 await p.evaluate(()=>{
  let last=performance.now()
  window.intervals=[]
  function frame(t){
   if(t>last)window.intervals.push(t-last)
   last=t
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 })
 const times=[]
 for(const path of ['/about','/projects','/lab','/now','/guestbook']){
  const start=Date.now()
  await p.keyboard.press('ArrowRight')
  await p.locator('.world:not(.travelling) nav a[aria-current][href="'+path+'"]').waitFor({timeout:6500})
  times.push(Date.now()-start)
  await p.waitForTimeout(750)
 }
 const intervals=await p.evaluate(()=>window.intervals)
 intervals.sort((a,b)=>a-b)
 const report={renderer,cpu:os.cpus()[0].model,chrome:browser.version(),cold,total:await bytes(),times,
  averageTransitionMs:Math.round(times.reduce((a,b)=>a+b)/times.length),
  fps:+(1000*intervals.length/intervals.reduce((a,b)=>a+b)).toFixed(1),
  p95ms:Math.round(intervals[Math.floor(intervals.length*.95)]),over50:intervals.filter(v=>v>50.5).length}
 await mkdir('.cache/qa',{recursive:true})
 await writeFile('.cache/qa/bench-'+(process.argv[2]==='before'?'before':'after')+'.json',JSON.stringify(report))
 console.log(report)
}finally{await browser.close()}
