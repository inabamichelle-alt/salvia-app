import { MapPin } from 'lucide-react';
import { Link } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { mapsUrl } from '../lib/maps';

/** Static map placeholder with a pin (SDD §6.1 "Address & access", "Get directions"). */
export function MapPlaceholder({ address, linkLabel }: { address: string; linkLabel?: string }) {
  return (
    <>
      <div
        role="img"
        aria-label={copy.profile.mapLabel(address)}
        className="relative flex h-36 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-subtle bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] bg-[size:calc(var(--spacing)*6)_calc(var(--spacing)*6)]"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-2">
          <MapPin aria-hidden="true" className="size-icon-sm" />
        </span>
      </div>
      {linkLabel && (
        <Link variant="standalone" href={mapsUrl(address)}>
          {linkLabel}
        </Link>
      )}
    </>
  );
}
