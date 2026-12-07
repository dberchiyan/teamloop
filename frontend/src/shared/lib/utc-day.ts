const UTC_DAY_LENGTH = 10;

/** QRY-22: Return current UTC calendar day as YYYY-MM-DD. */
export const todayUtcDay = (): string => new Date().toISOString().slice(0, UTC_DAY_LENGTH);

/** QRY-22 & I18N-4: Format a YYYY-MM-DD UTC day string with Intl.DateTimeFormat. */
export const formatUtcDay = (day: string, locale = 'en'): string => {
  const parsed = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return day;
  }
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
};

/** QRY-22: Determine whether a YYYY-MM-DD due date is strictly before today UTC. */
export const isPastUtcDay = (day: string): boolean => day < todayUtcDay();
