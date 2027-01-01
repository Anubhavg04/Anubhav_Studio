import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const base='http://127.0.0.1:3100'
const rooms=['/','/about','/projects','/lab','/now','/guestbook']
const out='.cache/qa/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
const settled=async(p,path)=>{
 await p.waitForURL(base+path)
 await p.locator('.world:not(.travelling) nav a[aria-current][href="'+path+'"]').waitFor()
 // Let the new room paint and attach its keyboard handler before the next key.
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
try{
 for(const [w,h] of [[1366,768],[1920,1080],[1280,720],[1280,591],[1024,600],[390,844],[320,690],[844,390]]){
  for(const zoom of [1,1.25]){
   const width=Math.floor(w/zoom),height=Math.floor(h/zoom)
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:zoom,reducedMotion:'reduce',hasTouch:w<900})
   page.setDefaultTimeout(8000)
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(base+'/')
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(350)
   const overflow=[]
   for(const [i,path] of rooms.entries()){
    if(i)await page.keyboard.press('ArrowRight')
    await settled(page,path)
    const m=await page.evaluate(()=>{
     const viewport=document.querySelector('.roomViewport')
     const header=document.querySelector('.mast').getBoundingClientRect()
     const top=document.querySelector('.glass, .caption').getBoundingClientRect().top
     if(matchMedia('(min-width:901px) and (orientation:landscape), (min-width:1101px)').matches){
       const frame=document.querySelector('.film').getBoundingClientRect()
       const art=document.querySelector('.aperture').getBoundingClientRect()
       if(frame.left>1||frame.right<innerWidth-1||art.top>1||art.bottom<innerHeight-1)throw new Error('Scene does not fill the window at '+location.pathname)
     }
     if(top<header.bottom-1)throw new Error('Header covers the scene at '+location.pathname)
     const rail=document.querySelector('.rail').getBoundingClientRect()
     const links=[...document.querySelectorAll('.travelButtons a')]
     const visible=links.length===2&&links.every(el=>{
       const r=el.getBoundingClientRect()
       return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     })
     const caption=document.querySelector('.caption').getBoundingClientRect()
     return {visible,overflow:Math.max(document.documentElement.scrollWidth-innerWidth,viewport.scrollWidth-viewport.clientWidth),scroll:viewport.scrollHeight-viewport.clientHeight,overlap:Math.round(caption.bottom-rail.top)}
    })
    if(!m.visible||m.overflow>1||m.overlap>m.scroll+2)errors.push({w,h,zoom,path,m})
    overflow.push(m.scroll)
    if([1366,390].includes(w)&&i<4){
      await page.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode().catch(()=>{}))))
      await page.screenshot({path:out+w+'-'+zoom+'-'+i+'.png'})
    }
    if(i===0&&m.scroll>0&&w===320){
      await page.mouse.move(width/2,Math.floor(height*.45))
      await page.mouse.wheel(0,180)
      await page.waitForFunction(()=>document.querySelector('.roomViewport').scrollTop>0)
      assert.equal(page.url(),base+'/')
    }
    if(path==='/projects')assert.deepEqual(await page.locator('.chooser .groupButtons button').allTextContents(),['Veyrpath','StockPilot','ResolveDesk'])
   }
   console.log(w,h,zoom,overflow.join(','),errors.length)
   await page.keyboard.press('ArrowRight')
   await settled(page,'/')
   await page.keyboard.press('ArrowLeft')
   await settled(page,'/guestbook')
   if(w<900){
    await page.locator('.travelButtons a').last().tap()
    await settled(page,'/')
   }
   if(w===1366&&zoom===1){
     const wheel=(x,y)=>page.locator('.roomViewport').dispatchEvent('wheel',{deltaX:x,deltaY:y,bubbles:true,cancelable:true})
     await wheel(0,34)
     assert.equal(page.url(),base+'/guestbook')
     await wheel(0,54)
     await settled(page,'/')
     await wheel(0,100)
     await page.waitForTimeout(320)
     assert.equal(page.url(),base+'/')
     await wheel(95,2)
     await settled(page,'/about')
     await page.waitForTimeout(330)
     await page.mouse.move(70,245)
     await page.mouse.wheel(0,-110)
     await settled(page,'/')
     const btn=page.getByRole('button',{name:'Quiet visit'})
     await btn.focus()
     await btn.press('ArrowLeft')
     await btn.dispatchEvent('wheel',{deltaY:120,bubbles:true})
     await page.getByRole('button',{name:'Ask Nook'}).click()
     const input=page.getByRole('textbox',{name:'Ask a question'})
     await input.fill('FastAPI')
     await input.press('ArrowLeft')
     await wheel(0,120)
     await input.press('Enter')
     await page.locator('.answer a[href="/projects/resolvedesk"]').waitFor()
     assert.equal(page.url(),base+'/')
     for(const path of ['/overview','/reading','/projects/resolvedesk']){
       await page.goto(base+path)
       await page.keyboard.press('ArrowRight')
       await page.mouse.wheel(0,200)
       await page.waitForTimeout(230)
       assert.equal(page.url(),base+path)
       const text=await page.locator('body').innerText()
       assert.doesNotMatch(text,/PatternFlow|AI\.Support|Blender|creative engineering|passport/i)
       if(path!=='/reading')assert.match(text,/FastAPI/)
       if(path==='/overview')assert.doesNotMatch(text,/Software Engineer \(SDE\)|Backend Engineer|AI Engineer\b/)
     }
   }
   await page.close()
  }
 }
}finally{
 await browser.close()
 console.log(JSON.stringify(errors).slice(0,1400))
}
assert.deepEqual(errors,[])
