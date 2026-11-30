/**
 * Code-driven icon animations. Pure JS (no Zepp imports), tested in Node.
 *
 * Each motion only moves, rotates and fades the existing icon (dx, dy, rot, alpha)
 * plus a few optional extras (fx): sparkle/tear images or colored confetti dots.
 * Units are mockup pixels (466px screen), relative to the icon's center; rot is
 * in degrees, clockwise. The page samples a motion ~30 times a second for about
 * a second, then stops: no frame images and nothing running afterwards.
 */

export const MOTION_FPS = 30

const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const decay = (t, k) => Math.exp(-k * t)
const clamp01 = t => Math.max(0, Math.min(1, t))
function bounceOut(t) {
  const n = 7.5625, d = 2.75
  if (t < 1 / d) return n * t * t
  if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75 }
  if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375 }
  t -= 2.625 / d
  return n * t * t + 0.984375
}
const CONFETTI = [0xffc94d, 0xff5c9a, 0x4da3ff, 0x5ee38b, 0xb98cff, 0xff8a3d]

// pivot: rotation point inside the 96px icon box (mockup px from its top-left).
export const MOTIONS = {
  // 👊 Knock knock: two quick knocks, then a little shake.
  fist: {
    dur: 1.1, pivot: [48, 70],
    f: t => {
      const knock = c => Math.max(0, 1 - Math.abs(t - c) / 0.08)
      const rot = t > 0.45 ? 14 * Math.sin((t - 0.45) * 30) * decay(t - 0.45, 6) : 0
      return { dy: -10 * (knock(0.12) + knock(0.32)), rot }
    },
  },
  // 🌱 Breeze: pops up a little and sways.
  seedling: {
    dur: 1.4, pivot: [48, 92],
    f: t => ({ dy: t < 0.2 ? 18 * (1 - ease(t / 0.2)) : 0, rot: 12 * Math.sin(t * 13) * decay(t, 2.2), alpha: Math.min(1, t / 0.15) }),
  },
  // 🔥 Hot hops: three bouncy hops with a flicker tilt.
  fire: {
    dur: 1.2, pivot: [48, 90],
    f: t => ({ dy: -16 * Math.abs(Math.sin(t * Math.PI * 3)) * decay(t, 1.4), rot: 7 * Math.sin(t * 40) * decay(t, 2) }),
  },
  // 💪 Pump: two flexes from the elbow.
  muscle: {
    dur: 1.2, pivot: [30, 78],
    f: t => {
      const pump = c => Math.max(0, 1 - Math.abs(t - c) / 0.17)
      return { rot: -16 * (ease(pump(0.25)) + ease(pump(0.65))), dy: -4 * (pump(0.25) + pump(0.65)) }
    },
  },
  // 🚀 Liftoff: rumbles, blasts off, lands back.
  rocket: {
    dur: 1.6, pivot: [48, 48],
    f: t => {
      if (t < 0.35) return { dx: 2.5 * Math.sin(t * 157), dy: 2 * Math.sin(t * 211 + 1) }
      if (t < 0.6) { const k = ease((t - 0.35) / 0.25); return { dx: 90 * k, dy: -100 * k, alpha: 1 - k } }
      const k = ease((t - 0.6) / 0.4)
      return { dx: -50 * (1 - k), dy: 60 * (1 - k), alpha: k }
    },
  },
  // 💎 Bling: rocks side to side with twinkling sparkles.
  gem: {
    dur: 1.4, pivot: [48, 60],
    f: t => {
      const fx = []
      ;[[-44, -30, 0], [44, -16, 0.22], [-28, 40, 0.44]].forEach(([x, y, d]) => {
        const p = (t * 1.4 - d) / 0.7
        if (p > 0 && p < 1) fx.push({ kind: 'sparkle', x, y, alpha: Math.sin(p * Math.PI) })
      })
      return { rot: 9 * Math.sin(t * 14) * decay(t, 2), fx }
    },
  },
  // 👑 Crowning: drops in from above and lands with a bounce.
  crown: {
    dur: 1.1, pivot: [48, 80],
    f: t => ({
      dy: -70 * (1 - bounceOut(Math.min(1, t / 0.75))),
      alpha: Math.min(1, t / 0.2),
      rot: t > 0.75 ? 6 * Math.sin((t - 0.75) * 30) * decay(t - 0.75, 8) : 0,
    }),
  },
  // 🏆 Victory jump: jumps for joy with a confetti burst.
  trophy: {
    dur: 1.4, pivot: [48, 90],
    f: t => {
      const jump = t < 0.5 ? Math.sin((t / 0.5) * Math.PI) : 0
      const land = t >= 0.5 ? 4 * Math.sin((t - 0.5) * 25) * decay(t - 0.5, 7) : 0
      const fx = []
      const p = (t - 0.3) / 0.7
      if (p > 0 && p < 1) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2
          const r = (60 + (i % 3) * 12) * (1 - Math.pow(1 - p, 2))
          fx.push({
            kind: 'dot', x: Math.cos(a) * r, y: Math.sin(a) * r + 30 * p * p,
            color: CONFETTI[i % CONFETTI.length], size: i % 2 ? 7 : 9, alpha: p > 0.6 ? (1 - p) / 0.4 : 1,
          })
        }
      }
      return { dy: -24 * jump + land, rot: t < 0.5 ? -6 * jump : 0, fx }
    },
  },
  // 😢 Tear: droops a little while a tear rolls down.
  sad: {
    dur: 1.6, pivot: [48, 90],
    f: t => {
      const droop = Math.sin(Math.min(1, t / 0.8) * (Math.PI / 2)) * (1 - Math.max(0, t - 0.8) / 0.2)
      const p = (t - 0.15) / 0.8
      const fx = p > 0 && p < 1 ? [{ kind: 'tear', x: 16, y: 6 + 36 * ease(p), alpha: p > 0.85 ? (1 - p) / 0.15 : 1 }] : []
      return { dy: 5 * droop, rot: -5 * droop, fx }
    },
  },
}

/** Most extras a motion shows at once, so the page can create them up front. */
export const FX_POOL = { sparkle: 3, tear: 1, dot: 12 }

const REST = { dx: 0, dy: 0, rot: 0, alpha: 1, fx: [] }

/**
 * Pose of `name` at time t (0..1). Movement eases out over the last 15% so the
 * icon always lands exactly at rest; t >= 1 (or an unknown name) is the rest pose.
 */
export function sample(name, t) {
  const m = MOTIONS[name]
  if (!m || !(t < 1)) return { ...REST }
  t = clamp01(t)
  const s = m.f(t) || {}
  const settle = t > 0.85 ? 1 - ease((t - 0.85) / 0.15) : 1
  return {
    dx: (s.dx || 0) * settle,
    dy: (s.dy || 0) * settle,
    rot: (s.rot || 0) * settle,
    alpha: s.alpha === undefined ? 1 : clamp01(s.alpha),
    fx: s.fx || [],
  }
}

/** Number of updates for one play at MOTION_FPS. */
export function stepCount(name) {
  const m = MOTIONS[name]
  return m ? Math.round(m.dur * MOTION_FPS) : 0
}
