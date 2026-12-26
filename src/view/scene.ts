import * as T from 'three'
import type { Pose } from '../sim/world.ts'
import { Coupe } from './coupe.ts'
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
  orbit = false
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
    course(this.scene)
    this.coupe = new Coupe(this.scene)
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
      this.pitch = T.MathUtils.clamp(this.pitch + dy, -0.23, 0.77)
      this.delay = 2
    } else if (!this.orbit) {
      this.delay -= elapsed
      if (this.delay < 0) {
        this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * Math.exp(-5 * elapsed)
        this.pitch *= Math.exp(-5 * elapsed)
      }
    }
    const reach = 7.14 * Math.max(1, 1.24 / this.camera.aspect)
    this.camera.position
      .copy(chaseOffset(this.heading, this.yaw, this.pitch))
      .multiplyScalar(reach)
      .add(pos)
    this.camera.position.y = Math.max(0.69, this.camera.position.y)
    this.camera.lookAt(pos.x, pos.y + 0.93, pos.z)
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).add(new T.Vector3(34, 44, -26))
  }
}
