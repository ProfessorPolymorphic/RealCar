import * as T from 'three'
import { mesh, texture } from './shapes.ts'

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// A tileable noise field supplies broad cloud shapes and fine asphalt variation.
function noise(size: number, random: () => number) {
  const grid = Array.from({ length: size * size }, random)
  const v = (x: number, y: number) => grid[(y % size) * size + (x % size)]
  return (u: number, t: number) => {
    const x = u * size,
      y = t * size
    const i = Math.floor(x),
      j = Math.floor(y)
    const mix = T.MathUtils.lerp
    return mix(mix(v(i, j), v(i + 1, j), x - i), mix(v(i, j + 1), v(i + 1, j + 1), x - i), y - j)
  }
}

export function pavement() {
  const random = randomSource(17)
  const fields = [4, 16, 64, 128].map((n) => noise(n, random))
  const map = texture(1024, 1024, (c) => {
    const image = c.createImageData(1024, 1024)
    for (let j = 0; j < 1024; j++)
      for (let i = 0; i < 1024; i++) {
        const k = (j * 1024 + i) * 4
        const shade = 42 + random() * 46 + fields.reduce((n, f) => n + f(i / 1024, j / 1024) * 9, 0)
        image.data.set([shade, shade + 1, shade + 3, 255], k)
      }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 80; i++) {
      c.fillStyle = 'rgba(52,40,32,0.06)'
      c.fillRect(random() * 1024, random() * 1024, random() * 13, random() * 184)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(100, 100)
  return new T.MeshStandardMaterial({ map, roughness: 1 })
}

function skyTexture() {
  const random = randomSource(27)
  const fields = [10, 20, 40, 80, 160, 320].map((n) => noise(n, random))
  const w = 2048,
    h = 1024
  const sky = texture(w, h, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#125297')
    gradient.addColorStop(0.35, '#328add')
    gradient.addColorStop(0.462, '#97d0f3')
    gradient.addColorStop(0.5, '#ffe9cb')
    gradient.addColorStop(0.52, '#977960')
    gradient.addColorStop(0.68, '#524544')
    gradient.addColorStop(1, '#272123')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    const img = c.getImageData(0, 0, w, h / 2)
    for (let j = 50; j < h / 2; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4
        const alt = (h / 2 - j) / h
        const v = 0.065 / (alt + 0.025)
        let value = 0
        for (let n = 0; n < fields.length; n++) value += 0.61 ** n * fields[n](i / w, v * 0.33)
        const strength = T.MathUtils.smoothstep(value, 1.36, 1.95) * Math.min(0.88, alt * 17)
        const color = 211 + value * 21
        for (let ch = 0; ch < 3; ch++) img.data[k + ch] = T.MathUtils.lerp(img.data[k + ch], color, strength)
      }
    c.putImageData(img, 0, 0)
  })
  sky.mapping = T.EquirectangularReflectionMapping
  return sky
}

export function landscape(scene: T.Scene) {
  const sky = skyTexture()
  scene.background = sky
  scene.environment = sky
  scene.environmentIntensity = 0.52
  scene.fog = new T.FogExp2(0xf2d7bc, 0.00122)
  const random = randomSource(322)
  const vertices: number[] = [],
    colors: number[] = []
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
  const rockColors = [0xb97d56, 0xaa6045, 0xc2744c, 0xac5940, 0xdd9262, 0x914e39, 0xbb6746, 0xc8875e]
  // Broken rings with a common profile give the sandstone cliffs their strata.
  for (let n = 0; n < 66; n++) {
    const angle = n * 2.4
    const distance = 650 + random() * 265
    const x = distance * Math.cos(angle),
      z = distance * Math.sin(angle)
    const height = 32 + random() ** 2 * 130
    const width = 85 + random() * 148
    const sides = 45
    const ring = Array.from({ length: sides }, (_, i) => {
      const a = (i * 2 * Math.PI) / sides
      const r = width * (0.85 + random() * 0.23)
      return [r * Math.sin(a), r * Math.cos(a), random() * 0.077]
    })
    let last: number[][] = []
    const profile = [
      [-0.18, 1.25],
      [0.31, 0.81],
      [0.35, 0.78],
      [0.39, 0.78],
      [0.47, 0.74],
      [0.5, 0.73],
      [0.88, 0.66],
      [0.94, 0.61],
      [1, 0.6],
      [1, 0],
    ]
    profile.forEach(([h, r], level) => {
      const next = ring.map(([dx, dz, dy]) => [x + dx * r, height * (h + dy * r), z + dz * r])
      if (level)
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides
          vertices.push(...last[i], ...last[j], ...next[j], ...last[i], ...next[j], ...next[i])
          const col = new T.Color(rockColors[(level - 1) % rockColors.length]).multiplyScalar(
            0.71 + random() * 0.53,
          )
          for (let v = 0; v < 6; v++) colors.push(col.r, col.g, col.b)
        }
      last = next
    })
  }
  const cliffs = new T.BufferGeometry()
  cliffs.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  cliffs.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cliffs.computeVertexNormals()
  mesh(scene, material, cliffs)
}
