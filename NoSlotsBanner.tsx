import { Phone } from 'lucide-react';
import type { Practice } from '@/shared/data/types';
import { Banner } from '@/shared/ui';
import { patientCopy as copy } from '../copy';

/** No online availability at all: offer the practice's phone number instead. */
export function NoSlotsBanner({ practice }: { practice: Practice | undefined }) {
  const s = copy.booking.slot;
  return (
    <Banner tone="info" title={s.noneAtAll}>
      {practice && (
        <div className="flex flex-col gap-2">
          <p>{s.noneAtAllBody(practice.phone)}</p>
          <a
            href={`tel:${practice.phone.replace(/\s/g, '')}`}
            className="inline-flex min-h-touch items-center gap-2 font-medium text-primary underline underline-offset-2"
          >
            <Phone aria-hidden="true" className="size-icon-sm" />
            {copy.profile.call(practice.phone)}
          </a>
        </div>
      )}
    </Banner>
  );
}
