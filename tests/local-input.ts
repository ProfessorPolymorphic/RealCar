import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkLocalInput(page: Page) {
  const press = (key: string) => page.keyboard.press(key)
  const read = (id: string) => page.locator('#' + id).innerText()
  const frames = () =>
    page.evaluate(
      () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )

  // Capture the reset frame synchronously, before the next animation frame can consume mouse movement.
  await page.mouse.move(550, 300)
  await page.mouse.down()
  const centered = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!
    const reset = () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }))
      return canvas.toDataURL()
    }
    const baseline = reset()
    canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, buttons: 1 }))
    canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, movementX: 60, buttons: 1 }))
    return baseline === reset()
  })
  await page.mouse.up()
  assert.ok(centered, 'a pending drag must not turn the reset camera')

  await press('v')
  await press('2')
  await press('Enter')
  await page.locator('.instruments').first().waitFor()
  const slash = await page.evaluate(() => {
    const key = { code: 'Slash', key: '/', cancelable: true }
    const down = new KeyboardEvent('keydown', key)
    const repeat = new KeyboardEvent('keydown', { ...key, repeat: true })
    window.dispatchEvent(down)
    window.dispatchEvent(repeat)
    window.dispatchEvent(new KeyboardEvent('keyup', key))
    return [down.defaultPrevented, repeat.defaultPrevented]
  })
  assert.deepEqual(slash, [true, true], 'suppress Firefox Quick Find on press and repeat')

  // A new pad can first become visible with View down. It must not restart the round.
  await press('c')
  await frames()
  assert.equal(await read('camera-0'), 'Orbit')
  const pads = await page.evaluateHandle(() => {
    const red = navigator.getGamepads()[0]!
    const yellow = { ...red, id: 'yellow', index: 3, buttons: red.buttons.map((b) => ({ ...b })) }
    Object.assign(yellow.buttons[8], { pressed: true, value: 1 })
    const devices = [red, null, null, yellow]
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => devices.map((p) => (p?.connected ? p : null)),
    })
    return [red, yellow]
  })
  await frames()
  assert.equal(await read('camera-0'), 'Orbit', 'joining must not restart a match')

  const pad = async (which: 0 | 1, button: number | 'connected', down: boolean) => {
    await pads.evaluate(
      (devices, { which, button, down }) => {
        const device = devices[which]
        if (button === 'connected') Object.assign(device, { connected: down })
        else Object.assign(device.buttons[button], { pressed: down, value: Number(down) })
      },
      { which, button, down },
    )
    await frames()
  }
  const tap = async (button: number) => {
    await pad(1, button, true)
    await pad(1, button, false)
  }
  await pad(1, 8, false)
  await tap(8)
  assert.equal(await read('camera-0'), 'Chase', 'a fresh View press must still restart')

  await pad(0, 'connected', false)
  await page.locator('#overlay').waitFor()
  await press('Escape')
  await frames()
  await pad(1, 7, true)
  await page.waitForFunction(() => parseInt(document.getElementById('speed-0')!.textContent!) > 5)
  assert.equal(await read('speed-1'), '0 km/h', 'surviving pad keeps its car')
  await pad(1, 7, false)

  // Both disappear. The second pad reconnects first and must still drive yellow.
  await pad(1, 'connected', false)
  await page.locator('#overlay').waitFor()
  await pad(1, 'connected', true)
  await pad(1, 0, true)
  assert.match(await read('pad-owner'), /Player 1/)
  await pad(1, 0, false)
  await pad(0, 'connected', true)
  await pad(0, 0, true)
  assert.match(await read('pad-owner'), /Player 2/)
  await pad(0, 0, false)
  await press('Escape')
  await tap(8)
  await pad(1, 5, true)
  assert.match(await read('aim-0'), /Firing/)
  assert.doesNotMatch(await read('aim-1'), /Firing/)
  await pad(1, 5, false)

  // Different models can return on each other's browser indices.
  await pads.evaluate(([red, yellow]) => {
    Object.assign(red, { connected: false })
    Object.assign(yellow, { connected: false })
  })
  await page.locator('#overlay').waitFor()
  await pads.evaluate(([red, yellow]) => {
    Object.assign(red, { connected: true, index: 3 })
    Object.assign(yellow, { connected: true, index: 0 })
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => [yellow.connected ? yellow : null, null, null, red.connected ? red : null],
    })
  })
  await frames()
  await pad(1, 0, true)
  assert.match(await read('pad-owner'), /Player 1/)
  await pad(1, 0, false)
  await press('Escape')

  // Holding X across reassignment must leave the duel once, without reopening it.
  await pad(0, 'connected', false)
  await page.locator('#overlay').waitFor()
  await tap(2)
  assert.ok(await page.locator('#setup').isVisible())
  await pad(0, 'connected', true)
  await press('v')
  await frames()
  // After returning to split mode, the pad in slot 1 must toggle solo just once.
  await pad(1, 'connected', false)
  await pad(0, 4, true)
  await pad(0, 4, false)
  assert.equal(await read('players'), 'Solo vs AI')
}
