// Renders the ORBIT app icons without any image dependencies.
// Run with: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = resolve(ROOT, 'public/icons')

const BG = [9, 13, 19]
const GLOW = [23, 34, 49]
const GOLD = [210, 180, 122]
const GOLD_LIGHT = [232, 213, 171]
const GOLD_DARK = [184, 150, 92]

const SS = 4 // supersampling per axis

/* ------------------------------------------------------------------ PNG ---- */

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([length, body, crc])
}

function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  header[10] = 0
  header[11] = 0
  header[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* ------------------------------------------------------------- geometry ---- */

const clamp01 = (value) => Math.min(1, Math.max(0, value))
const mix = (a, b, t) => a + (b - a) * t

function roundedRectDistance(x, y, size, radius) {
  const half = size / 2
  const qx = Math.abs(x - half) - (half - radius)
  const qy = Math.abs(y - half) - (half - radius)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  return outside + Math.min(Math.max(qx, qy), 0) - radius
}

function drawIcon(size, { maskable = false } = {}) {
  const S = size * SS
  const pixels = new Float32Array(S * S * 4) // premultiplied RGBA, 0..1

  const center = S / 2
  const scale = maskable ? 0.72 : 1
  const planet = center + (maskable ? 0 : 0)
  const planetR = S * 0.115 * scale
  const ringR = S * 0.305 * scale
  const ringW = S * 0.014 * scale
  const orbitRx = S * 0.405 * scale
  const orbitRy = S * 0.158 * scale
  const orbitW = S * 0.021 * scale
  const moonR = S * 0.034 * scale
  const corner = maskable ? 0 : size * SS * 0.22

  const angle = (-28 * Math.PI) / 180
  const cosA = Math.cos(angle)
  const sinA = Math.sin(angle)
  const moonAngle = 0.72
  const moonX = center + orbitRx * Math.cos(moonAngle) * cosA - orbitRy * Math.sin(moonAngle) * sinA
  const moonY = center + orbitRx * Math.cos(moonAngle) * sinA + orbitRy * Math.sin(moonAngle) * cosA

  const setPixel = (x, y, r, g, b, a) => {
    if (a <= 0) return
    const i = (y * S + x) * 4
    pixels[i] = r * a + pixels[i] * (1 - a)
    pixels[i + 1] = g * a + pixels[i + 1] * (1 - a)
    pixels[i + 2] = b * a + pixels[i + 2] * (1 - a)
    pixels[i + 3] = a + pixels[i + 3] * (1 - a)
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const px = x + 0.5
      const py = y + 0.5

      const roundedInside =
        maskable || roundedRectDistance(px, py, S, corner) <= 0
      if (!roundedInside) continue

      // Base: near-black navy with a soft top glow and a faint gold aura.
      const glowD = Math.hypot(px - center, py - S * 0.3) / (S * 0.72)
      const glowT = Math.pow(clamp01(1 - glowD), 2.1) * 0.95
      let r = mix(BG[0], GLOW[0], glowT)
      let g = mix(BG[1], GLOW[1], glowT)
      let b = mix(BG[2], GLOW[2], glowT)

      const auraD = Math.hypot(px - planet, py - planet) / (S * 0.46)
      const auraT = Math.pow(clamp01(1 - auraD), 3) * 0.25
      r = mix(r, GOLD[0], auraT * 0.5)
      g = mix(g, GOLD[1], auraT * 0.5)
      b = mix(b, GOLD[2], auraT * 0.5)

      // Vignette keeps the icon grounded on light and dark launchers.
      const edge = Math.hypot(px - center, py - center) / (S * 0.72)
      const vignette = 1 - Math.pow(clamp01((edge - 0.55) / 0.45), 2) * 0.5
      r *= vignette
      g *= vignette
      b *= vignette

      setPixel(x, y, r / 255, g / 255, b / 255, 1)

      // Thin outer orbit line.
      const dRing = Math.abs(Math.hypot(px - planet, py - planet) - ringR)
      if (dRing <= ringW / 2) {
        setPixel(x, y, GOLD[0] / 255, GOLD[1] / 255, GOLD[2] / 255, 0.34)
      }

      // Tilted orbital ellipse.
      const dx = px - planet
      const dy = py - planet
      const u = dx * cosA + dy * sinA
      const v = -dx * sinA + dy * cosA
      const e = (u * u) / (orbitRx * orbitRx) + (v * v) / (orbitRy * orbitRy)
      const gradient = Math.hypot(
        u / (orbitRx * orbitRx),
        v / (orbitRy * orbitRy),
      )
      if (gradient > 0.00001) {
        const dEllipse = Math.abs((e - 1) / (2 * gradient))
        if (dEllipse <= orbitW / 2) {
          setPixel(x, y, GOLD[0] / 255, GOLD[1] / 255, GOLD[2] / 255, 0.78)
        }
      }

      // Planet with a subtle top-left light.
      const dPlanet = Math.hypot(px - planet, py - planet)
      if (dPlanet <= planetR) {
        const light = clamp01(
          0.5 -
            ((px - planet) * 0.35 + (py - planet) * 0.65) / (planetR * 2.2),
        )
        const pr = mix(GOLD_DARK[0], GOLD_LIGHT[0], light)
        const pg = mix(GOLD_DARK[1], GOLD_LIGHT[1], light)
        const pb = mix(GOLD_DARK[2], GOLD_LIGHT[2], light)
        setPixel(x, y, pr / 255, pg / 255, pb / 255, 1)
      }

      // Moon on the orbit path.
      if (Math.hypot(px - moonX, py - moonY) <= moonR) {
        setPixel(x, y, GOLD[0] / 255, GOLD[1] / 255, GOLD[2] / 255, 1)
      }
    }
  }

  // Downsample (premultiplied) to the requested size.
  const out = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * S + (x * SS + sx)) * 4
          r += pixels[i]
          g += pixels[i + 1]
          b += pixels[i + 2]
          a += pixels[i + 3]
        }
      }
      const samples = SS * SS
      const alpha = a / samples
      const offset = (y * size + x) * 4
      out[offset] = Math.round((r / samples / Math.max(alpha, 0.0001)) * 255)
      out[offset + 1] = Math.round((g / samples / Math.max(alpha, 0.0001)) * 255)
      out[offset + 2] = Math.round((b / samples / Math.max(alpha, 0.0001)) * 255)
      out[offset + 3] = Math.round(alpha * 255)
    }
  }
  return out
}

/* ----------------------------------------------------------------- main ---- */

mkdirSync(OUT_DIR, { recursive: true })

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-192.png', size: 192, maskable: true },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: true },
]

for (const target of targets) {
  const pixels = drawIcon(target.size, { maskable: target.maskable })
  const png = encodePng(target.size, target.size, pixels)
  writeFileSync(resolve(OUT_DIR, target.file), png)
  console.log(`${target.file}  ${target.size}x${target.size}  ${(png.length / 1024).toFixed(1)} KB`)
}
