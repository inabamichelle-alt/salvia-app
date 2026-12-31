import type { AppointmentStatus } from '@/shared/data/types';
import { StatusBadge, type StatusKey } from '@/shared/ui';
import { patientCopy as copy } from '../copy';

const statusKey: Record<AppointmentStatus, StatusKey> = {
  booked: 'booked',
  arrived: 'arrived',
  in_consultation: 'in_consultation',
  done: 'done',
  no_show: 'no_show',
  cancelled_patient: 'cancelled',
  cancelled_practice: 'cancelled',
};

/** Status as icon + colour + patient-friendly text (SDD §5.7). */
export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return <StatusBadge status={statusKey[status]} label={copy.appointments.status[status]} />;
}
