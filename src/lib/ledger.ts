interface Entry {
  id: string
  is_opening?: boolean
  reversal_of: string | null
}

export function reversedIds(entries: Entry[]): Set<string> {
  return new Set(entries.flatMap(e => (e.reversal_of ? [e.reversal_of] : [])))
}

// Entries that are real sales and payments: not opening balances, not mistakes
// that were reversed, and not the reversals themselves. A reversal is always
// newer than its original, so any list of the latest entries holds both.
export function countedEntries<T extends Entry>(entries: T[]): T[] {
  const reversed = reversedIds(entries)
  return entries.filter(e => !e.is_opening && !e.reversal_of && !reversed.has(e.id))
}
