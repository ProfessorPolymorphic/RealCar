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
  console.log('Offline reload, controls and trial comparison passed.')

  const button = (action: string) => page.locator(`button[data-action="${action}"]:visible`).first()
  const padButton = async (index: number, pressed: boolean) => {
    await page.evaluate(
      ([i, down]) => {
        Object.assign(navigator.getGamepads()[0]!.buttons[i], { pressed: down === 1, value: down })
      },
      [index, Number(pressed)],
    )
    await neutralFrame()
  }
  await button('duel').click()
  await page.locator('#briefing').waitFor()
  assert.equal(await read('weight'), '1,750 KG')
  await button('flanker').focus()
  await press('Space')
  assert.equal(await button('flanker').evaluate((b) => b === document.activeElement), true)
  assert.equal(await read('weight'), '1,500 KG')
  await button('bruiser').click()
  await button('pivot').click()
  await press('Enter')
  await page.locator('#score').waitFor()
  await press('t')
  await press('b')
  assert.equal(await page.locator('#setup').isVisible(), false)
  assert.equal(await read('camera'), 'CHASE')
  const centered = async (id: string, width: number) => {
    await page.setViewportSize({ width, height: 600 })
    const rect = await page.locator('#' + id).boundingBox()
    assert.ok(rect && Math.abs(rect.x + rect.width / 2 - width / 2) < 1, id + ' should stay centered')
  }
  await centered('score', 700)
  await centered('fire-hints', 800)
  await page.setViewportSize({ width: 1280, height: 720 })
  await press('r')
  const waitAim = (degrees: number) =>
    page.waitForFunction((d) => document.querySelector('#aim')!.textContent === 'Pivot ' + d + '°', degrees)
  const waitTrigger = (state: string) =>
    page.waitForFunction((value) => document.querySelector('#trigger')!.textContent === value, state)
  const dragToNine = async () => {
    await page.mouse.move(540, 320)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(566, 320)
    await waitAim(9)
  }
  // Stay in Chase past the two-second camera return, even while holding a stationary drag.
  await dragToNine()
  await page.waitForFunction(() => document.querySelector('#timer')!.textContent === '1:27')
  assert.equal(await read('aim'), 'PIVOT 9°')
  await page.mouse.down()
  await waitTrigger('Firing')
  await page.mouse.up({ button: 'right' })
  await page.mouse.click(566, 320, { button: 'middle' })
  await waitAim(0)
  assert.equal(await read('trigger'), 'FIRING')

  // Keep left down across interruptions. Pointer jitter must not restore fire.
  await press('Escape')
  await page.locator('#overlay').waitFor()
  await press('Escape')
  await page.mouse.move(567, 320)
  await neutralFrame()
  assert.equal(await read('trigger'), 'FIRE')
  await page.mouse.up()
  await page.mouse.down()
  await waitTrigger('Firing')
  await press('r')
  await page.mouse.move(568, 320)
  await neutralFrame()
  assert.equal(await read('trigger'), 'FIRE')
  await page.mouse.up()

  await page.keyboard.down('q')
  await waitAim(-15)
  await page.keyboard.up('q')
  await page.waitForFunction(() => document.querySelector('#timer')!.textContent === '1:27')
  assert.equal(await read('aim'), 'PIVOT -15°')
  await page.keyboard.down('e')
  await waitAim(15)
  await page.keyboard.up('e')
  await press('r')
  await waitAim(0)
  await dragToNine()
  await page.mouse.up({ button: 'right' })
  await page.mouse.down()
  await waitTrigger('Firing')
  await page.waitForFunction(() => document.querySelector('#timer')!.textContent === '1:27')
  assert.equal(await read('aim'), 'PIVOT 9°')
  await page.locator('#finish').waitFor({ timeout: 30000 })
  await page.mouse.up()
  assert.equal(await read('verdict'), 'VICTORY')
  assert.match(await read('summary'), /30 HITS/)
  await button('reset').click()
  await page.locator('#finish').waitFor({ state: 'hidden' })
  await neutralFrame()
  assert.equal(await read('hp'), '100')
  assert.equal(await read('enemy-hp'), '100')
  assert.equal(await read('aim'), 'PIVOT 0°')
  assert.equal(await read('plate-front'), 'FRONT 110')
  await press('Escape')
  await page.locator('#overlay').waitFor()
  await padButton(1, true)
  await padButton(1, false)
  await page.locator('#briefing').waitFor()
  await padButton(15, true)
  await padButton(15, false)
  await padButton(12, true)
  await padButton(12, false)
  await padButton(0, true)
  await padButton(0, false)
  assert.equal(await read('aim'), 'FIXED GUN')
  assert.equal(await read('plate-front'), 'FRONT 50')
  await padButton(5, true)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.locator('#overlay').waitFor()
  const clock = await read('timer')
  await neutralFrame()
  assert.equal(await read('timer'), clock)
  await press('Escape')
  await neutralFrame()
  await padButton(5, false)
  await page.waitForFunction(() => document.querySelector('#power')!.textContent === '55% torque')
  await page.locator('#finish').waitFor({ timeout: 30000 })
  assert.equal(await read('verdict'), 'DEFEAT')
  assert.match(await read('reason'), /front armor/)
  const shots = Number((await read('summary')).match(/(\d+) SHOTS/)?.[1])
  assert.ok(shots >= 1 && shots < 10, 'held fire must clear on pause')
  await padButton(1, true)
  await padButton(1, false)
  await page.locator('#briefing').waitFor()
  await padButton(2, true)
  await padButton(2, false)
  await page.locator('#setup').waitFor()
  assert.equal(await read('preset'), 'B')
  await press('v')
  await press('Enter')
  await page.keyboard.down('f')
  await page.waitForFunction(() => document.querySelector('#trigger')!.textContent === 'Firing', null, {
    timeout: 20000,
  })
  await page.keyboard.down('w')
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) > 8)
  await press('r')
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) < 3)
  await page.waitForFunction(() => Number(document.querySelector('#speed')!.textContent) > 8)
  assert.equal(await read('trigger'), 'FIRE')
  await page.keyboard.up('w')
  await page.keyboard.up('f')
  await neutralFrame()
  assert.equal(await read('dealt'), '')
  await press('v')
  await page.locator('#overlay').waitFor()
  await press('v')
  await page.locator('#setup').waitFor()
  assert.deepEqual(errors, [])
  console.log('Offline duel, keyboard, mouse, synthetic gamepad, pause, result, rematch and exit passed.')
} finally {
  await browser.close()
}
