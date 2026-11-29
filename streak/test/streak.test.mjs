import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  dayNumber, fromDayNumber, formatShortDate, createState, parseState, loadOrCreate,
  currentCount, canEnd, endStreak, longestStreak, levelFor, weekInfo, countdownText, viewModel,
} from '../shared/streak.js'

const NOV17 = dayNumber(2026, 11, 17)
const NOV29 = dayNumber(2026, 11, 29)

test('dayNumber: consecutive days, month/year/leap boundaries', () => {
  assert.equal(dayNumber(2026, 12, 1) - dayNumber(2026, 11, 30), 1)
  assert.equal(dayNumber(2027, 1, 1) - dayNumber(2026, 12, 31), 1)
  assert.equal(dayNumber(2028, 3, 1) - dayNumber(2028, 2, 28), 2) // 2028 is a leap year
  assert.equal(dayNumber(2027, 3, 1) - dayNumber(2027, 2, 28), 1)
  assert.deepEqual(fromDayNumber(NOV17), { year: 2026, month: 11, day: 17 })
  assert.equal(formatShortDate(NOV17), 'Nov 17')
})

test('new streak starts at 0 and goes up by 1 each day', () => {
  const s = createState(NOV17)
  assert.equal(currentCount(s, NOV17), 0)
  assert.equal(currentCount(s, NOV17 + 1), 1)
  assert.equal(currentCount(s, NOV29), 12)
})

test('clock moved backwards clamps to 0', () => {
  const s = createState(NOV17)
  assert.equal(currentCount(s, NOV17 - 3), 0)
})

test('break day: ending records the streak and the break day becomes day 0', () => {
  const s = createState(NOV17)
  const ended = endStreak(s, NOV29)
  assert.equal(ended.previous, 12)
  assert.equal(ended.longest, 12)
  assert.equal(ended.startDay, NOV29)
  assert.deepEqual(ended.history, [{ start: NOV17, end: NOV29, length: 12 }])
  assert.equal(currentCount(ended, NOV29), 0, 'shows 0 on the break day')
  assert.equal(currentCount(ended, NOV29 + 1), 1, 'shows 1 the next day')
  assert.equal(s.previous, null, 'input state is not modified')
})

test('same-day end: cannot end on day 0, second end the same day is a no-op', () => {
  const s = createState(NOV17)
  assert.equal(canEnd(s, NOV17), false)
  assert.equal(endStreak(s, NOV17), s, 'ending a 0-day streak changes nothing')

  const ended = endStreak(createState(NOV17), NOV29)
  const again = endStreak(ended, NOV29)
  assert.equal(again, ended)
  assert.equal(again.previous, 12, 'previous is not overwritten with 0')
  assert.equal(again.history.length, 1)
})

test('longest keeps the max across streaks and includes the running one', () => {
  let s = createState(dayNumber(2026, 1, 1))
  s = endStreak(s, dayNumber(2026, 3, 1)) // 59 days
  s = endStreak(s, dayNumber(2026, 3, 11)) // 10 days
  assert.equal(s.previous, 10)
  assert.equal(s.longest, 59)
  assert.equal(longestStreak(s, dayNumber(2026, 3, 11) + 80), 80)
})

test('parseState: tolerates strings, junk and missing data', () => {
  assert.equal(parseState(undefined), null)
  assert.equal(parseState('not json'), null)
  assert.equal(parseState({ foo: 1 }), null)
  const s = parseState(JSON.stringify(createState(NOV17)))
  assert.equal(s.startDay, NOV17)
  assert.equal(loadOrCreate(null, NOV29).startDay, NOV29)
})

test('levels: icons and messages at each threshold', () => {
  const at = n => [levelFor(n).icon, levelFor(n).message]
  assert.deepEqual(at(0), ['fist', 'Just started'])
  assert.deepEqual(at(1), ['seedling', 'Just started'])
  assert.deepEqual(at(6), ['seedling', 'Just started'])
  assert.deepEqual(at(7), ['fire', 'Keep going'])
  assert.deepEqual(at(21), ['muscle', 'Going strong'])
  assert.deepEqual(at(50), ['rocket', 'Unstoppable'])
  assert.deepEqual(at(100), ['gem', 'Legendary'])
  assert.deepEqual(at(365), ['crown', 'Royalty'])
})

test('weeks: ring fills over 7 days, full on every 7th day (not day 0)', () => {
  assert.equal(weekInfo(0).isWeekDay, false)
  assert.equal(weekInfo(0).progress, 0)
  assert.equal(weekInfo(12).progress, 5 / 7)
  assert.equal(weekInfo(14).isWeekDay, true)
  assert.equal(weekInfo(14).weeks, 2)
  assert.equal(weekInfo(14).progress, 1)
  assert.equal(countdownText(12), '2 days to week 2')
  assert.equal(countdownText(13), '1 day to week 2')
  assert.equal(countdownText(0), '7 days to week 1')
  assert.equal(countdownText(120), '6 days to week 18')
})

test('viewModel: normal, fresh, week day and confirm', () => {
  const s = createState(NOV17)
  const normal = viewModel(s, NOV29)
  assert.equal(normal.kind, 'normal')
  assert.equal(normal.badge, 'Keep going')
  assert.equal(normal.subtitle, 'days')
  assert.equal(viewModel(s, NOV17).subtitle, 'days')
  assert.equal(normal.countdown, '2 days to week 2')

  const fresh = viewModel(s, NOV17)
  assert.equal(fresh.kind, 'fresh')
  assert.equal(fresh.icon, 'fist')
  assert.equal(fresh.badge, 'Just started')
  assert.equal(fresh.canEnd, false)

  const week = viewModel(s, NOV17 + 14)
  assert.equal(week.kind, 'week')
  assert.equal(week.badge, 'Congratulations')
  assert.equal(week.weeks, 2)
  assert.equal(week.weeksLabel, 'weeks')
  assert.equal(viewModel(s, NOV17 + 7).weeksLabel, 'week')

  const confirm = viewModel(s, NOV29, 'confirm')
  assert.equal(confirm.kind, 'confirm')
  assert.equal(confirm.badge, 'End 12 days?')
  assert.equal(confirm.icon, 'sad')

  assert.equal(viewModel(s, NOV17, 'confirm').kind, 'fresh', 'no confirm state on day 0')
})
