import { Link as RouterLink } from 'react-router';
import { Building2, MapPin, Sparkles, Video } from 'lucide-react';
import { practitionerName } from '@/shared/data/selectors';
import type { Appointment, Practitioner } from '@/shared/data/types';
import { cn } from '@/shared/lib/cn';
import { formatDateTimeLong, formatRelativeDay, formatTime } from '@/shared/lib/format';
import { Avatar, Badge, Card, stretchedLink } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { openedFrom } from '../lib/nav';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';

interface AppointmentCardProps {
  appointment: Appointment;
  practitioner: Practitioner | undefined;
  /** Name of the practitioner's practice, so it is clear where the visit takes place. */
  practice?: string;
  visitType?: string;
  /** First name when the visit is for a relative. */
  forName?: string;
  past?: boolean;
  t: Date;
}

/** One appointment in the Upcoming / Past lists; the date is the link to its detail. */
export function AppointmentCard({
  appointment: a,
  practitioner,
  practice,
  visitType,
  forName,
  past,
  t,
}: AppointmentCardProps) {
  const when = past
    ? formatDateTimeLong(a.start)
    : `${formatRelativeDay(a.start, t)} at ${formatTime(a.start)}`;
  const name = practitionerName(practitioner);
  const muted = past || a.status !== 'booked';
  return (
    <Card variant="elevated" interactive className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar
          name={practitioner ? `${practitioner.firstName} ${practitioner.lastName}` : name}
          color={practitioner?.avatarColor}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <RouterLink
            to={`/app/appointments/${a.id}`}
            state={openedFrom('appointments')}
            className={cn(
              stretchedLink,
              'text-body-lg font-semibold',
              past ? 'text-text' : 'text-accent-text',
            )}
          >
            {when}
          </RouterLink>
          <span className="text-body font-medium text-text">{name}</span>
          {practice && <PracticeName name={practice} />}
          {visitType && <span className="text-body-sm text-text-secondary">{visitType}</span>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* Booked by the practice and not opened yet (icon + text, SDD §5.7). */}
        {a.seenByPatient === false && !past && (
          <Badge tone="primary" icon={Sparkles}>
            {copy.appointments.newBadge}
          </Badge>
        )}
        {muted && <AppointmentStatusBadge status={a.status} />}
        <Badge
          tone={a.mode === 'video' ? 'info' : 'neutral'}
          icon={a.mode === 'video' ? Video : MapPin}
        >
          {copy.modes[a.mode]}
        </Badge>
        {forName && <Badge tone="accent">{copy.appointments.forName(forName)}</Badge>}
      </div>
    </Card>
  );
}

/** The practice a visit belongs to (list, Home and detail cards). */
export function PracticeName({ name }: { name: string }) {
  return (
    <span className="flex items-start gap-1 text-body-sm text-text-secondary">
      <Building2 aria-hidden="true" className="mt-0.5 size-icon-sm shrink-0" />
      <span>{name}</span>
    </span>
  );
}
