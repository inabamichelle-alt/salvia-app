import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { IconButton } from '@/shared/ui';
import { patientCopy as copy } from '../copy';

interface ScreenProps {
  /** Fixed header above the scrolling content (usually an <AppBar>). */
  header?: ReactNode;
  /** Fixed footer below the content (usually a <StickyCta>). */
  footer?: ReactNode;
  children: ReactNode;
  /** Extra classes for the scrolling content area. */
  className?: string;
}

/**
 * One patient-app screen: <main> filling the space above the tab bar, with a
 * fixed header, a scrolling body and an optional fixed footer (a sticky CTA
 * sits directly above the tab bar). Because the header, footer and tab bar sit
 * outside the scroll area, they never cover focused content (SDD §5.3).
 */
export function Screen({ header, footer, children, className }: ScreenProps) {
  return (
    <main id="main" className="flex h-full min-h-0 flex-col">
      {header}
      <div
        data-scroll-area
        // Children never shrink: a long screen scrolls instead of squashing buttons.
        className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain *:shrink-0', className)}
      >
        {children}
        {/* Grows by the on-screen keyboard's height so the last field can scroll above it
            (useKeepFocusedFieldVisible). Zero when the keyboard is closed. */}
        <div aria-hidden="true" className="h-(--keyboard-inset,0px)" />
      </div>
      {footer}
    </main>
  );
}

interface AppBarProps {
  title: ReactNode;
  /** Where the back button goes; defaults to the previous page. Pass null to hide it. */
  backTo?: string | null;
  /** Custom back behaviour (e.g. the appointment detail's origin rule); wins over backTo. */
  onBack?: () => void;
  /** Optional trailing action (an IconButton). */
  action?: ReactNode;
  /** Extra content under the title row (e.g. a Stepper or a search field). */
  children?: ReactNode;
  /** Use "p" when the screen's h1 is in the body (booking steps ask a question there). */
  titleAs?: 'h1' | 'p';
}

/**
 * Top app bar for screens below a tab root (SDD §8.1): back chevron (44px),
 * title, optional action. The title is the screen's h1, styled at h3 size.
 */
export function AppBar({ title, backTo, onBack, action, children, titleAs = 'h1' }: AppBarProps) {
  const Title = titleAs;
  const navigate = useNavigate();
  const goBack = () => {
    if (onBack) onBack();
    else if (typeof backTo === 'string') navigate(backTo);
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/app/home');
  };
  return (
    <header className="shrink-0 border-b border-border bg-bg">
      <div className="flex min-h-14 items-center gap-1 px-2">
        {backTo !== null ? (
          <IconButton icon={ChevronLeft} label={copy.back} onClick={goBack} />
        ) : (
          <span className="w-3" aria-hidden="true" />
        )}
        <Title
          tabIndex={titleAs === 'h1' ? -1 : undefined}
          className="min-w-0 flex-1 truncate text-h3 font-semibold text-text"
        >
          {title}
        </Title>
        {action ?? <span className="size-touch" aria-hidden="true" />}
      </div>
      {children && <div className="px-screen pb-3">{children}</div>}
    </header>
  );
}

/** Large h1 title for tab root screens (SDD §8.1). */
export function LargeTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h1 tabIndex={-1} className={cn('text-h1 font-semibold text-text', className)}>
      {children}
    </h1>
  );
}

/**
 * Sticky bottom CTA area (SDD §8.1): white, subtle top shadow, full-width
 * 52px button(s). Lives in the Screen footer.
 */
export function StickyCta({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col gap-2 bg-surface px-screen pt-3 pb-4 shadow-up">
      {note && <div className="text-center text-body-sm text-text-secondary">{note}</div>}
      {children}
    </div>
  );
}

/** Section with an h2 title, used on Home and the profile. */
export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h2 font-semibold text-text">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
