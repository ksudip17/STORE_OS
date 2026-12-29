import test from 'node:test'
import assert from 'node:assert/strict'
import { formatCurrency, formatCurrencyShort, getBalanceStatus } from '../src/lib/utils.ts'

test('amounts show in Rs. without a minus sign', () => {
  assert.equal(formatCurrency(500), 'Rs. 500')
  assert.equal(formatCurrency(-500), 'Rs. 500')
})

test('large amounts are shortened to K and L', () => {
  assert.equal(formatCurrencyShort(999), 'Rs. 999')
  assert.equal(formatCurrencyShort(-1500), 'Rs. 1.5K')
  assert.equal(formatCurrencyShort(250000), 'Rs. 2.5L')
})

test('a negative balance is due, positive is advance, zero is clear', () => {
  assert.equal(getBalanceStatus(-1).label, 'Due')
  assert.equal(getBalanceStatus(1).label, 'Advance')
  assert.equal(getBalanceStatus(0).label, 'Clear')
})
