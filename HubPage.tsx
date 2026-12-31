import { Link as RouterLink } from 'react-router';
import { ArrowRight, Monitor, Palette, Smartphone, type LucideIcon } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { buttonClasses, Card, DensityProvider, Link } from '@/shared/ui';
import { hubCopy as copy } from './copy';
import { DemoControls } from './DemoControls';

function AppCard({
  to,
  icon: Icon,
  title,
  role,
  body,
}: {
  to: string;
  icon: LucideIcon;
  title: string;
  role: string;
  body: string;
}) {
  const headingId = `hub-${to.slice(1)}`;
  return (
    <Card as="li" variant="elevated" className="flex flex-col gap-4" aria-labelledby={headingId}>
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-icon-md" />
      </span>
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="text-h2">
          {title}
        </h2>
        <p className="text-body text-text">{body}</p>
        <p className="text-body-sm text-text-secondary">{role}</p>
      </div>
      <div className="mt-auto flex flex-col items-start gap-3 pt-2">
        <RouterLink
          to={to}
          className={buttonClasses({ variant: 'primary', size: 'lg', density: 'compact' })}
        >
          {title}
          <ArrowRight aria-hidden="true" className="size-icon-sm" />
        </RouterLink>
        <Link href={to} variant="standalone">
          {copy.newTab}
          <span className="sr-only">{`: ${title}`}</span>
        </Link>
      </div>
    </Card>
  );
}

/** Demo hub (SDD §10.2). */
export function HubPage() {
  useDocumentTitle(copy.title);
  return (
    <DensityProvider density="compact">
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-screen pt-12 pb-28 md:px-page md:pt-16">
        <header className="flex max-w-prose flex-col gap-3">
          <p className="text-body-sm font-semibold text-primary">{copy.eyebrow}</p>
          <h1 className="text-display">{copy.heading}</h1>
          <p className="text-body-lg text-text-secondary">{copy.intro}</p>
        </header>

        <ul className="grid gap-6 md:grid-cols-2">
          <AppCard
            to="/pro"
            icon={Monitor}
            title={copy.proTitle}
            role={copy.proRole}
            body={copy.proBody}
          />
          <AppCard
            to="/app"
            icon={Smartphone}
            title={copy.appTitle}
            role={copy.appRole}
            body={copy.appBody}
          />
        </ul>

        <section
          aria-labelledby="hub-try"
          className="flex flex-col gap-3 rounded-md bg-primary-soft p-6 text-text"
        >
          <h2 id="hub-try" className="text-h3">
            {copy.tryTitle}
          </h2>
          <ol className="flex max-w-prose list-decimal flex-col gap-2 pl-5 text-body">
            {copy.trySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-col gap-4 border-t border-border pt-6 md:flex-row md:items-center md:justify-between">
          <p className="flex flex-wrap items-center gap-x-2 text-body-sm text-text-secondary">
            <Link to="/styleguide" variant="standalone">
              <Palette aria-hidden="true" className="size-icon-sm" />
              {copy.styleguideTitle}
            </Link>
            <span>{copy.styleguideBody}</span>
          </p>
          <p className="text-body-sm text-text-secondary">{copy.dataNote}</p>
        </footer>
      </main>
      <DemoControls />
    </DensityProvider>
  );
}
