import { getRequestContext } from '../context/request-context.js';

/** CORE-26: Sole time source for services, notifiers, and scheduled jobs. */
export const Clock = {
  now(): Date {
    const requestCtx = getRequestContext();
    if (requestCtx) {
      return requestCtx.now;
    }
    return new Date();
  },
} as const;

/** DATA-21: Parse a YYYY-MM-DD calendar day string as a UTC midnight Date. */
export const parseUtcDay = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** DATA-21: Format a Date into a YYYY-MM-DD calendar day string in UTC. */
export const formatUtcDay = (date: Date): string => date.toISOString().slice(0, UTC_DAY_LENGTH);

const UTC_DAY_LENGTH = 10;
