import { Link as RouterLink } from 'react-router';
import type { HealthDocument } from '@/shared/data/types';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/format';
import { Badge, stretchedLink } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { documentIcon, isNewDocument } from '../lib/documents';

/** One document in a list: icon, title (the link), type · date · person, source, "New". */
export function DocumentRow({
  document: d,
  person,
  source,
}: {
  document: HealthDocument;
  /** First name, shown when the list mixes people. */
  person?: string;
  source: string;
}) {
  const Icon = documentIcon[d.type];
  const fresh = isNewDocument(d);
  return (
    <div className="relative flex items-start gap-3 px-4 py-3 ui-hover:bg-surface-subtle">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-icon-sm" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <RouterLink
          to={`/app/documents/${d.id}`}
          className={cn(
            stretchedLink,
            'text-body text-text',
            fresh ? 'font-semibold' : 'font-medium',
          )}
        >
          {d.title}
        </RouterLink>
        <span className="text-body-sm text-text-secondary">
          {[copy.documents.types[d.type], formatDateShort(d.date), person]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <span className="text-body-sm text-text-secondary">{source}</span>
      </div>
      {fresh && <Badge tone="primary">{copy.documents.newBadge}</Badge>}
    </div>
  );
}
