import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MOTIONS, FX_POOL, sample, stepCount, MOTION_FPS } from '../shared/motion.js'
import { LEVELS } from '../shared/streak.js'

const NAMES = Object.keys(MOTIONS)

test('every level icon, the trophy and the sad face have a motion', () => {
  for (const icon of LEVELS.map(l => l.icon).concat(['trophy', 'sad'])) {
    assert.ok(MOTIONS[icon], `missing motion for ${icon}`)
  }
})

test('every motion ends exactly at rest (no jump when it stops)', () => {
  for (const name of NAMES) {
    for (const t of [1, 1.5]) {
      const s = sample(name, t)
      assert.deepEqual([s.dx, s.dy, s.rot, s.alpha, s.fx.length], [0, 0, 0, 1, 0], `${name} at t=${t}`)
    }
    // The last sampled step before rest is already very close to rest.
    const n = stepCount(name)
    const s = sample(name, (n - 1) / n)
    assert.ok(Math.abs(s.dx) < 1 && Math.abs(s.dy) < 1 && Math.abs(s.rot) < 1, `${name} lands smoothly`)
  }
})

test('all poses are finite, alpha stays 0..1, extras fit the pool', () => {
  for (const name of NAMES) {
    const n = stepCount(name)
    assert.ok(n >= MOTION_FPS && n <= MOTION_FPS * 2, `${name} lasts 1–2 s`)
    for (let i = 0; i <= n; i++) {
      const s = sample(name, i / n)
      for (const v of [s.dx, s.dy, s.rot, s.alpha]) assert.ok(Number.isFinite(v), `${name} step ${i}`)
      assert.ok(s.alpha >= 0 && s.alpha <= 1)
      const counts = {}
      for (const p of s.fx) {
        counts[p.kind] = (counts[p.kind] || 0) + 1
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y))
      }
      for (const k in counts) assert.ok(counts[k] <= FX_POOL[k], `${name} uses at most ${FX_POOL[k]} ${k}`)
    }
  }
})

test('unknown icon means no movement', () => {
  assert.deepEqual(sample('nope', 0.5), { dx: 0, dy: 0, rot: 0, alpha: 1, fx: [] })
  assert.equal(stepCount('nope'), 0)
})
