const relativeDay = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const relativeSpan = new Intl.RelativeTimeFormat('en', { numeric: 'always' })
/* Days up to a month, then whole months, then whole years: "12 days ago", "4 months ago", "2 years ago". */
export function relativeDate(days: number) {
  const age = Math.abs(days), sign = Math.sign(days)
  if (age < 30) return relativeDay.format(days, 'day')
  if (age < 365) return relativeSpan.format(sign * Math.min(11, Math.floor(age / 30.44) || 1), 'month')
  return relativeSpan.format(sign * Math.floor(age / 365.25) || sign, 'year')
}
