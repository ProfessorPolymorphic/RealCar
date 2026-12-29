import './style.css'
import { setups, type Setup } from '../sim/spec.ts'
import { component, inspect, type Component } from './inspection.ts'
import { workshop } from './workshop.ts'

const el = (id: string) => document.getElementById(id)!
const pressed = (button: HTMLElement, active: boolean) => button.setAttribute('aria-pressed', String(active))
let state = inspect('A', 'shell')
let exploded = false
let hidden = false

function select(key: Component) {
  state.part = state.car.parts.find(p => component(p) === key)!
  render()
}

await document.fonts.load('700 16px Barlow')
const view = workshop(document.querySelector('canvas')!, select)
for (const id of Object.keys(setups) as Setup[]) {
  const button = document.createElement('button')
  button.textContent = id
  button.title = setups[id].name
  button.onclick = () => {
    if (id === state.car.id) return
    state = inspect(id, component(state.part), state.car)
    listParts()
    render()
  }
  el('setups').append(button)
}

function listParts() {
  el('parts').replaceChildren(...state.car.parts.map(part => {
    const button = document.createElement('button')
    const key = component(part)
    button.textContent = key === 'ballast' ? part.name + ' ballast' : part.name
    button.onclick = () => select(key)
    return button
  }))
}

el('explode').onclick = () => { exploded = !exploded; render() }
el('hide').onclick = () => { hidden = !hidden; render() }
el('reset').onclick = view.reset

function render() {
  const { car, part, change } = state
  document.querySelectorAll<HTMLButtonElement>('#setups button').forEach(button =>
    pressed(button, button.textContent === car.id))
  document.querySelectorAll<HTMLButtonElement>('#parts button').forEach((button, i) => {
    pressed(button, car.parts[i] === part)
    if (car.parts[i] === part) el('selected').textContent = button.textContent
  })
  pressed(el('explode'), exploded)
  pressed(el('hide'), hidden)
  el('preset').textContent = setups[car.id].name
  el('mass').textContent = part.mass + ' kg'
  el('height').textContent = part.y.toFixed(2) + ' m'
  el('length').textContent = part.z.toFixed(2) + ' m'
  el('total').textContent = car.mass + ' kg'
  const front = car.front * 100
  document.querySelector('i')!.style.width = front + '%'
  el('split').textContent = 'Front ' + front.toFixed(1) + '%'
  const rear = document.createElement('span')
  rear.textContent = (100 - front).toFixed(1) + '% rear'
  el('split').append(rear)
  el('front').textContent = Math.round(car.frontN) + ' N'
  el('rear').textContent = Math.round(car.rearN) + ' N'
  const delta = (n: number) => (n > 0 ? '+' : '') + n + ' N'
  el('comparison').textContent = change ? 'Change from setup ' + change.from : 'Static axle loads'
  el('df').textContent = change ? delta(change.front) : ''
  el('dr').textContent = change ? delta(change.rear) : ''
  view.show(car, component(part), exploded, hidden)
}

listParts()
render()
