import { Compass } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState } from '@/shared/ui';
import { useNavigate } from 'react-router';
import { hubCopy as copy } from './copy';

export function NotFoundPage() {
  useDocumentTitle(copy.notFoundTitle);
  const navigate = useNavigate();
  return (
    <main className="flex min-h-dvh items-center justify-center px-screen">
      <h1 className="sr-only">{copy.notFoundHeading}</h1>
      <EmptyState
        icon={Compass}
        title={copy.notFoundHeading}
        description={copy.notFoundBody}
        action={<Button onClick={() => navigate('/')}>{copy.backToHub}</Button>}
      />
    </main>
  );
}
