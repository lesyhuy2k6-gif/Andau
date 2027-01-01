import { chromium } from 'playwright'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
const page=await browser.newPage()
page.on('pageerror',e=>console.log('error',e.message))
await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173/')
await page.waitForTimeout(550)
for(const width of process.argv.slice(2).map(Number)){
 await page.setViewportSize({width,height:width<900?880:965})
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(250)
 console.log(width,await page.evaluate(()=>[document.documentElement.scrollWidth, ...[...document.querySelectorAll('.field b,.filterbar,.cats,.searchbar,.caption h3')].filter(e=>e.scrollWidth>e.clientWidth).map(el=>[el.className||el.innerText,el.clientWidth,el.scrollWidth])]))
 await page.screenshot({path:'desk'+width+'.jpg',quality:90})
}
await browser.close()
