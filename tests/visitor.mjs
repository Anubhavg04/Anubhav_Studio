import {chromium} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const out='.cache/qa/'
await mkdir(out,{recursive:true})
const base='http://127.0.0.1:3100'
const report={views:[],checks:[],errors:[],issues:[]}
try{
for(const [size,width,height] of [['desktop',1440,900],['mobile',390,844]]){
 const touch=size==='mobile'
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
 const p=await context.newPage()
 p.setDefaultTimeout(20000)
 const by=name=>p.getByRole('button',{name,exact:true})
 const click=async name=>touch?by(name).tap():by(name).click()
 const close=async()=>{await p.keyboard.press('Escape');await p.locator('dialog[open]').waitFor({state:'hidden'})}
 const snap=async name=>{
  const label=size+'-'+name
  await p.waitForTimeout(350)
  await p.screenshot({path:out+label+'.png',animations:'disabled'})
  const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].map(el=>el.scrollWidth-el.clientWidth))
  if(overflow.some(n=>n>1))report.errors.push({label,overflow})
  report.views.push(label)
  if(!touch){
    const {violations}=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    for(const v of violations)report.issues.push([name,v.id,v.nodes.map(e=>e.target)])
  }
 }
 const visit=path=>p.goto(base+path)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,250))})
 p.on('request',r=>{if(r.method()==='POST'||r.url().includes('unsupported-query'))report.errors.push(r.url())})
 await visit('/')
 await click('Ask Nook')
 const input=p.getByRole('textbox',{name:'Ask a question'})
 await input.waitFor()
 const questions=[['What’s here?','/projects/veyrpath'],['Show me his AI engineering work','/projects/resolvedesk'],['What is Anubhav currently building?','/now'],['Where can I find his resume?','/resume'],['What technologies does he use?','/overview#skills'],['Show me his technical articles','/reading'],['Show me a Java project','/projects/stockpilot']]
 for(const [q,path] of questions){
  await input.fill(q);await input.press('Enter')
  await p.locator('.answer a[href="'+path+'"]').waitFor()
 }
 await snap('ask')
 await input.fill('unsupported-query')
 await input.press('Enter')
 await p.locator('.answer').getByText(/can’t verify/).waitFor()
 await close()
 await click('Ask Nook')
 assert.equal(await input.inputValue(),'')
 await click('Java')
 await p.locator('.answer a').first().click()
 await p.waitForURL('**/projects/stockpilot')
 assert.ok(!await p.evaluate(()=>JSON.stringify(localStorage).includes('unsupported-query')))
 report.checks.push(size+' guide, local fallback, context and source navigation')
 await visit('/reading')
 await click('Backend')
 assert.equal(await p.locator('.shelf article').count(),2)
 await click('All')
 assert.equal(await p.locator('.shelf article').count(),4)
 await visit('/projects')
 await visit('/lab')
 await click('Challenges')
 await click('Commit A');await click('Attempt B')
 await p.locator('.stockView').getByText(/Oversold/).waitFor()
 await snap('oversold')
 await click('Optimistic locking')
 await click('Commit A');await click('Attempt B')
 await p.locator('.stockView').getByText('Conflict').waitFor()
 await snap('locking')
 await click('Roll back B')
 await click('Start again');await click('Commit A');await click('Attempt B');await click('Retry B')
 await p.locator('.stockView').getByText('Sold out').waitFor()
 await click('ResolveDesk')
 await click('P1 Refunds are available within 14 days of purchase.')
 await click('Citation supports it')
 await p.locator('.practice').getByText(/^Supported/).waitFor()
 await click('Parcel')
 await p.locator('.excerpts button').nth(1).click()
 await click('Citation supports it')
 await p.locator('.practice').getByText(/^Escalate this draft/).waitFor()
 await snap('citation')
 await click('Payment')
 await click('None No matching policy')
 await click('Escalate')
 await p.locator('.practice').getByText(/^Good escalation/).waitFor()
 await click('Algorithms')
 for(const action of ['Test every pair','Store complements','Work from both ends','First hint','Another hint','Reveal pattern'])await click(action)
 assert.equal(await p.locator('.picked').count(),2)
 await snap('pattern')
 await close()
 report.checks.push(size+' reading categories and all three challenges')
 assert.equal(await p.evaluate(()=>localStorage.getItem('studio-visitor-v1')),null)
 await p.goto(base+'/resume')
 await p.waitForURL(/\/overview(#resume)?$/)
 await by('Print overview').waitFor()
 if(!touch){
  await p.emulateMedia({media:'print'})
  await p.screenshot({path:out+'print-preview.png',fullPage:true})
  await p.emulateMedia({media:'screen'})
 }
 await p.evaluate(()=>{window.print=()=>{document.body.dataset.print='called'}})
 await click('Print overview')
 assert.equal(await p.locator('body').getAttribute('data-print'),'called')
 await context.close()
 console.log(size,report.checks.length,report.errors.length,report.issues.length)
}
}finally{
 await browser.close()
 await writeFile(out+'visitor.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify(report).slice(-900))
}
assert.deepEqual(report.errors,[])
assert.deepEqual(report.issues,[])
