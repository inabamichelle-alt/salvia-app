import { useId } from 'react';
import { Link as RouterLink } from 'react-router';
import { UserRoundX, Video } from 'lucide-react';
import { practitionerName } from '@/shared/data/selectors';
import { formatDayShort, formatRelativeDay } from '@/shared/lib/format';
import { Avatar, Badge, Card, Link, TimeSlotButton } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import type { SearchResult } from '../lib/search';

interface PractitionerCardProps {
  result: SearchResult;
  now: Date;
  /** Called before leaving the results (to remember the search). */
  onOpen?: () => void;
  onSlot: (slot: Date) => void;
  headingLevel?: 2 | 3;
}

/** Search result: practitioner + next 3 slots (SDD §6.1). */
export function PractitionerCard({
  result,
  now,
  onOpen,
  onSlot,
  headingLevel = 3,
}: PractitionerCardProps) {
  const { practitioner: p, practice, slots } = result;
  const Heading = `h${headingLevel}` as const;
  const titleId = useId();
  const profile = `/app/practitioners/${p.id}`;
  return (
    <Card as="article" aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Avatar name={`${p.firstName} ${p.lastName}`} color={p.avatarColor} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Heading id={titleId} className="text-h3 font-semibold">
            <RouterLink
              to={profile}
              onClick={onOpen}
              className="rounded-sm text-text underline-offset-2 ui-hover:text-primary ui-hover:underline"
            >
              {practitionerName(p)}
            </RouterLink>
          </Heading>
          <p className="text-body text-text-secondary">{p.specialty}</p>
          {practice && (
            <p className="text-body-sm text-text-secondary">
              {practice.name} · {practice.area}
            </p>
          )}
        </div>
      </div>

      {(p.teleconsultation || !p.acceptsNewPatients) && (
        <div className="flex flex-wrap gap-2">
          {p.teleconsultation && (
            <Badge tone="info" icon={Video}>
              {copy.search.videoBadge}
            </Badge>
          )}
          {!p.acceptsNewPatients && (
            <Badge tone="neutral" icon={UserRoundX}>
              {copy.search.notAccepting}
            </Badge>
          )}
        </div>
      )}

      {slots.length > 0 && slots[0] ? (
        <div className="flex flex-col gap-2">
          <p className="text-body-sm font-medium text-text">
            {copy.search.nextAvailable}: {formatRelativeDay(slots[0], now)}
          </p>
          <ul className="grid grid-cols-3 gap-2">
            {slots.map((slot) => (
              <li key={slot.toISOString()} className="flex flex-col items-stretch gap-1">
                <span aria-hidden="true" className="text-center text-caption text-text-secondary">
                  {formatDayShort(slot)}
                </span>
                <TimeSlotButton
                  date={slot}
                  onSelect={(d) => {
                    onOpen?.();
                    onSlot(d);
                  }}
                />
              </li>
            ))}
          </ul>
          <Link to={`/app/book/${p.id}`} variant="standalone" onClick={onOpen}>
            {copy.search.moreTimes}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-text-secondary">{copy.search.noSlots}</p>
          <Link to={profile} variant="standalone" onClick={onOpen}>
            {copy.search.viewProfile}
          </Link>
        </div>
      )}
    </Card>
  );
}
