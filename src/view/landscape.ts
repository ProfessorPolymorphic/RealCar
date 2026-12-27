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
        const shade = 37 + random() * 63 + fields.reduce((n, f) => n + f(i / 1024, j / 1024) * 11, 0)
        image.data.set([shade, shade + 1, shade + 3, 255], k)
      }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 80; i++) {
      c.fillStyle = 'rgba(52,40,32,0.06)'
      c.fillRect(random() * 1024, random() * 1024, random() * 13, random() * 184)
    }
    // Short branching cracks and worn aggregate. Leave the tile edges continuous.
    for (let i = 0; i < 65; i++) {
      let x = random() * 1024,
        y = random() * 1024
      let angle = random() * Math.PI * 2
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 16; j++) {
        angle += random() - 0.5
        x += Math.cos(angle) * random() * 11
        y += Math.sin(angle) * random() * 11
        c.lineTo(x, y)
      }
      c.lineWidth = 3
      c.strokeStyle = '#cabc9a20'
      c.stroke()
      c.lineWidth = 1.4
      c.strokeStyle = '#15120d7f'
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(100, 100)
  return new T.MeshStandardMaterial({ map, roughness: 0.86, bumpMap: map, bumpScale: 0.012 })
}

function skyTexture() {
  const random = randomSource(27)
  const fields = [10, 20, 40, 80, 160, 320].map((n) => noise(n, random))
  const w = 2048,
    h = 1024
  const sky = texture(w, h, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#125297')
    gradient.addColorStop(0.35, '#186db2')
    gradient.addColorStop(0.454, '#60afe4')
    gradient.addColorStop(0.497, '#ffe6c3')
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
        const v = 0.17 / (alt + 0.021)
        let value = 0
        for (let n = 0; n < fields.length; n++) value += 0.61 ** n * fields[n]((i / w) * 4, v * 0.19)
        const strength = T.MathUtils.smoothstep(value, 1.28, 1.61) * Math.min(0.95, alt * 31)
        const color = 128 + value * 77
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
  scene.environmentIntensity = 0.68
  scene.fog = new T.FogExp2(0xeacfba, 0.00108)
  const random = randomSource(322)
  const vertices: number[] = [],
    colors: number[] = []
  // Lithified layers vary in color and erode at different rates.
  const fields = [4, 10, 25, 56, 125, 250].map((n) => noise(n, random))
  const rock = texture(512, 512, (ctx) => {
    const image = ctx.createImageData(512, 512)
    for (let y = 0; y < 512; y++) {
      const seam = random() * 12 + (Math.sin(y * 0.117) > 0.8 ? 28 : 0)
      for (let x = 0; x < 512; x++) {
        const u = x / 512,
          v = y / 512
        const height = v + fields[1](u, v) * 0.034
        const grit = fields.reduce((sum, field, i) => sum + (field(u, height) - 0.5) * (60 - 5 * i), 0)
        const stratum = Math.sin(83 * height) + Math.sin(268 * height)
        const tone = 208 + grit + stratum * 13 - seam + random() * 24
        image.data.set([tone, tone, tone, 255], (y * 512 + x) * 4)
      }
    }
    ctx.putImageData(image, 0, 0)
  })
  rock.wrapS = rock.wrapT = T.RepeatWrapping
  const material = new T.MeshStandardMaterial({
    map: rock,
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  })
  const rockColors = [0xb97d56, 0xaa6045, 0xc2744c, 0xac5940, 0xdd9262, 0x914e39, 0xbb6746, 0xc8875e]
  // Broken rings with a common profile give the sandstone cliffs their strata.
  for (let n = 0; n < 66; n++) {
    const angle = n * 2.4
    const distance = 650 + random() * 265
    const x = distance * Math.cos(angle),
      z = distance * Math.sin(angle)
    const height = 28 + random() ** 2 * 105
    const width = 85 + random() * 148
    const sides = 84
    const ring = Array.from({ length: sides }, (_, i) => {
      const a = (i * 2 * Math.PI) / sides
      const r = width * (0.9 + Math.sin(7 * a) * 0.05 + Math.sin(19 * a) * 0.034 + random() * 0.1)
      return [r * Math.sin(a), r * Math.cos(a), random() * 0.044 + Math.sin(3 * a) * 0.036]
    })
    let last: number[][] = []
    const profile = [
      [-0.18, 1.25],
      [0.13, 0.96],
      [0.31, 0.81],
      [0.35, 0.78],
      [0.39, 0.78],
      [0.47, 0.74],
      [0.5, 0.73],
      [0.69, 0.7],
      [0.73, 0.67],
      [0.88, 0.66],
      [0.94, 0.61],
      [1, 0.6],
      [1, 0],
    ]
    profile.forEach(([h, r], level) => {
      const next = ring.map(([dx, dz, dy]) => {
        const radius = r * (1 + (random() - 0.5) * 0.039)
        return [x + dx * radius, height * (h + dy * r), z + dz * radius]
      })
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
  const uv: number[] = []
  for (let i = 0; i < vertices.length; i += 3)
    uv.push((vertices[i] + vertices[i + 2]) / 83, vertices[i + 1] / 65)
  cliffs.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cliffs.computeVertexNormals()
  mesh(scene, material, cliffs)

  // A low belt of broken rock beyond the outer crash barriers.
  const foothills = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial(), 1800)
  const stone = new T.Object3D()
  for (let i = 0; i < foothills.count; i++) {
    const d = 525 + random() * 72,
      along = random() * 1140 - 570
    const sign = i % 2 ? 1 : -1
    stone.position.set(i % 4 < 2 ? sign * d : along, -1, i % 4 < 2 ? along : sign * d)
    stone.rotation.y = random() * Math.PI
    stone.scale.set(4 + random() * 20, 1.5 + random() ** 3 * 14, 5 + random() * 13)
    stone.updateMatrix()
    foothills.setMatrixAt(i, stone.matrix)
    foothills.setColorAt(i, new T.Color(i % 3 ? 0x936443 : 0x786440).multiplyScalar(0.6 + random() * 0.65))
  }
  scene.add(foothills)
}
