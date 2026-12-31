import { useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  FileText,
  Home,
  MessageCircle,
  Search,
  User,
  Video,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { contrastRatio, parseColor, toHex } from '@/shared/lib/a11y';
import { Badge, Button } from '@/shared/ui';
import { Section, Specimen, SubHeading } from './layout';
import {
  colorGroups,
  contrastPairs,
  durations,
  layoutTokens,
  radii,
  shadows,
  spacingScale,
  typeScale,
  type ContrastPair,
} from './tokenData';
import { remToPx, useTokens } from './useTokens';

const allColorTokens = colorGroups.flatMap((g) => g.tokens.map((t) => t.token));

function hexOf(value: string | undefined) {
  if (!value) return '…';
  const rgb = parseColor(value);
  return rgb ? toHex(rgb) : value;
}

/* ------------------------------------------------------------------ */

function ColorSection() {
  const values = useTokens(allColorTokens);
  return (
    <Section
      id="colors"
      title="Color — Sage & Linen"
      description="Warm off-white backgrounds and sage greens. Red only for real errors or destructive actions. Values below are read live from tokens.css; contrast ratios are computed in the browser."
    >
      {colorGroups.map((group) => (
        <Specimen key={group.title} title={group.title}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.tokens.map((t) => {
              const ratioOnBg = values[t.token]
                ? contrastRatio(values[t.token]!, values['--color-surface'] ?? '')
                : null;
              return (
                <li key={t.token} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="size-14 shrink-0 rounded-md border border-border"
                    style={{ backgroundColor: `var(${t.token})` }}
                  />
                  <span className="flex min-w-0 flex-col">
                    <code className="truncate text-body-sm font-medium text-text">{t.token}</code>
                    <span className="text-body-sm text-text-secondary tabular-nums">
                      {hexOf(values[t.token])}
                      {ratioOnBg !== null && <> · {ratioOnBg.toFixed(2)}:1 on white</>}
                    </span>
                    <span className="text-caption text-text-secondary">{t.usage}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Specimen>
      ))}
      <ContrastSection />
    </Section>
  );
}

function ContrastRow({ pair, values }: { pair: ContrastPair; values: Record<string, string> }) {
  const fg = values[pair.fg];
  const bg = values[pair.bg];
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;
  const min = pair.kind === 'text' ? 4.5 : 3;
  const pass = ratio !== null && ratio >= min;
  return (
    <tr className="border-t border-border">
      <td className="py-2 pr-3">
        <span
          className="inline-flex h-9 min-w-14 items-center justify-center rounded-sm border border-border px-2 font-semibold"
          style={{ color: `var(${pair.fg})`, backgroundColor: `var(${pair.bg})` }}
          aria-hidden="true"
        >
          {pair.kind === 'text' ? 'Aa' : '■'}
        </span>
      </td>
      <th scope="row" className="py-2 pr-3 text-left font-regular">
        <span className="flex flex-col">
          <span className="text-text">{pair.note}</span>
          <code className="text-caption text-text-secondary">
            {pair.fg.replace('--color-', '')} on {pair.bg.replace('--color-', '')}
          </code>
        </span>
      </th>
      <td className="py-2 pr-3 text-right font-medium tabular-nums">
        {ratio ? `${ratio.toFixed(2)}:1` : '…'}
      </td>
      <td className="py-2 pr-3 text-text-secondary">
        {pair.kind === 'text' ? 'Text 4.5:1' : 'UI 3:1'}
      </td>
      <td className="py-2">
        {ratio === null ? null : pass ? (
          <Badge tone="success" icon={Check}>
            Pass
          </Badge>
        ) : (
          <Badge tone="error" icon={X}>
            Fails
          </Badge>
        )}
      </td>
    </tr>
  );
}

function ContrastSection() {
  const tokens = Array.from(
    new Set(contrastPairs.flatMap((g) => g.pairs.flatMap((p) => [p.fg, p.bg]))),
  );
  const values = useTokens(tokens);
  return (
    <Specimen
      title="Contrast checks"
      description="Every pairing used by the components, measured against WCAG 2.2 AA: text needs 4.5:1, UI boundaries and icons need 3:1."
    >
      {contrastPairs.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <SubHeading>{group.title}</SubHeading>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-body-sm">
              <caption className="sr-only">Contrast checks: {group.title}</caption>
              <thead>
                <tr className="text-left text-text-secondary">
                  <th scope="col" className="pb-2 font-medium">
                    Sample
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Pairing
                  </th>
                  <th scope="col" className="pb-2 text-right font-medium">
                    Ratio
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Needs
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.pairs.map((p) => (
                  <ContrastRow key={`${p.fg}-${p.bg}-${p.kind}`} pair={p} values={values} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </Specimen>
  );
}

/* ------------------------------------------------------------------ */

function TypeSection() {
  const sizeTokens = typeScale.flatMap((t) => [
    `--text-${t.token}`,
    `--text-${t.token}--line-height`,
  ]);
  const values = useTokens(sizeTokens);
  return (
    <Section
      id="typography"
      title="Typography"
      description="Figtree variable, self-hosted. Sizes in rem so the interface follows the browser text size. Weights 400, 500 and 600 only."
    >
      <Specimen title="Type scale">
        <ul className="flex flex-col divide-y divide-border">
          {typeScale.map((t) => (
            <li key={t.token} className="grid gap-2 py-4 md:grid-cols-[12rem_1fr]">
              <div className="flex flex-col text-body-sm">
                <code className="font-medium text-text">{t.token}</code>
                <span className="text-text-secondary tabular-nums">
                  {values[`--text-${t.token}`] ? remToPx(values[`--text-${t.token}`]!) : '…'} /{' '}
                  {values[`--text-${t.token}--line-height`]
                    ? remToPx(values[`--text-${t.token}--line-height`]!)
                    : '…'}
                </span>
                <span className="text-caption text-text-secondary">
                  Mobile: {t.mobile} · Desktop: {t.desktop}
                </span>
              </div>
              <p className={cn(t.className, 'min-w-0 break-words text-text')}>{t.sample}</p>
            </li>
          ))}
        </ul>
      </Specimen>
      <Specimen title="Weights and numbers">
        <div className="flex flex-col gap-3">
          <p className="text-h3 font-regular">Regular 400 — body text</p>
          <p className="text-h3 font-medium">Medium 500 — labels and buttons</p>
          <p className="text-h3 font-semibold">Semibold 600 — headings</p>
          <p className="max-w-prose text-body text-text-secondary">
            Times, prices, tables and stats use tabular numbers so columns line up:
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-h3 tabular-nums">
            <time>09:30</time>
            <span>€30.00</span>
            <time>14/01/2026</time>
            <span>1,148</span>
          </p>
        </div>
      </Specimen>
    </Section>
  );
}

/* ------------------------------------------------------------------ */

function SpacingSection() {
  const values = useTokens(layoutTokens.map((t) => t.token));
  return (
    <Section
      id="spacing"
      title="Spacing, radius, elevation"
      description="8-point grid with 4-point steps for fine adjustments. Two elevation levels only; surface contrast comes first."
    >
      <Specimen title="Spacing scale">
        <ul className="flex flex-col gap-2">
          {spacingScale.map((s) => (
            <li key={s.px} className="flex items-center gap-4">
              <span className="w-12 text-right text-body-sm text-text-secondary tabular-nums">
                {s.px}px
              </span>
              <span aria-hidden="true" className={cn('h-4 rounded-sm bg-primary', s.className)} />
              <code className="text-caption text-text-secondary">
                {s.className.replace('w-', 'p-/gap-/m-')}
              </code>
            </li>
          ))}
        </ul>
      </Specimen>
      <Specimen title="Layout sizes">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {layoutTokens.map((t) => (
            <div key={t.token} className="flex flex-col">
              <dt>
                <code className="text-body-sm font-medium text-text">{t.token}</code>
              </dt>
              <dd className="text-body-sm text-text-secondary tabular-nums">
                {values[t.token] ? remToPx(values[t.token]!) : '…'} · {t.usage}
              </dd>
            </div>
          ))}
        </dl>
      </Specimen>
      <Specimen title="Radius">
        <ul className="flex flex-wrap gap-6">
          {radii.map((r) => (
            <li key={r.token} className="flex flex-col items-start gap-2">
              <span
                aria-hidden="true"
                className={cn('size-20 border border-primary bg-primary-soft', r.className)}
              />
              <code className="text-body-sm font-medium">{r.token}</code>
              <span className="text-caption text-text-secondary">{r.usage}</span>
            </li>
          ))}
        </ul>
      </Specimen>
      <Specimen title="Elevation">
        <ul className="flex flex-wrap gap-6 rounded-md bg-bg p-6">
          {shadows.map((s) => (
            <li
              key={s.token}
              className={cn(
                'flex h-24 w-44 flex-col justify-end rounded-md bg-surface p-3',
                s.className,
              )}
            >
              <code className="text-body-sm font-medium">{s.token}</code>
              <span className="text-caption text-text-secondary">{s.usage}</span>
            </li>
          ))}
        </ul>
      </Specimen>
    </Section>
  );
}

/* ------------------------------------------------------------------ */

function MotionSection() {
  const [moved, setMoved] = useState(false);
  return (
    <Section
      id="motion"
      title="Motion"
      description="Opacity and transform only, easing cubic-bezier(0.2, 0, 0, 1). With “reduce motion” turned on in the OS, transitions become instant."
    >
      <Specimen title="Durations">
        <Button variant="secondary" onClick={() => setMoved((m) => !m)} className="w-fit">
          {moved ? 'Move back' : 'Play transitions'}
        </Button>
        <ul className="flex flex-col gap-3">
          {durations.map((d) => (
            <li key={d.token} className="flex flex-col gap-1">
              <span className="text-body-sm">
                <code className="font-medium">{d.token}</code>{' '}
                <span className="text-text-secondary">· {d.usage}</span>
              </span>
              <span className="relative h-8 overflow-hidden rounded-sm bg-surface-subtle">
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-0 top-1 size-6 rounded-sm bg-primary transition-transform ease-standard',
                    d.className,
                    moved ? 'translate-x-40' : 'translate-x-0',
                  )}
                />
              </span>
            </li>
          ))}
        </ul>
      </Specimen>
    </Section>
  );
}

/* ------------------------------------------------------------------ */

const sampleIcons = [Home, CalendarDays, MessageCircle, FileText, User, Search, Bell, Video];

function IconSection() {
  return (
    <Section
      id="icons"
      title="Iconography"
      description="lucide-react, stroke 1.75. 20px on desktop and inline, 24px for mobile navigation and primary actions. Icons are decorative (aria-hidden); icon-only buttons carry an aria-label."
    >
      <Specimen title="Sizes">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4 text-text">
            <span className="w-14 text-body-sm text-text-secondary">20px</span>
            {sampleIcons.map((Icon, i) => (
              <Icon key={i} aria-hidden="true" className="size-icon-sm" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-text">
            <span className="w-14 text-body-sm text-text-secondary">24px</span>
            {sampleIcons.map((Icon, i) => (
              <Icon key={i} aria-hidden="true" className="size-icon-md" />
            ))}
          </div>
        </div>
      </Specimen>
    </Section>
  );
}

export function Foundations() {
  return (
    <>
      <ColorSection />
      <TypeSection />
      <SpacingSection />
      <MotionSection />
      <IconSection />
    </>
  );
}
