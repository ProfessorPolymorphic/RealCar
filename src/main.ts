import { benchmark } from './benchmark.ts'
import R from '@dimforge/rapier3d-compat'
import { Input, type Action } from './input.ts'
import { FixedClock } from './sim/clock.ts'
import { setups, type Setup } from './sim/spec.ts'
import { Trial, type Result } from './sim/trial.ts'
import { Grounds, type Pose } from './sim/world.ts'
import { View } from './view/scene.ts'
import './style.css'

const el = (id: string) => document.getElementById(id)!
const show = (id: string, value: string | number) => {
  const node = el(id)
  if (node.textContent !== String(value)) node.textContent = String(value)
}
const presets = Object.keys(setups) as Setup[]
const revs = Array.from({ length: 28 }, () => el('rev').appendChild(document.createElement('i')))

function comparison(results: Result[]) {
  const rows: [string, (r: Result) => string][] = [
    ['Setup', (r) => r.setup],
    ['0–50 km/h', (r) => r.acceleration.toFixed(2) + ' s'],
    ['Stopping distance', (r) => r.braking.toFixed(2) + ' m'],
    ['Turn radius', (r) => r.radius.toFixed(2) + ' m'],
    ['Peak roll', (r) => ((r.roll * 180) / Math.PI).toFixed(2) + '°'],
    ['Front compression', (r) => (1000 * r.front).toFixed(0) + ' mm'],
    ['Rear compression', (r) => (1000 * r.rear).toFixed(0) + ' mm'],
  ]
  const table = el('results').querySelector('table')!
  table.replaceChildren()
  for (const [label, format] of rows) {
    const tr = table.insertRow()
    tr.insertCell().textContent = label
    for (const r of results) tr.insertCell().textContent = format(r)
  }
  el('results').hidden = false
}

