import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { cn } from '../lib/cn';

export interface DatePickerProps {
  readonly id?: string;
  readonly value: string;
  readonly onChange: (value: string | null) => void;
  readonly placeholder?: string;
  readonly ariaLabel?: string;
  readonly todayLabel?: string;
  readonly clearLabel?: string;
  readonly prevMonthLabel?: string;
  readonly nextMonthLabel?: string;
  readonly className?: string;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const displayFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const toIsoDay = (year: number, monthIndex: number, day: number): string => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const parseIsoDay = (value: string): { year: number; month: number; day: number } | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) {
    return null;
  }
  return { year, month, day };
};

const getTodayIso = (): string => {
  const now = new Date();
  return toIsoDay(now.getFullYear(), now.getMonth(), now.getDate());
};

const buildCalendarCells = (
  year: number,
  month: number,
): readonly { readonly iso: string; readonly day: number; readonly inMonth: boolean }[] => {
  const firstDow = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const cells: { iso: string; day: number; inMonth: boolean }[] = [];
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  for (let i = firstDow - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i;
    cells.push({ iso: toIsoDay(prevYear, prevMonth, day), day, inMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ iso: toIsoDay(year, month, day), day, inMonth: true });
  }

  const nextYear = month === 11 ? year + 1 : year;
  const nextMonth = month === 11 ? 0 : month + 1;
  let trailing = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ iso: toIsoDay(nextYear, nextMonth, trailing), day: trailing, inMonth: false });
    trailing += 1;
  }

  return cells;
};

/** STY-12: Talmo Studio custom calendar popover matching Select triggers and OKLCH light/dark tokens. */
export const DatePicker = ({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  ariaLabel,
  todayLabel = 'Today',
  clearLabel = 'Clear',
  prevMonthLabel = 'Previous month',
  nextMonthLabel = 'Next month',
  className,
}: DatePickerProps): ReactNode => {
  const todayIso = getTodayIso();
  const parsedValue = parseIsoDay(value);
  const initialRef = parsedValue ?? parseIsoDay(todayIso) ?? { year: 2026, month: 0, day: 1 };

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialRef.year);
  const [viewMonth, setViewMonth] = useState(initialRef.month);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleToggleOpen = (): void => {
    if (!open) {
      const target = parseIsoDay(value) ?? parseIsoDay(todayIso);
      if (target) {
        setViewYear(target.year);
        setViewMonth(target.month);
      }
    }
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePointerDown = (event: MouseEvent): void => {
      const target = event.target as Node | null;
      if (target && !rootRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const shiftMonth = (delta: number): void => {
    const next = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth());
  };

  const formattedValue = parsedValue
    ? displayFormatter.format(new Date(Date.UTC(parsedValue.year, parsedValue.month, parsedValue.day)))
    : null;

  const cells = buildCalendarCells(viewYear, viewMonth);

  return (
    <div ref={rootRef} className={cn('relative flex items-center', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleToggleOpen}
        className={cn(
          'inline-flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] bg-raised px-3.5 text-body-sm font-semibold app-hairline-2 shadow-task transition-[background-color,box-shadow] duration-150 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand',
          formattedValue ? 'text-fg' : 'text-muted',
          formattedValue && 'pr-9',
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Calendar className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.7} aria-hidden="true" />
          <span className="truncate">{formattedValue ?? placeholder}</span>
        </span>
      </button>

      {formattedValue ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={(event) => {
            event.stopPropagation();
            onChange(null);
            setOpen(false);
          }}
          className="absolute right-2.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label={ariaLabel ?? placeholder}
          className="absolute top-full right-0 z-[80] mt-1.5 w-[17.5rem] rounded-[18px] p-3.5 app-popover"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={prevMonthLabel}
              onClick={() => {
                shiftMonth(-1);
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-surface-2 text-fg transition-colors hover:bg-well"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </button>
            <span className="text-card-title font-bold text-fg">
              {monthFormatter.format(new Date(Date.UTC(viewYear, viewMonth, 1)))}
            </span>
            <button
              type="button"
              aria-label={nextMonthLabel}
              onClick={() => {
                shiftMonth(1);
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-surface-2 text-fg transition-colors hover:bg-well"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((dayName) => (
              <span key={dayName} className="py-1 text-micro font-bold text-muted uppercase">
                {dayName}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  aria-pressed={isSelected}
                  className={cn(
                    'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-caption font-semibold transition-colors',
                    isSelected
                      ? 'bg-brand text-brand-ink shadow-cta'
                      : isToday
                        ? 'bg-surface-2 font-bold text-fg app-hairline-2 hover:bg-well'
                        : cell.inMonth
                          ? 'text-fg hover:bg-surface-2'
                          : 'text-muted/45 hover:bg-surface-2 hover:text-muted',
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="inline-flex h-7 cursor-pointer items-center rounded-pill bg-surface-2 px-2.5 text-caption font-semibold text-fg transition-colors hover:bg-well"
            >
              {todayLabel}
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="inline-flex h-7 cursor-pointer items-center rounded-pill px-2.5 text-caption font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                {clearLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
