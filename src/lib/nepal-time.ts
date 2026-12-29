// Nepal is UTC+5:45 all year, while the server usually runs in UTC.
const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60_000

// The instant a month starts in Nepal: 0 = this month, 1 = last month, -1 = next.
export function nepalMonthStart(monthsAgo = 0): Date {
  const now = new Date(Date.now() + NEPAL_OFFSET_MS)
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1)
  return new Date(start - NEPAL_OFFSET_MS)
}
