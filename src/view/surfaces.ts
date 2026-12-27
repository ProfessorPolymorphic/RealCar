import * as T from 'three'
import { randomSource } from './landscape.ts'
import { texture } from './shapes.ts'

// One repeatable wear pattern shared by the two cars, barriers and yard hardware.
// Project in local meters after batching so scratches cross adjacent facets.
let wear: T.CanvasTexture | undefined
function finishMap() {
  if (wear) return wear
  const random = randomSource(4521)
  wear = texture(1024, 1024, (c) => {
    c.fillStyle = '#fbfaf7'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 1700; i++) {
      const x = random() * 1024,
        y = random() * 1024
      const r = 3 + random() * 56
      const mark = c.createRadialGradient(x, y, 0, x, y, r)
      mark.addColorStop(0, '#5036220b')
      mark.addColorStop(1, '#50362200')
      c.fillStyle = mark
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 4300; i++) {
      const x = random() * 1024,
        y = random() * 1024
      const length = random() ** 9 * 37 + 1
      const angle = (random() - 0.5) * 1.6
      c.fillStyle = random() < 0.3 ? '#fffae7b0' : '#3a302588'
      for (let j = 0; j < length; j++) {
        const w = 0.3 + random() ** 4 * 3
        c.fillRect(x + j, y + angle * j + random(), w, w)
      }
    }
  })
  wear.wrapS = wear.wrapT = T.RepeatWrapping
  return wear
}

export function weather(group: T.Group, meters: number) {
  const map = finishMap()
  for (const child of group.children) {
    if (!(child instanceof T.Mesh) || !(child.material instanceof T.MeshStandardMaterial)) continue
    const material = child.material
    if (material.map && material.map !== map) continue
    material.map = map
    material.roughnessMap = map
    const { position, normal, uv } = child.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = Math.abs(normal.getX(i)),
        y = Math.abs(normal.getY(i)),
        z = Math.abs(normal.getZ(i))
      const u = x > z && x > y ? position.getZ(i) : position.getX(i)
      const v = y > x && y > z ? position.getZ(i) : position.getY(i)
      uv.setXY(i, u / meters, v / meters)
    }
  }
}
