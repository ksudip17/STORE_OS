import { assertNoError } from './errors'

// Supabase returns a limited number of rows per request (1,000 by default),
// so read page by page until nothing is left. Order the query by a unique
// column so rows are not skipped or repeated between pages.
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{
    data: T[] | null
    error: { message: string } | null
  }>
): Promise<T[]> {
  const rows: T[] = []
  while (true) {
    const { data, error } = await page(rows.length, rows.length + 999)
    assertNoError(error)
    if (!data?.length) return rows
    for (const row of data) rows.push(row)
  }
}
