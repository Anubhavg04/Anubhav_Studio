import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

await mkdir('public/work', {recursive:true})
const browser=await chromium.launch({channel:'chrome', headless:true})
try {
  for(const [slug,url] of Object.entries({
    veyrpath:'https://veyrpath.site/demo',
  })){
    const page=await browser.newPage({viewport:{width:1320,height:824},reducedMotion:'reduce'})
    const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000})
    if(!res.ok())throw Error('Unexpected response from '+url)
    await page.waitForTimeout(3900)
    if(slug==='veyrpath'){
      const compare=page.getByRole('button',{name:/compare resumes/i}).first()
      if(await compare.isVisible() && await compare.isEnabled())await compare.click()
      await page.waitForTimeout(800)
    }
    console.log(slug,await page.title())
    await sharp(await page.screenshot()).webp({quality:88}).toFile('public/work/'+slug+'.webp')
    await page.close()
  }
}finally{await browser.close()}
