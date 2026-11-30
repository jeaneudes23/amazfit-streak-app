import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayNumber, createState, endStreak } from '../shared/streak.js'
import { monthView, shiftMonth, monthOf, firstDataDay, summaryText } from '../shared/calendar.js'

const INSTALL = dayNumber(2026, 11, 30)
const kinds = v => Object.fromEntries(v.cells.map(c => [c.day, c.kind]))

test('month math: Nov 2026 starts on a Sunday, 30 days, 5 rows; Dec wraps to Jan', () => {
  const v = monthView(createState(INSTALL), INSTALL, 2026, 11)
  assert.equal(v.title, 'November 2026')
  assert.equal(v.lead, 0)
  assert.equal(v.cells.length, 30)
  assert.equal(v.rows, 5)
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 })
  assert.deepEqual(shiftMonth(2027, 1, -1), { year: 2026, month: 12 })
  assert.equal(monthView(createState(INSTALL), INSTALL, 2028, 2).cells.length, 29) // leap year
})

test('day 0 today: only the install day has data, no navigation either way', () => {
  const v = monthView(createState(INSTALL), INSTALL, 2026, 11)
  const k = kinds(v)
  assert.equal(k[29], 'before')
  assert.equal(k[30], 'current')
  assert.equal(v.cells[29].today, true)
  assert.equal(v.cells.filter(c => c.week).length, 0)
  assert.equal(v.canPrev, false)
  assert.equal(v.canNext, false)
  assert.deepEqual(v.summary, { now: 0, best: 0, breaks: 0 })
})

test('two weeks in: current days filled, week marks on day 7 and 14, future dim', () => {
  const today = dayNumber(2026, 12, 14)
  const v = monthView(createState(INSTALL), today, 2026, 12)
  const k = kinds(v)
  assert.equal(k[1], 'current')
  assert.equal(k[14], 'current')
  assert.equal(k[15], 'future')
  assert.deepEqual(v.cells.filter(c => c.week).map(c => c.day), [7, 14])
  assert.equal(v.canPrev, true)
  assert.equal(v.canNext, false)
  assert.equal(monthView(createState(INSTALL), today, 2026, 11).canNext, true)
})

test('after a break: old streak grey, break day red, new streak in color', () => {
  const brk = dayNumber(2027, 1, 8)
  const today = dayNumber(2027, 1, 20)
  const state = endStreak(createState(INSTALL), brk) // 39-day streak ended Jan 8
  const v = monthView(state, today, 2027, 1)
  const k = kinds(v)
  assert.equal(k[7], 'past')
  assert.equal(k[8], 'break')
  assert.equal(k[9], 'current')
  assert.equal(k[20], 'current')
  assert.equal(k[21], 'future')
  // Week marks: old streak days 35 (Jan 4); new streak day 7 (Jan 15).
  assert.deepEqual(v.cells.filter(c => c.week).map(c => c.day), [4, 15])
  assert.deepEqual(v.summary, { now: 12, best: 39, breaks: 1 })
  assert.equal(summaryText(v.summary), '12 now · 39 best · 1 break')
  assert.equal(firstDataDay(state), INSTALL)
  assert.deepEqual(monthOf(today), { year: 2027, month: 1 })
})
