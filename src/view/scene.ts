import * as T from 'three'
import type { Pose } from '../sim/world.ts'
import { Coupe } from './coupe.ts'
import { depot, hardware, Trace } from './yard.ts'
import type { Impact } from '../combat/match.ts'
import type { Pair, CarState } from '../combat/duel.ts'
import type { Build } from '../combat/yard.ts'
import { course } from './course.ts'

// Positive look input aims right and down. The orbiting eye moves left and up.
export function chaseOffset(heading: number, lookRight: number, lookDown: number) {
  const angle = heading - lookRight
  const elev = 0.295 + lookDown
  return new T.Vector3(Math.sin(angle) * Math.cos(elev), Math.sin(elev), Math.cos(angle) * Math.cos(elev))
}

export class View {
  private scene = new T.Scene()
  private sun = new T.DirectionalLight(0xffebcf, 2.65)
  private camera = new T.PerspectiveCamera(54, 1, 0.05, 1700)
  private renderer: T.WebGLRenderer
  readonly coupe: Coupe
  private course: T.Group
  private arena?: ReturnType<View['makeArena']>
  orbit = false
  private pivotLimit = 0
  private yaw = 0
  private pitch = 0
  private delay = 0
  private heading = 0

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
    this.scene.add(new T.HemisphereLight(0xfffaff, 0xc69a79, 1.38), this.sun, this.sun.target)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    Object.assign(this.sun.shadow.camera, { left: -28, right: 28, bottom: -28, top: 28, near: 1, far: 150 })
    this.sun.shadow.normalBias = 0.014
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
    this.center(true)
  }

  leaveYard() {
    this.pivotLimit = 0
    this.course.visible = true
    if (this.arena) this.arena.group.visible = this.arena.rigs[0].rig.visible = false
    this.camera.clearViewOffset()
  }

  get look() {
    return this.yaw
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
    dx: number,
    dy: number,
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
      if (finished) this.draw([this.coupe])
      else this.draw([this.coupe], elapsed, dx, dy)
      return
    }
    const pos = this.coupe.root.position
    this.camera.position
      .set(-3.6, 1.53, -4.7)
      .multiplyScalar(Math.max(1, 1.58 / this.camera.aspect))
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
    this.sun.position.copy(pos).add(new T.Vector3(34, 44, -26))
    this.renderer.setViewport(0, 0, innerWidth, innerHeight)
    this.renderer.render(this.scene, this.camera)
  }

  center(reset = false) {
    this.orbit = false
    this.delay = this.yaw = this.pitch = 0
    if (reset) this.heading = 0
  }

  render(a: Pose, b: Pose, alpha: number, elapsed: number, dx: number, dy: number, braking: boolean) {
    this.coupe.update(a, b, alpha, braking)
    this.draw([this.coupe], elapsed, dx, dy)
  }

  fleet(count: number) {
    return Array.from({ length: count }, (_, i) => (i === 0 ? this.coupe : new Coupe(this.scene)))
  }

  draw(cars: Coupe[], elapsed = 0, dx = 0, dy = 0) {
    const split = cars.length === 4
    const width = innerWidth / (split ? 2 : 1),
      height = innerHeight / (split ? 2 : 1)
    this.renderer.setScissorTest(split)
    cars.forEach((car, i) => {
      const x = (i % 2) * width,
        y = Math.floor(i / 2) * height
      this.renderer.setViewport(x, y, width, height)
      if (split) this.renderer.setScissor(x, y, width, height)
      this.chase(car, elapsed, dx, dy)
      this.renderer.render(this.scene, this.camera)
    })
  }

  private chase(car: Coupe, elapsed: number, dx: number, dy: number) {
    const root = car.root
    const pos = root.position
    const target = new T.Euler().setFromQuaternion(root.quaternion, 'YXZ').y
    const error = target - this.heading
    this.heading += Math.atan2(Math.sin(error), Math.cos(error)) * (1 - Math.exp(-elapsed * 7))
    if (dx || dy) {
      this.yaw += dx
      // Chase holds the requested gun bearing at its stops. Orbit still allows a full look around.
      if (this.pivotLimit && !this.orbit)
        this.yaw = T.MathUtils.clamp(this.yaw, -this.pivotLimit, this.pivotLimit)
      this.pitch = T.MathUtils.clamp(this.pitch + dy, -0.23, 0.77)
      this.delay = 2
    } else if (!this.orbit) {
      this.delay -= elapsed
      if (this.delay < 0) {
        if (!this.pivotLimit)
          this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * Math.exp(-5 * elapsed)
        this.pitch *= Math.exp(-5 * elapsed)
      }
    }
    const combat = !this.course.visible
    const reach = (combat ? 8.45 : 7.14) * Math.max(1, 1.24 / this.camera.aspect)
    this.camera.position
      .copy(chaseOffset(this.heading, this.yaw, this.pitch + (combat ? 0.165 : 0)))
      .multiplyScalar(reach)
      .add(pos)
    this.camera.position.y = Math.max(combat ? 2.25 : 0.69, this.camera.position.y)
    this.camera.lookAt(pos.x, pos.y + (combat ? 1.36 : 0.93), pos.z)
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).add(new T.Vector3(34, 44, -26))
  }
}
