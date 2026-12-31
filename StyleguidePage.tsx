import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { DensityProvider, Link, SegmentedControl, SkipLink, type Density } from '@/shared/ui';
import { Foundations } from './Foundations';
import { ComponentsForms } from './ComponentsForms';
import { ComponentsDisplay } from './ComponentsDisplay';

const nav = [
  { id: 'colors', label: 'Color' },
  { id: 'typography', label: 'Typography' },
  { id: 'spacing', label: 'Spacing, radius, elevation' },
  { id: 'motion', label: 'Motion' },
  { id: 'icons', label: 'Iconography' },
  { id: 'actions-and-inputs', label: 'Actions and inputs' },
  { id: 'display', label: 'Display' },
  { id: 'feedback', label: 'Feedback and overlays' },
  { id: 'navigation', label: 'Navigation and data' },
  { id: 'booking', label: 'Booking and mobile' },
];

function initialDensity(): Density {
  if (typeof window === 'undefined') return 'comfortable';
  return window.matchMedia('(min-width: 64rem)').matches ? 'compact' : 'comfortable';
}

export function StyleguidePage() {
  useDocumentTitle('Design system · Salvia');
  const [density, setDensity] = useState<Density>(initialDensity);

  return (
    <DensityProvider density={density}>
      <SkipLink />
      <div className="mx-auto flex w-full max-w-content gap-10 px-screen lg:px-page">
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 overflow-y-auto py-10 lg:block">
          <nav aria-label="Styleguide sections">
            <p className="mb-3 text-caption font-medium uppercase tracking-wide text-text-secondary">
              On this page
            </p>
            <ul className="flex flex-col gap-0.5">
              {nav.map((n) => (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    className="block rounded-sm px-3 py-1.5 text-body-sm text-text-secondary ui-hover:bg-surface-subtle ui-hover:text-text"
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-col gap-4 pb-6 pt-8 lg:pt-10">
            <Link to="/" variant="standalone" className="w-fit">
              <ArrowLeft aria-hidden="true" className="size-4" />
              Demo hub
            </Link>
            <div className="flex max-w-prose flex-col gap-2">
              <h1 className="text-display">Salvia design system</h1>
              <p className="text-body-lg text-text-secondary">
                Sage & Linen tokens and the shared component library used by Salvia Pro (desktop,
                compact) and Salvia (mobile, comfortable). Every component is shown in every state.
              </p>
            </div>
          </header>

          {/* Density switch stays reachable while scrolling (a landmark, so axe "region" passes) */}
          <section
            aria-label="Display options"
            className="z-sticky -mx-screen md:sticky md:top-0 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-bg/95 px-screen py-3 backdrop-blur lg:-mx-page lg:px-page"
          >
            <SegmentedControl
              label="Component density"
              value={density}
              onChange={setDensity}
              options={[
                { value: 'comfortable', label: 'Comfortable · mobile' },
                { value: 'compact', label: 'Compact · desktop' },
              ]}
            />
            <nav aria-label="Jump to section" className="lg:hidden">
              <label htmlFor="sg-jump" className="sr-only">
                Jump to section
              </label>
              <select
                id="sg-jump"
                className="h-touch rounded-sm border border-border-input bg-surface px-3 text-body"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) document.getElementById(e.target.value)?.scrollIntoView();
                }}
              >
                <option value="" disabled>
                  Jump to…
                </option>
                {nav.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </nav>
          </section>

          <main id="main" tabIndex={-1} className="flex flex-col gap-16 pb-24 pt-8 outline-none">
            <Foundations />
            <ComponentsForms />
            <ComponentsDisplay />
          </main>
        </div>
      </div>
    </DensityProvider>
  );
}
