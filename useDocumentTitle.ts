import { useEffect } from 'react';

/** Descriptive <title> per route (SDD §5.10), e.g. "Agenda · Salvia Pro". */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
