import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const viewport = { width: 1920, height: 1080 }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, offline: true })
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')!
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
  })
  console.log('Chrome', browser.version(), viewport, gpu)
  for (const scenario of ['solo', 'solo-half', 'fleet', 'split', 'quad']) {
    await page.goto(pathToFileURL('dist/index.html').href + '?benchmark=' + scenario)
    await page.waitForFunction(() => document.querySelector('#loading')!.textContent?.startsWith('{'), null, {
      timeout: 120000,
    })
    console.log(await page.locator('#loading').textContent())
  }
} finally {
  await browser.close()
}
