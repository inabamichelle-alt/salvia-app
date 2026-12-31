import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { cn } from '@/shared/lib/cn';
import { dayKey, locale } from '@/shared/lib/format';
import { VisuallyHidden } from '@/shared/ui';
import { handleRovingKeyDown } from '@/shared/lib/roving';
import { patientCopy as copy } from '../copy';

export interface StripDay {
  date: Date;
  count: number;
}

interface DayStripProps {
  days: StripDay[];
  selected: string | null;
  onSelect: (key: string) => void;
}

/**
 * Horizontal day strip (SDD §7.1): one button per day with its slot count.
 * Days without slots stay focusable but are disabled and labelled "No slots".
 * ←/→ move between days, Enter/Space chooses.
 */
export function DayStrip({ days, selected, onSelect }: DayStripProps) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const focusKey = selected ?? dayKey(days.find((d) => d.count > 0)?.date ?? days[0]!.date);

  // Bring the chosen day into view when the strip opens or the range changes.
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [days]);

  return (
    <div
      role="group"
      aria-label={copy.booking.slot.days}
      data-roving-group
      className="-mx-screen overflow-x-auto px-screen pb-1"
    >
      <ul className="flex gap-2">
        {days.map(({ date, count }) => {
          const key = dayKey(date);
          const isSelected = key === selected;
          const empty = count === 0;
          return (
            <li key={key} className="shrink-0">
              <button
                ref={isSelected ? selectedRef : undefined}
                type="button"
                data-roving
                onKeyDown={(e) => handleRovingKeyDown(e, 'horizontal')}
                tabIndex={key === focusKey ? 0 : -1}
                aria-pressed={empty ? undefined : isSelected}
                aria-disabled={empty || undefined}
                onClick={() => !empty && onSelect(key)}
                className={cn(
                  'flex min-h-20 w-16 flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-2',
                  empty
                    ? 'cursor-not-allowed border-border bg-surface-subtle text-text-secondary'
                    : isSelected
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border-strong bg-surface text-text ui-hover:border-primary',
                )}
              >
                {/*
                  The name comes from the content, so the visible words stay in it (WCAG 2.5.3):
                  screen readers hear the abbreviations in full, "Thursday 10 December, 7 slots".
                */}
                <span className="text-caption font-medium uppercase">
                  <span aria-hidden="true">{format(date, 'EEE', { locale })}</span>
                  <VisuallyHidden>{format(date, 'EEEE', { locale })} </VisuallyHidden>
                </span>
                <span className="text-h3 font-semibold tabular-nums">
                  {format(date, 'd', { locale })}
                </span>
                <span
                  className={cn(
                    'text-caption',
                    isSelected ? 'text-on-primary' : empty ? '' : 'text-text-secondary',
                  )}
                >
                  <VisuallyHidden>{` ${format(date, 'MMMM', { locale })}, `}</VisuallyHidden>
                  {empty ? (
                    copy.booking.slot.slotsCount(0)
                  ) : (
                    <>
                      <span aria-hidden="true">{format(date, 'MMM', { locale })}</span>
                      <VisuallyHidden>{copy.booking.slot.slotsCount(count)}</VisuallyHidden>
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
