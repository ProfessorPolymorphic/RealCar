import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { mount, radius, rest, wheels } from '../sim/spec.ts'
import { Coupe } from '../view/coupe.ts'
import { box, mesh, paint, sign } from '../view/shapes.ts'
import { component, lift, type Car, type Component } from './inspection.ts'

function bay(scene: T.Scene) {
  scene.background = new T.Color(0x29333d)
  const key = new T.DirectionalLight(0xfff4df, 3)
  key.position.set(3, 7, -4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.normalBias = 0.005
  scene.add(key, new T.HemisphereLight(0xe1efff, 0xb3a596, 1.75))
  const steel = paint(0x394553)
  const stripe = paint(0xe4ad27)
  box(scene, paint(0x535d66), 24, 0.1, 24, 0, -0.05, 0).receiveShadow = true
  for (const side of [-1, 1]) {
    box(scene, stripe, 0.045, 0.004, 8, side * 1.65, 0, 0)
    box(scene, steel, 0.48, 0.02, 6, side * 0.81, 0, 0)
  }
  const light = new T.MeshBasicMaterial({ color: 0xe3f5ff })
  for (let i = 0; i < 4; i++) {
    const wall = new T.Group()
    wall.rotation.y = i * Math.PI / 2
    scene.add(wall)
    box(wall, steel, 20, 8, 0.1, 0, 4, -10)
    box(wall, stripe, 20, 0.12, 0.1, 0, 1, -9.93)
    for (let x = -9; x <= 9; x += 3) {
      box(wall, paint(0x202832), 0.25, 8, 0.3, x, 4, -9.8)
      box(wall, light, 2, 0.08, 0.1, x + 1.5, 3.6, -9.8)
    }
    mesh(wall, sign('BAY  27', '#202832', '#ffca18'), new T.PlaneGeometry(2, 0.5), 1.5, 2, -9.8)
  }
}

function internals() {
  const engine = new T.Group()
  const driver = new T.Group()
  const ballast = new T.Group()
  const metal = paint(0x586475, 0.4)
  const red = paint(0xd93c21)
  const gold = paint(0xffb818)
  box(engine, metal, 0.48, 0.4, 0.76, 0, -0.09, 0)
  for (const side of [-1, 1]) {
    box(engine, red, 0.23, 0.23, 0.8, side * 0.22, 0.13, 0).rotation.z = -side * 0.5
    box(ballast, gold, 0.06, 0.17, 0.57, side * 0.36, 0, 0)
  }
  box(engine, metal, 0.18, 0.17, 0.55, 0, 0.2, 0)
  box(ballast, metal, 1.04, 0.16, 0.56, 0, 0, 0)
  box(driver, paint(0x24599a), 0.42, 0.44, 0.26, 0, -0.11, 0)
  mesh(driver, gold, new T.SphereGeometry(0.145), 0, 0.21, 0)
  box(driver, metal, 0.24, 0.075, 0.1, 0, 0.22, -0.1)
  return { engine, driver, ballast }
}

export function workshop(canvas: HTMLCanvasElement, select: (key: Component) => void) {
  const scene = new T.Scene()
  bay(scene)
  const coupe = new Coupe(scene)
  const origin = radius + rest - mount - 0.08
  const pose = {
    position: { x: 0, y: origin, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    speed: 0, rpm: 0, gear: 1, torque: 0, angle: 0,
    wheels: wheels.map(() => ({
      compression: 0.08, load: 0, contact: true, slip: 0, spin: 0, side: 0, forward: 0,
    })),
  }
  coupe.update(pose, pose, 0, false)
  // Coupe batches body panels directly into the root. Wheel groups stay visible.
  const panels = coupe.root.children.filter(child => child instanceof T.Mesh)
  for (const side of [-1, 1]) {
    box(coupe.root, paint(0x424b54), 0.13, 0.13, 3.6, side * 0.48, -0.26, 0)
  }
  const parts = { shell: coupe.root, ...internals() }
  scene.add(parts.engine, parts.driver, parts.ballast)

  const renderer = new T.WebGLRenderer({ canvas })
  renderer.shadowMap.enabled = true
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 50)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.maxPolarAngle = Math.PI / 2 - 0.04
  controls.minDistance = 2.5
  controls.maxDistance = 9
  const composer = new EffectComposer(renderer)
  const outline = new OutlinePass(new T.Vector2(1, 1), scene, camera)
  outline.visibleEdgeColor.set(0x42eaff)
  outline.hiddenEdgeColor.set(0x21bdff)
  outline.edgeStrength = 4
  outline.edgeThickness = 1.5
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(outline)
  composer.addPass(new OutputPass())
  controls.addEventListener('change', () => composer.render())
  const reset = () => {
    controls.target.set(0, 0.96, 0)
    camera.position.set(-5.4, 3.1, -4.65)
    controls.update()
  }
  reset()
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    camera.aspect = w / h
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.31, 0.43 / camera.aspect)))
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    composer.render()
  }).observe(canvas)

  const ray = new T.Raycaster()
  const start = new T.Vector2()
  canvas.addEventListener('pointerdown', e => start.set(e.clientX, e.clientY))
  canvas.addEventListener('pointerup', e => {
    if (e.button !== 0 || start.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 4) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(
      2 * (e.clientX - rect.left) / rect.width - 1,
      1 - 2 * (e.clientY - rect.top) / rect.height,
    ), camera)
    const targets: T.Mesh[] = []
    for (const group of Object.values(parts)) {
      group.traverseVisible(obj => { if (obj instanceof T.Mesh) targets.push(obj) })
    }
    const hit = ray.intersectObjects(targets, false)[0]
    if (!hit) return
    for (const key of Object.keys(parts) as Component[]) {
      if (parts[key].getObjectById(hit.object.id)) select(key)
    }
  })

  return {
    reset,
    show(car: Car, selected: Component, exploded: boolean, hidden: boolean) {
      for (const panel of panels) panel.visible = !hidden
      parts.ballast.visible = false
      for (const part of car.parts) {
        const key = component(part)
        if (key === 'shell') continue
        const group = parts[key]
        group.visible = true
        group.position.set(0, origin + part.y + lift(part, exploded), part.z)
      }
      outline.selectedObjects = [parts[selected]]
      composer.render()
    },
  }
}
