import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import os from 'node:os'

import {monitor} from './listen.mjs'
import {readFile} from 'node:fs/promises'
const manifest=JSON.parse(await readFile('content/audio.json','utf8'))
const base='http://127.0.0.1:3100'
const roomPaths=['/','/about','/projects','/lab','/now','/guestbook']
const extra=['/overview','/resume','/projects/veyrpath','/projects/stockpilot','/projects/resolvedesk','/reading','/privacy']
const out='.cache/qa/'
const brief=process.argv.includes('--brief')
const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})
const errors=[],results=[],issues=[]
const capture=async(page,tag)=>page.screenshot({path:out+tag+'.png',fullPage:true,animations:'disabled'})
const visited=new Set()
const checks=[]
function control(p,name){return p.getByRole('button',{name,exact:true})}
async function settle(p,path){
 await p.waitForURL(base+path)
 await p.locator('.world:not(.travelling) nav a[aria-current][href="'+path+'"]').waitFor()
}
async function visit(p,path){
 await p.locator('nav a[href="'+path+'"]').click()
 await settle(p,path)
}
async function dismiss(p){await p.keyboard.press('Escape');await p.locator('dialog[open]').waitFor({state:'hidden'})}
await mkdir(out,{recursive:true})
try{
for(const [size,width,height] of [['desktop',1440,900],['mobile',390,844],['tablet',820,1180]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:size!=='desktop',reducedMotion:size==='tablet'?'reduce':'no-preference'})
 await context.addInitScript(monitor,false)
 const p=await context.newPage()
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 await p.addInitScript(()=>{
   window.metrics={lcp:null,cls:0}
   new PerformanceObserver(list=>{window.metrics.lcp=list.getEntries().at(-1).startTime}).observe({type:'largest-contentful-paint',buffered:true})
   new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)window.metrics.cls+=entry.value}).observe({type:'layout-shift',buffered:true})
 })
 for(const [i,path] of (brief?['/']:[...roomPaths,...extra]).entries()){
   const r=await p.goto(base+path,{waitUntil:'load'})
   assert.equal(r.status(),200)
   if(path==='/resume')await p.waitForURL(/\/overview(#resume)?$/)
   assert.ok(r.headers()['content-security-policy']?.includes('nonce-'))
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(820)
   const m=await p.evaluate(()=>{
     const nav=performance.getEntriesByType('navigation')[0]
     const resources=performance.getEntriesByType('resource')
     return {...window.metrics,ttfb:Math.round(nav.responseStart),bytes:nav.transferSize+resources.reduce((a,b)=>a+b.transferSize,0),
       documentHeight:document.body.scrollHeight,overflow:document.documentElement.scrollWidth-innerWidth,
       studio:resources.filter(r=>/\/(studio|loft)\//.test(r.name)).map(r=>r.name),
       links:[...document.links].map(l=>l.href)}
   })
   m.links.forEach(l=>visited.add(l))
   if(m.overflow>1)errors.push([size,path,m.overflow+'px overflow'])
   if(path==='/overview'||path==='/resume')assert.equal(m.studio.length,0)
   if(size==='tablet')assert.ok(!m.studio.some(u=>u.includes('-action')))
   if(i<6 || size!=='tablet')await capture(p,size+'-'+(path.slice(1).replaceAll('/','-')||'welcome'))
   delete m.links;delete m.studio
   results.push({size,width,height,path,...m})
   if(!brief&&size==='desktop'){
     const {violations}=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
     for(const v of violations)issues.push([path,v.id,v.nodes.map(n=>n.target)])
   }
 }
 if(!brief&&size==='desktop'){
   await p.goto(base)
   await p.keyboard.press('Tab')
   assert.equal(await p.evaluate(()=>document.activeElement.innerText),'Skip to content')
   await p.keyboard.press('Enter')
   await p.getByRole('button',{name:'Pause motion'}).click()
   assert.equal(await p.locator('.moving').count(),0)
   await p.getByRole('button',{name:'Play motion'}).click()
   await p.getByRole('button',{name:'Switch to night'}).click()
   await capture(p,'night')
   await p.getByRole('button',{name:'Switch to day'}).click()
   assert.equal(await p.evaluate(()=>window.heard.opened),0)
   await control(p,'Visitor stats').click()
   await p.getByText('Local / preview counts').waitFor()
   await dismiss(p)
   checks.push('keyboard, pause, night, audio and scoped stats')
   await control(p,'Enter with sound').click()
   await p.locator('.speech.spoken').waitFor()
   await p.waitForFunction(()=>window.heard.level?.()>.018)
   await capture(p,'speaking')
   await p.getByText(manifest.call.text,{exact:false}).first().waitFor()
   await p.getByText(manifest.follow.text,{exact:false}).first().waitFor()
   await capture(p,'handoff')
   // Sample the actual moving shot. A fixed wait can miss a short dolly on busy machines.
   await p.waitForFunction(()=>{
     const stage=document.querySelector('.travelling .track')
     return stage&&stage.parentElement.querySelector('.walker')&&getComputedStyle(stage).transform!=='none'
   })
   await p.screenshot({path:out+'crossing.png'})
   await settle(p,'/about')
   await p.locator('.nookLine.dialogue').waitFor()
   await control(p,'Sound and captions').click()
   await p.getByRole('slider',{name:'Master volume'}).fill('45')
   await control(p,'Mute sound').click()
   await p.waitForTimeout(300)
   assert.equal(await p.evaluate(()=>window.heard.level()),0)
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('studio-listening-v3')).volume),.45)
   await control(p,'Enable sound').click()
   await p.waitForFunction(()=>window.heard.level()>.002)
   await dismiss(p)
   await p.locator('.coffeeHit').click()
   await control(p,'Tea').click()
   await p.locator('.cupOnTable').waitFor()
   await control(p,'Skills & education').focus()
   await p.keyboard.press('Enter')
   await p.locator('dialog[open].skills').waitFor()
   await dismiss(p)
   assert.ok(await control(p,'Skills & education').evaluate(el=>el===document.activeElement))
   await p.locator('.libraryHit').click()
   await p.waitForURL(base+'/reading')
   await p.locator('.corner .nookLine.dialogue').waitFor()
   assert.equal(await p.locator('.shelf article a').count(),6)
   await p.getByText('Back to the lounge').click()
   await settle(p,'/about')
   await p.waitForTimeout(900)
   assert.equal(await p.locator('.nookLine.dialogue').count(),0,'No repeated greeting on returning to the lounge')
   checks.push('audible activation, handoff, mixer mute, volume storage, cup, keyboard focus and reading shelf')
   await visit(p,'/projects')
   assert.equal(await p.locator('.chooser .groupButtons button').count(),3)
   for(const [i,slug] of ['veyrpath','stockpilot','resolvedesk'].entries()){
     await p.locator('.chooser .groupButtons button').nth(i).click()
     assert.equal(await p.locator('.display').getAttribute('href'),'/projects/'+slug)
     await p.locator(i===0?'.display':'.chooser .gold').click()
     await p.waitForURL(base+'/projects/'+slug)
     await p.locator('.systemPath summary').last().click()
     await p.locator('.systemPath details').last().locator('p').waitFor()
     assert.equal(await p.locator('.systemPath details[open]').count(),1)
     if(i===0){
       for(let n=0;n<5;n++){
         await p.locator('.pathDemo button').nth(n).click()
         await p.locator('.pathDemo img[src="/work/review-'+n+'.webp"]').waitFor()
       }
     }
     if(i===1){
       await control(p,'Next step').click()
       await control(p,'Next step').click()
       await p.locator('.stockDemo .conflict').waitFor()
     }
     if(i===2){
       await p.getByLabel('Example question').selectOption('2')
       for(let k=0;k<6;k++)await control(p,'Next step').click()
       await p.locator('.retrieval').getByText('Escalate',{exact:true}).waitFor()
     }
     await p.getByText('All projects').click()
     await settle(p,'/projects')
   }
   checks.push('project selector, monitor, three cases, five demo screens, stock and unsupported question')
   await visit(p,'/lab')
   for(const [topic,count] of [['Order',5],['Race',4],['Cache',3],['Delivery',3],['Deploy',3]]){
     await control(p,topic).click()
     for(let n=1;n<count;n++){
       await control(p,'Next step').click()
       await p.locator('.glass .boardTitle').getByText('0'+(n+1)+' / 0'+count).waitFor()
       assert.ok(await p.locator('.glass .lit').count()>0)
       if(topic==='Race'&&n===2){
         await p.locator('.glass .conflict').waitFor()
         await p.getByText('B’s version is stale!',{exact:true}).waitFor()
         await capture(p,'race')
       }
     }
     await control(p,'Restart').click()
   }
   await control(p,'Explore the whiteboard').click()
   await p.locator('dialog[open]').getByText('Next step').click()
   await dismiss(p)
   await p.locator('.glass').getByText('02 / 03').waitFor()
   checks.push('all 18 simulation states, rollback, retry and shared expanded board')
   await control(p,'RAG').click()
   await p.getByLabel('Example question').selectOption('1')
   for(let j=0;j<6;j++)await control(p,'Next step').click()
   await p.locator('.glass .retrieval').getByText(/Source P2/).waitFor()
   await capture(p,'grounded')
   await control(p,'Board details').click()
   await p.locator('dialog[open] select').selectOption('2')
   await dismiss(p)
   assert.equal(await p.getByLabel('Example question').inputValue(),'2')
   await visit(p,'/now')
   await control(p,'Dim the lamp').click()
   await control(p,'Brighten the lamp').click()
   checks.push('grounding, refusal, linked questions and practical lighting')
   await p.locator('.noteHit').click()
   await p.locator('dialog[open] dl.notes').waitFor()
   await dismiss(p)
   await p.locator('.shelfHit').click()
   await dismiss(p)
   await visit(p,'/guestbook')
   await p.locator('.objectBook .spot').click()
   await p.getByLabel('Display name').fill('Studio QA')
   await p.getByLabel('Message',{exact:true}).fill('Checking the form')
   await capture(p,'guest-form')
   await dismiss(p)
   await p.getByText('Sign the guestbook').click()
   await dismiss(p)
   await p.getByText('Read entries').click()
   await p.getByText('Studio notes',{exact:true}).waitFor()
   await dismiss(p)
   await p.getByText('Back to entrance').click()
   await control(p,'Skip motion').click()
   await settle(p,'/')
   await p.goBack()
   await settle(p,'/guestbook')
   await p.goForward()
   await settle(p,'/')
   await p.locator('.paperHit').click()
   await p.waitForURL(/\/overview(#resume)?$/)
   await p.getByText('Print overview').waitFor()
   checks.push('notebook, guestbook, skip, history and resume')
 }
 if(!brief&&size!=='desktop'){
   await p.goto(base)
   await control(p,'Quiet visit').tap()
   await p.locator('.spokenStrip').waitFor()
   assert.equal(await p.evaluate(()=>window.heard.opened),0)
   await p.getByText('Skip greeting').tap()
   await settle(p,'/about')
   await p.locator('.tools .menu').tap()
   await p.locator('.directory a[href="/lab"]').tap()
   await settle(p,'/lab')
   await control(p,'Cache').tap()
   await control(p,'Next step').tap()
   await p.locator('.glass').getByText('Load from PostgreSQL').waitFor()
   await control(p,'Board details').tap()
   await capture(p,size+'-board')
   await dismiss(p)
   await control(p,'RAG').tap()
   await control(p,'Next step').tap()
   await capture(p,size+'-rag')
   await visit(p,'/guestbook')
   await p.locator('.objectBook .spot').tap()
   await p.locator('dialog[open] textarea').waitFor()
   await dismiss(p)
   checks.push(size+' touch navigation, simulation, details and signing')
 }
 await context.close()
 console.log(size,errors.length,issues.length)
}
if(!brief){
 const fallback=await browser.newContext({javaScriptEnabled:false,viewport:{width:360,height:740}})
 const page=await fallback.newPage()
 for(const path of ['/','/overview','/projects/veyrpath']){
   await page.goto(base+path)
   assert.ok(await page.locator('h1').isVisible())
   assert.ok(await page.locator('a[href="/resume"]:visible').count())
 }
 for(const l of visited)if(l.startsWith(base+'/')&&!(await page.request.get(l)).ok())errors.push(l)
 for(const path of ['/robots.txt','/sitemap.xml'])assert.ok((await page.request.get(base+path)).ok())
 await fallback.close()
}
}finally{
 const report={machine:os.cpus()[0].model,ram:os.totalmem(),browser:browser.version(),checks,results,errors,issues,links:[...visited]}
 await writeFile(out+(brief?'preview':'qa')+'.json',JSON.stringify(report,null,2))
 await browser.close()
 console.log(JSON.stringify({errors,issues}).slice(0,1600))
}
assert.equal(errors.length,0)
assert.equal(issues.length,0)
