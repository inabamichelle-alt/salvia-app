import { useState } from 'react';
import { addDays, differenceInCalendarDays } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dayKey, formatDayShort } from '@/shared/lib/format';
import { handleRovingKeyDown } from '@/shared/lib/roving';
import { Button, TimeSlotButton } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import type { SlotCalendar } from '../lib/slotCalendar';
import { DayStrip } from './DayStrip';

const PAGE_DAYS = 14;

const partOfDay = (d: Date) =>
  d.getHours() < 12 ? 'morning' : d.getHours() < 17 ? 'afternoon' : 'evening';

interface SlotPickerProps {
  calendar: SlotCalendar;
  /** The selected slot (ISO), if any. */
  chosen?: string;
  /** Where to open: the choice, or a slot just lost to a conflict. */
  anchor?: string;
  onSelect: (iso: string) => void;
}

/**
 * Day strip (14 days per page) + time grid (SDD §7.1 step 4), used by booking
 * and by Reschedule (SDD §7.2). Arrow keys move between days and between times.
 */
export function SlotPicker({ calendar, chosen, anchor, onSelect }: SlotPickerProps) {
  const { today, totalDays, slots, byDay } = calendar;
  const s = copy.booking.slot;

  const pageOf = (d: Date) => Math.floor(differenceInCalendarDays(d, today) / PAGE_DAYS);
  const [page, setPage] = useState(() => (anchor ? Math.max(0, pageOf(new Date(anchor))) : 0));
  const pageCount = Math.max(1, Math.ceil(totalDays / PAGE_DAYS));

  const daysOf = (p: number) =>
    Array.from({ length: Math.max(0, Math.min(PAGE_DAYS, totalDays - p * PAGE_DAYS)) }, (_, i) => {
      const date = addDays(today, p * PAGE_DAYS + i);
      return { date, count: byDay.get(dayKey(date))?.length ?? 0 };
    });
  const pageDays = daysOf(page);

  const firstOpenDay = (days: typeof pageDays) => {
    const first = days.find((d) => d.count > 0);
    return first ? dayKey(first.date) : null;
  };

  const [day, setDay] = useState<string | null>(() =>
    anchor ? dayKey(new Date(anchor)) : firstOpenDay(pageDays),
  );
  // If the chosen day lost all its slots (booked elsewhere), fall back to the first open day.
  const shownDay =
    day && pageDays.some((d) => dayKey(d.date) === day && d.count > 0)
      ? day
      : firstOpenDay(pageDays);
  const daySlots = shownDay ? (byDay.get(shownDay) ?? []) : [];

  const goToPage = (next: number) => {
    setPage(next);
    setDay(firstOpenDay(daysOf(next)));
  };

  // "No availability in these 2 weeks → Next available: Thu 16"
  const pageEnd = addDays(today, (page + 1) * PAGE_DAYS);
  const nextLater = pageDays.every((d) => d.count === 0)
    ? slots.find((d) => d >= pageEnd)
    : undefined;

  const groups = (['morning', 'afternoon', 'evening'] as const)
    .map((part) => ({ part, items: daySlots.filter((d) => partOfDay(d) === part) }))
    .filter((g) => g.items.length > 0);
  const focusIso =
    chosen && daySlots.some((d) => d.toISOString() === chosen)
      ? chosen
      : daySlots[0]?.toISOString();

  return (
    <>
      <DayStrip days={pageDays} selected={shownDay} onSelect={setDay} />
      {pageCount > 1 && (
        <div className="flex justify-between">
          <Button
            variant="ghost"
            size="sm"
            iconLeft={ChevronLeft}
            disabled={page === 0}
            onClick={() => goToPage(page - 1)}
          >
            {s.earlier}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= pageCount - 1}
            onClick={() => goToPage(page + 1)}
          >
            {s.later}
            <ChevronRight aria-hidden="true" className="size-icon-md" />
          </Button>
        </div>
      )}

      {nextLater ? (
        <div className="flex flex-col items-start gap-3 rounded-md bg-surface-subtle p-4">
          <p className="text-body text-text">{s.noneInRange}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setPage(pageOf(nextLater));
              setDay(dayKey(nextLater));
            }}
          >
            {s.nextAvailable(formatDayShort(nextLater))}
          </Button>
        </div>
      ) : (
        <section
          aria-label={s.times}
          className="flex flex-col gap-4"
          // Arrow keys move across all of the day's times (SDD §5.4).
          data-roving-group
        >
          {groups.map((g) => (
            <div key={g.part} className="flex flex-col gap-2">
              <h2 className="text-body font-medium text-text-secondary">{s[g.part]}</h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
                {g.items.map((slot) => {
                  const iso = slot.toISOString();
                  return (
                    <li key={iso} className="flex">
                      <TimeSlotButton
                        date={slot}
                        data-roving
                        onKeyDown={(e) => handleRovingKeyDown(e, 'grid')}
                        tabIndex={iso === focusIso ? 0 : -1}
                        selected={iso === chosen}
                        onSelect={() => onSelect(iso)}
                        className="flex-1"
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
