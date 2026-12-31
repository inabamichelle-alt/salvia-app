import { useMemo } from 'react';
import { Link as RouterLink } from 'react-router';
import { Upload } from 'lucide-react';
import { useDb } from '@/shared/data/store';
import type { ID } from '@/shared/data/types';
import { formatDateShort } from '@/shared/lib/format';
import { BottomSheet, buttonClasses } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { documentIcon } from '../lib/documents';

/** Pick one of the person's documents to attach, or upload a new one and come back. */
export function AttachSheet({
  open,
  onClose,
  patientId,
  returnTo,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  patientId: ID;
  /** Where the upload flow returns to with the new document. */
  returnTo: string;
  onPick: (docId: ID) => void;
}) {
  const c = copy.messages;
  const documents = useDb((s) => s.documents);
  const mine = useMemo(
    () =>
      documents
        .filter((d) => d.patientId === patientId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [documents, patientId],
  );
  const uploadPath = `/app/documents/upload?${new URLSearchParams({ patient: patientId, return: returnTo })}`;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={c.attachTitle}
      footer={
        <RouterLink
          to={uploadPath}
          className={buttonClasses({
            variant: 'secondary',
            size: 'lg',
            density: 'comfortable',
            fullWidth: true,
          })}
        >
          <Upload aria-hidden="true" className="size-icon-sm" />
          {c.attachUpload}
        </RouterLink>
      }
    >
      {mine.length ? (
        <ul className="flex flex-col divide-y divide-border">
          {mine.map((d) => {
            const Icon = documentIcon[d.type];
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => onPick(d.id)}
                  className="flex min-h-touch w-full items-center gap-3 rounded-sm py-3 text-left ui-hover:bg-surface-subtle"
                >
                  <Icon aria-hidden="true" className="size-icon-sm shrink-0 text-primary" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-body font-medium text-text">{d.title}</span>
                    <span className="text-body-sm text-text-secondary">
                      {copy.documents.types[d.type]} · {formatDateShort(d.date)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-body text-text-secondary">{c.attachEmpty}</p>
      )}
    </BottomSheet>
  );
}
