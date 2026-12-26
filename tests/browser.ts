import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  console.log('Chrome', browser.version())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) errors.push(request.url())
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(pathToFileURL('dist/index.html').href)
  const press = (key: string) => page.keyboard.press(key)
  const read = (id: string) => page.locator('#' + id).innerText()
  await page.locator('main').waitFor()
  // Keep a small resting signal on both triggers throughout startup, pause and reset.
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0.004, pressed: false }))
    const pad = { buttons, axes: [0, 0, 0, 0], index: 0, connected: true, mapping: 'standard' }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  const pedal = (index: number, value: number) =>
    page.evaluate(
      ([i, v]) => {
        const button = navigator.getGamepads()[0]!.buttons[i]
        Object.assign(button, { value: v })
      },
      [index, value],
    )
  // Let the adapter observe released pedals for a frame before pressing a trigger.
  const neutralFrame = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        }),
    )
  await page.reload()
  await page.locator('main').waitFor()
  await page.waitForFunction(() => document.getElementById('overlay')!.hidden)
  await neutralFrame()
  await pedal(7, 1)
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) > 15, null, {
    timeout: 5000,
  })
  await pedal(7, 0.004)
  await press('r')
  await page.waitForFunction(() => document.querySelector('#speed')!.textContent === '0')
  await page.keyboard.down('w')
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) > 15)
  await press('r')
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) < 2)
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) > 10, null, {
    timeout: 5000,
  })
  await page.keyboard.up('w')
  await press('Escape')
  await page.locator('#overlay').waitFor()
  await press('h')
  assert.equal(await page.locator('#overlay h1').textContent(), 'Controls')
  await press('Escape')
  await press('r')
  await page.waitForFunction(() => document.querySelector('#speed')!.textContent === '0')
  await neutralFrame()
  await pedal(6, 1)
  await page.waitForFunction(() => document.querySelector('#gear')!.textContent === 'R', null, {
    timeout: 5000,
  })
  await pedal(6, 0.004)
  await page.keyboard.down('Space')
  await page.waitForFunction(() => document.querySelector('#brakes')!.textContent === 'Brake')
  await page.keyboard.up('Space')
  await press('r')
  await press('c')
  await page.waitForFunction(() => document.querySelector('#camera')!.textContent === 'Orbit')
  await page.mouse.move(550, 300)
  await page.mouse.down()
  await page.mouse.move(820, 330)
  await page.mouse.up()
  await page.mouse.click(820, 330, { button: 'middle' })
  await page.waitForFunction(() => document.querySelector('#camera')!.textContent === 'Chase')
  await press('i')
  await page.waitForFunction(() => document.querySelector('pre')!.textContent?.includes('Torque'))
  await press('i')
  for (const id of ['A', 'B']) {
    if (id === 'B') await page.getByRole('button', { name: 'Next ballast setup' }).click()
    assert.equal(await read('preset'), id)
    await press('t')
    await page.locator('#results').waitFor({ timeout: 45000 })
    const result = await read('results')
    console.log(result)
    assert.match(result, /2\.02 s/)
    if (id === 'B') assert.match(result, /2\.33 s/)
  }
  assert.deepEqual(errors, [])
  console.log('Offline reload, controls and trial comparison passed.')
} finally {
  await browser.close()
}
