/** Token metadata for the styleguide. Values are read live from CSS, never duplicated here. */

export interface ColorToken {
  token: string;
  usage: string;
}

export const colorGroups: { title: string; tokens: ColorToken[] }[] = [
  {
    title: 'Neutrals',
    tokens: [
      { token: '--color-bg', usage: 'App background (warm linen)' },
      { token: '--color-surface', usage: 'Cards, sheets, panels, table body' },
      { token: '--color-surface-subtle', usage: 'Section backgrounds, hover rows, sidebar' },
      { token: '--color-border', usage: 'Decorative dividers' },
      { token: '--color-border-strong', usage: 'Card outlines when needed' },
      { token: '--color-border-input', usage: 'Input, checkbox, radio borders' },
      { token: '--color-text', usage: 'Primary text' },
      { token: '--color-text-secondary', usage: 'Secondary text, captions' },
      { token: '--color-text-placeholder', usage: 'Placeholders, disabled text' },
    ],
  },
  {
    title: 'Brand',
    tokens: [
      { token: '--color-primary', usage: 'Primary buttons, links, active nav, focus ring' },
      { token: '--color-primary-hover', usage: 'Hover / pressed' },
      { token: '--color-primary-soft', usage: 'Selected states, chips, soft highlights' },
      { token: '--color-primary-strong', usage: 'Text on primary-soft' },
      { token: '--color-accent-soft', usage: 'Warm highlight: next appointment, nudges' },
      { token: '--color-accent-text', usage: 'Text on accent-soft' },
      { token: '--color-on-primary', usage: 'Text and icons on filled primary / error' },
    ],
  },
  {
    title: 'Semantic',
    tokens: [
      { token: '--color-success', usage: 'Confirmed, paid, done' },
      { token: '--color-success-soft', usage: 'Success background' },
      { token: '--color-warning', usage: 'Pending, late, action needed' },
      { token: '--color-warning-soft', usage: 'Warning background' },
      { token: '--color-error', usage: 'Errors, cancellations, destructive' },
      { token: '--color-error-soft', usage: 'Error background' },
      { token: '--color-error-hover', usage: 'Destructive button hover' },
      { token: '--color-info', usage: 'Teleconsultation, information' },
      { token: '--color-info-soft', usage: 'Info background' },
    ],
  },
  {
    title: 'Calendar motives',
    tokens: (['sage', 'apricot', 'lavender', 'sky', 'sand', 'rose'] as const).flatMap((m) => [
      {
        token: `--color-motive-${m}`,
        usage: `${m[0]!.toUpperCase()}${m.slice(1)} — event left border`,
      },
      {
        token: `--color-motive-${m}-soft`,
        usage: `${m[0]!.toUpperCase()}${m.slice(1)} — event fill, avatar`,
      },
    ]),
  },
];

export type ContrastKind = 'text' | 'ui';

export interface ContrastPair {
  fg: string;
  bg: string;
  kind: ContrastKind;
  note: string;
}

/** WCAG 2.2: text ≥ 4.5:1, UI boundaries & icons ≥ 3:1 (SDD §5.1). */
export const contrastPairs: { title: string; pairs: ContrastPair[] }[] = [
  {
    title: 'Text on neutrals',
    pairs: [
      { fg: '--color-text', bg: '--color-bg', kind: 'text', note: 'Body text' },
      {
        fg: '--color-text',
        bg: '--color-surface-subtle',
        kind: 'text',
        note: 'Text on sections, sidebar',
      },
      {
        fg: '--color-text-secondary',
        bg: '--color-bg',
        kind: 'text',
        note: 'Captions on the page',
      },
      {
        fg: '--color-text-secondary',
        bg: '--color-surface',
        kind: 'text',
        note: 'Captions in cards',
      },
      {
        fg: '--color-text-secondary',
        bg: '--color-surface-subtle',
        kind: 'text',
        note: 'Table headers, sidebar',
      },
      {
        fg: '--color-text-placeholder',
        bg: '--color-surface',
        kind: 'text',
        note: 'Input placeholders',
      },
      {
        fg: '--color-border-input',
        bg: '--color-surface',
        kind: 'ui',
        note: 'Field & checkbox borders',
      },
      { fg: '--color-border-input', bg: '--color-bg', kind: 'ui', note: 'Switch track (off)' },
    ],
  },
  {
    title: 'Brand',
    pairs: [
      { fg: '--color-on-primary', bg: '--color-primary', kind: 'text', note: 'Primary button' },
      {
        fg: '--color-on-primary',
        bg: '--color-primary-hover',
        kind: 'text',
        note: 'Primary button hover',
      },
      { fg: '--color-primary', bg: '--color-surface', kind: 'text', note: 'Links, ghost buttons' },
      { fg: '--color-primary', bg: '--color-bg', kind: 'text', note: 'Links on the page' },
      { fg: '--color-primary', bg: '--color-bg', kind: 'ui', note: 'Focus ring' },
      {
        fg: '--color-primary-strong',
        bg: '--color-primary-soft',
        kind: 'text',
        note: 'Chips, selected items',
      },
      {
        fg: '--color-accent-text',
        bg: '--color-accent-soft',
        kind: 'text',
        note: 'Next appointment card',
      },
    ],
  },
  {
    title: 'Semantic',
    pairs: [
      { fg: '--color-success', bg: '--color-success-soft', kind: 'text', note: 'Success badge' },
      { fg: '--color-warning', bg: '--color-warning-soft', kind: 'text', note: 'Warning badge' },
      { fg: '--color-error', bg: '--color-error-soft', kind: 'text', note: 'Error badge' },
      { fg: '--color-info', bg: '--color-info-soft', kind: 'text', note: 'Info badge' },
      { fg: '--color-error', bg: '--color-surface', kind: 'text', note: 'Field error message' },
      { fg: '--color-on-primary', bg: '--color-error', kind: 'text', note: 'Destructive button' },
      {
        fg: '--color-on-primary',
        bg: '--color-error-hover',
        kind: 'text',
        note: 'Destructive hover',
      },
      { fg: '--color-on-primary', bg: '--color-text', kind: 'text', note: 'Tooltip' },
    ],
  },
  {
    title: 'Calendar motives',
    pairs: (['sage', 'apricot', 'lavender', 'sky', 'sand', 'rose'] as const).flatMap((m) => [
      {
        fg: '--color-text',
        bg: `--color-motive-${m}-soft`,
        kind: 'text' as const,
        note: `Event text on ${m}`,
      },
      {
        fg: `--color-motive-${m}`,
        bg: `--color-motive-${m}-soft`,
        kind: 'ui' as const,
        note: `${m} border on its fill`,
      },
    ]),
  },
];

