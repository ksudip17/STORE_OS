import test from 'node:test'
import assert from 'node:assert/strict'
import { nepalMonthStart } from '../src/lib/nepal-time.ts'

// Midnight in Nepal is 18:15 UTC on the previous day
const at = (t, now, monthsAgo = 0) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(now) })
  const result = nepalMonthStart(monthsAgo).toISOString()
  t.mock.timers.reset()
  return result
}

test('the month changes at midnight Nepal time', t => {
  assert.equal(at(t, '2026-11-30T18:14:59Z'), '2026-10-31T18:15:00.000Z')
  assert.equal(at(t, '2026-11-30T18:15:00Z'), '2026-11-30T18:15:00.000Z')
})

test('earlier months are not skipped at the end of a long month', t => {
  // one month before March 31 is February, not early March
  assert.equal(at(t, '2027-03-31T06:00:00Z', 1), '2027-01-31T18:15:00.000Z')
})

test('counting back and forward crosses years', t => {
  assert.equal(at(t, '2027-01-15T06:00:00Z', 1), '2026-11-30T18:15:00.000Z')
  assert.equal(at(t, '2026-12-15T06:00:00Z', -1), '2026-12-31T18:15:00.000Z')
})
