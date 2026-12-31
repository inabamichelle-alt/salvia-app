import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-24 flex-col gap-6 pt-4"
    >
      <header className="flex max-w-prose flex-col gap-2">
        <h2 id={`${id}-title`} className="text-h1">
          {title}
        </h2>
        {description && <p className="text-body text-text-secondary">{description}</p>}
      </header>
      {children}
    </section>
  );
}

export function Specimen({
  id,
  title,
  description,
  a11y,
  children,
  className,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  a11y?: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      id={id}
      className={cn(
        'flex min-w-0 scroll-mt-24 flex-col gap-5 rounded-lg bg-surface p-4 shadow-1 sm:p-6',
        className,
      )}
    >
      <header className="flex flex-col gap-1">
        <h3 className="text-h3">{title}</h3>
        {description && (
          <p className="max-w-prose text-body-sm text-text-secondary">{description}</p>
        )}
      </header>
      {children}
      {a11y && a11y.length > 0 && (
        <div className="rounded-md bg-surface-subtle p-4">
          <p className="text-body-sm font-semibold text-text">Accessibility</p>
          <ul className="mt-1 list-disc pl-5 text-body-sm text-text-secondary">
            {a11y.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

/** A row of labelled states: Default · Hover · Focus · … */
export function States({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start gap-x-6 gap-y-5', className)}>{children}</div>
  );
}

export function State({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col items-start gap-2', className)}>
      <span className="text-caption font-medium uppercase tracking-wide text-text-secondary">
        {label}
      </span>
      {children}
    </div>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h4 className="text-body-sm font-semibold text-text">{children}</h4>;
}
