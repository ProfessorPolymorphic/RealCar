import * as T from 'three'
import type { Pose } from '../sim/world.ts'
import { Coupe } from './coupe.ts'
import { depot, hardware, Trace } from './yard.ts'
import type { Impact } from '../combat/match.ts'
import type { Pair, CarState } from '../combat/duel.ts'
import type { Build } from '../combat/yard.ts'
import type { Station } from '../input.ts'
import { course } from './course.ts'

// Positive look input aims right and down. The orbiting eye moves left and up.
export function chaseOffset(heading: number, lookRight: number, lookDown: number) {
  const angle = heading - lookRight
  const elev = 0.295 + lookDown
  return new T.Vector3(Math.sin(angle) * Math.cos(elev), Math.sin(elev), Math.cos(angle) * Math.cos(elev))
}

class CameraState {
  orbit = false
  yaw = 0
  pitch = 0
  delay = 0
  heading?: number

  center(reset = false) {
    this.orbit = false
    this.delay = this.yaw = this.pitch = 0
    if (reset) this.heading = undefined
  }
}

export class View {
  private scene = new T.Scene()
  private sun = new T.DirectionalLight(0xffefd5, 3.5)
  private camera = new T.PerspectiveCamera(54, 1, 0.05, 1700)
  private renderer: T.WebGLRenderer
  readonly coupe: Coupe
  private course: T.Group
  private arena?: ReturnType<View['makeArena']>
  readonly cameras = Array.from({ length: 4 }, () => new CameraState())
  private pivotLimit = 0

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    const resize = () => {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      this.renderer.setSize(innerWidth, innerHeight, false)
      this.camera.aspect = innerWidth / innerHeight
      this.camera.updateProjectionMatrix()
    }
    resize()
    addEventListener('resize', resize)
    this.scene.add(new T.HemisphereLight(0xd3e8ff, 0xc69a79, 0.94), this.sun, this.sun.target)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    Object.assign(this.sun.shadow.camera, { left: -28, right: 28, bottom: -28, top: 28, near: 1, far: 150 })
    this.sun.shadow.normalBias = 0.012
    this.sun.shadow.radius = 2.1
    this.sun.shadow.bias = -0.00012
    this.course = course(this.scene)
    this.coupe = new Coupe(this.scene)
  }

  private makeArena() {
    const group = depot()
    this.scene.add(group)
    const rival = new Coupe(group, true)
    const rigs = [hardware(this.coupe.root), hardware(rival.root)]
    const traces = [new Trace(group), new Trace(group)]
    return { group, rival, rigs, traces }
  }

  enterYard(player: Build, pivotLimit: number) {
    this.pivotLimit = pivotLimit
    this.arena ??= this.makeArena()
    const { group, rigs, traces } = this.arena
    group.visible = rigs[0].rig.visible = true
    rigs[0].plate.visible = player === 'Bruiser'
    rigs[1].plate.visible = !rigs[0].plate.visible
    traces.forEach((t) => t.clear())
    this.course.visible = false
    this.coupe.configure('A')
    this.cameras.forEach((camera) => camera.center(true))
  }

  leaveYard() {
    this.pivotLimit = 0
    this.course.visible = true
    if (this.arena) this.arena.group.visible = this.arena.rigs[0].rig.visible = false
    this.camera.clearViewOffset()
  }

  impact(impact: Impact) {
    this.arena!.traces[impact.shot.shooter].fire(impact)
  }

  duel(
    a: Pair<Pose>,
    b: Pair<Pose>,
    state: Pair<CarState>,
    brakes: Pair<boolean>,
    alpha: number,
    elapsed: number,
    stations: readonly Station[],
    split: boolean,
    preview: boolean,
    finished: boolean,
  ) {
    const { rival, rigs, traces } = this.arena!
    const cars = [this.coupe, rival]
    cars.forEach((car, i) => {
      car.update(a[i], b[i], alpha, brakes[i])
      rigs[i].barrel.rotation.y = -state[i].offset
      if (finished) traces[i].clear()
      else traces[i].update(elapsed)
    })
    if (!preview) {
      if (this.camera.view?.enabled) this.camera.clearViewOffset()
      this.draw(split ? cars : [this.coupe], finished ? 0 : elapsed, finished ? [] : stations)
      return
    }
    this.renderer.setScissorTest(false)
    const pos = this.coupe.root.position
    this.camera.position
      .set(-3.6, 1.53, -4.7)
      .multiplyScalar(Math.max(1, (1.58 * innerHeight) / innerWidth))
      .add(pos)
    this.camera.lookAt(pos)
    this.camera.setViewOffset(
      innerWidth,
      innerHeight,
      -Math.min(innerWidth * 0.24, 236),
      0,
      innerWidth,
      innerHeight,
    )
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).add(new T.Vector3(38, 36, -12))
    this.renderer.setViewport(0, 0, innerWidth, innerHeight)
    this.renderer.render(this.scene, this.camera)
  }

  render(a: Pose, b: Pose, alpha: number, elapsed: number, station: Station, braking: boolean) {
    this.coupe.update(a, b, alpha, braking)
    this.draw([this.coupe], elapsed, [station])
  }

  fleet(count: number) {
    return Array.from({ length: count }, (_, i) => (i === 0 ? this.coupe : new Coupe(this.scene)))
  }

  draw(cars: Coupe[], elapsed = 0, stations: readonly Station[] = []) {
    const width = innerWidth / (cars.length > 1 ? 2 : 1)
    const height = innerHeight / (cars.length === 4 ? 2 : 1)
    this.renderer.setScissorTest(cars.length > 1)
    if (this.camera.aspect !== width / height) {
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
    }
    cars.forEach((car, i) => {
      const x = (i % 2) * width,
        y = Math.floor(i / 2) * height
      this.renderer.setViewport(x, y, width, height)
      if (cars.length > 1) this.renderer.setScissor(x, y, width, height)
      this.chase(car, this.cameras[i], elapsed, stations[i]?.dx ?? 0, stations[i]?.dy ?? 0)
      this.renderer.render(this.scene, this.camera)
    })
  }

  private chase(car: Coupe, state: CameraState, elapsed: number, dx: number, dy: number) {
    const root = car.root
    const pos = root.position
    const target = new T.Euler().setFromQuaternion(root.quaternion, 'YXZ').y
    state.heading ??= target
    const error = target - state.heading
    state.heading += Math.atan2(Math.sin(error), Math.cos(error)) * (1 - Math.exp(-elapsed * 7))
    if (dx || dy) {
      state.yaw += dx
      // Chase holds the requested gun bearing at its stops. Orbit still allows a full look around.
      if (this.pivotLimit && !state.orbit)
        state.yaw = T.MathUtils.clamp(state.yaw, -this.pivotLimit, this.pivotLimit)
      state.pitch = T.MathUtils.clamp(state.pitch + dy, -0.23, 0.77)
      state.delay = 2
    } else if (!state.orbit) {
      state.delay -= elapsed
      if (state.delay < 0) {
        if (!this.pivotLimit)
          state.yaw = Math.atan2(Math.sin(state.yaw), Math.cos(state.yaw)) * Math.exp(-5 * elapsed)
        state.pitch *= Math.exp(-5 * elapsed)
      }
    }
    const combat = !this.course.visible
    const reach = (combat ? 8.45 : 7.14) * Math.max(1, 1.24 / this.camera.aspect)
    this.camera.position
      .copy(chaseOffset(state.heading, state.yaw, state.pitch + (combat ? 0.165 : 0)))
      .multiplyScalar(reach)
      .add(pos)
    this.camera.position.y = Math.max(combat ? 2.25 : 0.69, this.camera.position.y)
    this.camera.lookAt(pos.x, pos.y + (combat ? 1.36 : 0.93), pos.z)
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).add(new T.Vector3(38, 36, -12))
  }
}
