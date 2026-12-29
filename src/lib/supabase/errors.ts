// A failed read must never look like "no data": log the details on the server
// and let the nearest error page take over.
export function assertNoError(error: { message: string } | null): asserts error is null {
  if (error) {
    console.error('Database read failed:', error)
    throw new Error('Could not load data')
  }
}