async function start() {
  await Promise.all([R.init(), document.fonts.load('italic 800 36px "Barlow Condensed"')])
  const scene = el('scene') as HTMLCanvasElement
  const view = new View(scene)
  const scenario = new URLSearchParams(location.search).get('benchmark')
  if (scenario && ['solo', 'solo-half', 'fleet', 'quad'].includes(scenario)) {
    el('loading').hidden = true
    return benchmark(view, scenario, el('loading'))
  }
  let setup: Setup = 'A'
  let grounds: Grounds, clock: FixedClock
  let current: Pose, previous: Pose
  let paused = false,
    braking = false,
    last = 0,
    alpha = 0
  let helpOpen = false
  let trial: Trial | undefined
  const results: Result[] = []
  const input = new Input(scene, action, () => pause(true))

  function pause(value: boolean, help = false) {
    input.clear()
    paused = value
    helpOpen = value && help
    el('overlay').hidden = !paused
    el('overlay').querySelector('h1')!.textContent = help ? 'Controls' : 'Paused'
    last = 0
  }

  function reset(test = false, keepKeys = false) {
    grounds?.free()
    grounds = new Grounds(setup)
    clock = new FixedClock()
    trial = test ? new Trial(setup) : undefined
    const car = grounds.cars[0]
    current = previous = car.snapshot()
    view.coupe.configure(setup)
    view.center(true)
    view.render(previous, current, 0, 0, 0, 0, false)
    input.clear(keepKeys)
    braking = false
    last = alpha = 0
    show('preset', setup)
    show('name', setups[setup].name)
    show('mass', car.spec.mass.toLocaleString('en-US') + ' kg')
    const front = Math.round(car.spec.front * 100)
    show('front', 'Front ' + front + '%')
    show('rear', 'Rear ' + (100 - front) + '%')
    el('balance').firstElementChild!.setAttribute('style', 'width:' + front + '%')
    show('test', trial ? 'Cancel test' : 'Run ballast test')
    show('mode', trial ? 'Ballast test' : 'Free drive')
    el('notice').hidden = !trial
    el('results').hidden = true
  }

  function action(key: Action | 'results') {
    if (key === 'pause') return pause(!paused)
    if (key === 'help') return pause(!paused || !helpOpen, true)
    if (paused) return
    switch (key) {
      case 'previous':
      case 'next':
        setup = presets[(presets.indexOf(setup) + (key === 'next' ? 1 : presets.length - 1)) % presets.length]
        reset()
        break
      case 'reset':
        reset(false, !trial)
        break
      case 'center':
        view.center()
        break
      case 'camera':
        if (view.orbit) view.center()
        else view.orbit = true
        break
      case 'trial':
        reset(!trial)
        break
      case 'data':
        el('data').hidden = !el('data').hidden
        break
      case 'results':
        el('results').hidden = true
        break
    }
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
    button.onclick = () => {
      action(button.dataset.action as Action | 'results')
      button.blur()
    }
  }

  function update() {
    const cmd = trial?.command() ?? input.command()
    grounds.step([cmd])
    previous = current
    current = grounds.cars[0].snapshot()
    braking = cmd.handbrake || (current.gear < 0 ? cmd.throttle > 0 : cmd.brake > 0)
    trial?.observe(current)
    if (trial?.result) {
      results.push(trial.result)
      if (results.length > 2) results.shift()
      comparison(results)
      trial = undefined
      input.clear()
      el('notice').hidden = true
      show('mode', 'Free drive')
      show('test', 'Run ballast test')
    }
  }

  function telemetry(frame: number, tick: number) {
    const spec = grounds.cars[0].spec
    const fmt = (v: number) => String(Math.round(v)).padStart(6)
    el('data').querySelector('pre')!.textContent = [
      'CoM from chassis origin (m)',
      'Y ' + spec.y.toFixed(3) + '   Z ' + spec.z.toFixed(3) + '   (−Z forward)',
      'Static front / rear (N)',
      fmt(spec.frontN) + ' / ' + fmt(spec.rearN),
      '',
      '     N      mm   Side N  Slip °',
      ...current.wheels.map(
        (w, i) =>
          ['FL', 'FR', 'RL', 'RR'][i] +
          (w.contact ? '  ' : ' *') +
          fmt(w.load) +
          ' ' +
          fmt(w.compression * 1000) +
          '  ' +
          fmt(w.side) +
          '  ' +
          fmt((w.slip * 180) / Math.PI),
      ),
      '',
      'Torque ' + fmt(current.torque) + ' Nm     Tick ' + grounds.tick,
      'Frame ' + frame.toFixed(1) + ' ms   Step ' + tick.toFixed(2) + ' ms',
      'Catch-ups ' + clock.catchups + '   Dropped ' + clock.dropped.toFixed(2) + ' s',
    ].join('\n')
  }

  function frame(now: number) {
    const elapsed = last ? (now - last) / 1000 : 0
    last = now
    if (elapsed > 1 && grounds.tick > 0) pause(true)
    input.poll(action, Math.min(0.1, elapsed))
    if (!paused) {
      const before = performance.now(),
        startTick = grounds.tick
      alpha = clock.advance(elapsed, update)
      const ticks = grounds.tick - startTick
      if (ticks && !el('data').hidden) telemetry(elapsed * 1000, (performance.now() - before) / ticks)
      view.render(previous, current, alpha, elapsed, input.dx, input.dy, braking)
      input.dx = input.dy = 0
      show('speed', Math.round(Math.abs(current.speed) * 3.6))
      show('rpm', Math.round(current.rpm))
      show('gear', current.gear < 0 ? 'R' : current.gear)
      show('brakes', braking ? 'Brake' : 'Auto')
      show('camera', view.orbit ? 'Orbit' : 'Chase')
      if (trial) show('notice', setup + '  /  ' + trial.phase)
      revs.forEach((v, i) => v.classList.toggle('on', i < current.rpm / 250))
    }
    requestAnimationFrame(frame)
  }

  reset()
  el('loading').hidden = true
  document.querySelector('main')!.hidden = false
  requestAnimationFrame(frame)
}

start().catch((error) => {
  console.error(error)
  show('loading', 'Could not start RealCar. Check that WebGL 2 is enabled and reload.')
})