export const typeScale = [
  {
    token: 'display',
    className: 'text-display font-semibold',
    mobile: 'Home greeting',
    desktop: '—',
    sample: 'Good morning, Léa',
  },
  {
    token: 'h1',
    className: 'text-h1 font-semibold',
    mobile: 'Screen titles',
    desktop: 'Page titles',
    sample: 'Your appointments',
  },
  {
    token: 'h2',
    className: 'text-h2 font-semibold',
    mobile: 'Section titles',
    desktop: 'Section titles',
    sample: 'Next available slots',
  },
  {
    token: 'h3',
    className: 'text-h3 font-semibold',
    mobile: 'Card titles',
    desktop: 'Panel titles',
    sample: 'Dr. Camille Laurent',
  },
  {
    token: 'body-lg',
    className: 'text-body-lg',
    mobile: 'Main body',
    desktop: '—',
    sample: 'You’ll get a reminder 24 h before your visit.',
  },
  {
    token: 'body',
    className: 'text-body',
    mobile: 'Secondary body, inputs',
    desktop: 'Main body',
    sample: 'Bring your Carte Vitale and previous results.',
  },
  {
    token: 'body-sm',
    className: 'text-body-sm',
    mobile: 'Captions, metadata',
    desktop: 'Table cells',
    sample: 'General practitioner · Paris 10e',
  },
  {
    token: 'caption',
    className: 'text-caption',
    mobile: 'Tab bar labels, badges',
    desktop: 'Badges, timestamps',
    sample: 'Updated 2 min ago',
  },
] as const;

export const spacingScale = [
  { px: 4, className: 'w-1' },
  { px: 8, className: 'w-2' },
  { px: 12, className: 'w-3' },
  { px: 16, className: 'w-4' },
  { px: 24, className: 'w-6' },
  { px: 32, className: 'w-8' },
  { px: 40, className: 'w-10' },
  { px: 48, className: 'w-12' },
  { px: 64, className: 'w-16' },
] as const;

export const layoutTokens = [
  { token: '--spacing-screen', usage: 'Mobile screen side padding' },
  { token: '--spacing-page', usage: 'Desktop page padding' },
  { token: '--spacing-card', usage: 'Desktop card padding' },
  { token: '--spacing-touch', usage: 'Minimum touch target (mobile)' },
  { token: '--spacing-target-min', usage: 'Minimum target (desktop, 2.5.8)' },
  { token: '--spacing-row-compact', usage: 'Table row, compact' },
  { token: '--spacing-row-comfortable', usage: 'Table row, comfortable' },
  { token: '--spacing-cta', usage: 'Sticky bottom CTA button height' },
  { token: '--spacing-tabbar', usage: 'Bottom tab bar height (+ safe area)' },
  { token: '--spacing-drawer', usage: 'Right drawer width' },
  { token: '--spacing-phone-w', usage: 'Phone frame width' },
  { token: '--spacing-phone-h', usage: 'Phone frame height' },
] as const;

export const radii = [
  { token: '--radius-sm', className: 'rounded-sm', usage: 'Inputs, badges' },
  { token: '--radius-md', className: 'rounded-md', usage: 'Buttons, cards' },
  { token: '--radius-lg', className: 'rounded-lg', usage: 'Bottom sheets, modals' },
  { token: '--radius-full', className: 'rounded-full', usage: 'Pills, avatars' },
] as const;

export const shadows = [
  { token: '--shadow-1', className: 'shadow-1', usage: 'Cards' },
  { token: '--shadow-2', className: 'shadow-2', usage: 'Sheets, popovers, modals' },
  { token: '--shadow-up', className: 'shadow-up', usage: 'Sticky bottom CTA area' },
] as const;

export const durations = [
  { token: '--duration-fast', className: 'duration-(--duration-fast)', usage: 'Hover, press' },
  { token: '--duration-base', className: 'duration-(--duration-base)', usage: 'Expand / collapse' },
  {
    token: '--duration-slow',
    className: 'duration-(--duration-slow)',
    usage: 'Sheets, page transitions',
  },
] as const;
