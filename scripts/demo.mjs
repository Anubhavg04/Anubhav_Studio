import {chromium} from '@playwright/test'
import sharp from 'sharp'

const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:1320,height:824},reducedMotion:'reduce'})
  await p.goto('https://veyrpath.site/demo',{waitUntil:'domcontentloaded',timeout:35000})
  const steps=['Sample job','Compare resumes','Review match','Try outreach','Track applications']
  await p.getByText('Sample job',{exact:true}).first().waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(1600)
  for(const [i,name] of steps.entries()){
    const button=p.getByRole('button',{name,exact:true}).first()
    if(i)await button.click({timeout:5500})
    await p.waitForTimeout(550)
    console.log(name,(await p.locator('main').innerText()).slice(210,420))
    await sharp(await p.screenshot()).webp({quality:90}).toFile('public/work/review-'+i+'.webp')
  }
}finally{await browser.close()}
