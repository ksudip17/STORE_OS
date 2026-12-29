import test from 'node:test'
import assert from 'node:assert/strict'
import { countedEntries, reversedIds } from '../src/lib/ledger.ts'

const entry = (id, extra = {}) => ({ id, is_opening: false, reversal_of: null, ...extra })
const ids = entries => entries.map(e => e.id)

test('normal sales and payments are counted', () => {
  assert.deepEqual(ids(countedEntries([entry('a'), entry('b')])), ['a', 'b'])
})

test('opening balances are not counted', () => {
  assert.deepEqual(ids(countedEntries([entry('open', { is_opening: true }), entry('a')])), ['a'])
})

test('a reversed entry and its reversal are both left out', () => {
  const list = [entry('fix', { reversal_of: 'wrong' }), entry('wrong'), entry('good')]
  assert.deepEqual(ids(countedEntries(list)), ['good'])
  assert.deepEqual([...reversedIds(list)], ['wrong'])
})

test('reversing an opening balance counts neither entry', () => {
  const list = [entry('fix', { reversal_of: 'open' }), entry('open', { is_opening: true })]
  assert.deepEqual(countedEntries(list), [])
})
