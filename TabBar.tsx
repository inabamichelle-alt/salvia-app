import { useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import {
  CalendarDays,
  CircleUserRound,
  FileText,
  House,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { accountPatientIds, unreadThreadCount } from '@/shared/data/selectors';
import { useDb } from '@/shared/data/store';
import { CountBadge } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { tabFor } from '../lib/nav';

interface Tab {
  to: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  countLabel?: string;
}

/**
 * Bottom tab bar (SDD §8.1): 64px + safe area (the phone device pads for it),
 * white surface, top hairline. Active = primary icon + 500-weight label;
 * badge counts for Messages and Documents. Rendered once by PatientLayout,
 * below every signed-in screen. A tap always opens the tab's root screen,
 * even on the active tab; `onSelect` lets the layout reset the screen.
 */
export function TabBar({ onSelect }: { onSelect: () => void }) {
  const { pathname } = useLocation();
  const active = tabFor(pathname);
  const account = useDb((s) => s.account);
  const threads = useDb((s) => s.threads);
  const documents = useDb((s) => s.documents);

  const { unread, newDocs } = useMemo(() => {
    const ids = accountPatientIds(account);
    return {
      unread: unreadThreadCount(threads, 'patient', ids),
      newDocs: documents.filter(
        (d) => ids.includes(d.patientId) && d.sharedBy === 'practice' && !d.seenByPatient,
      ).length,
    };
  }, [account, threads, documents]);

  const tabs: Tab[] = [
    { to: '/app/home', label: copy.tabs.home, icon: House },
    { to: '/app/appointments', label: copy.tabs.appointments, icon: CalendarDays },
    {
      to: '/app/messages',
      label: copy.tabs.messages,
      icon: MessageCircle,
      count: unread,
      countLabel: copy.tabs.unreadMessages(unread),
    },
    {
      to: '/app/documents',
      label: copy.tabs.documents,
      icon: FileText,
      count: newDocs,
      countLabel: copy.tabs.newDocuments(newDocs),
    },
    { to: '/app/account', label: copy.tabs.account, icon: CircleUserRound },
  ];

  return (
    <nav aria-label={copy.tabs.label} className="shrink-0 border-t border-border bg-surface">
      <ul className="grid min-h-tabbar grid-cols-5">
        {tabs.map(({ to, label, icon: Icon, count, countLabel }) => (
          <li key={to} className="flex">
            <Link
              to={to}
              aria-current={to === active ? 'page' : undefined}
              onClick={onSelect}
              className={cn(
                'flex min-h-touch min-w-touch flex-1 flex-col items-center justify-center gap-1 rounded-md py-1.5 text-caption',
                to === active
                  ? 'font-medium text-primary'
                  : 'text-text-secondary ui-hover:text-text',
              )}
            >
              <span className="relative">
                <Icon aria-hidden="true" className="size-icon-md" />
                {count !== undefined && countLabel && (
                  <CountBadge
                    count={count}
                    label={countLabel}
                    className="absolute -top-1.5 left-4 ring-2 ring-surface"
                  />
                )}
              </span>
              {/* Never truncated. "Appointments" is a few px wider than its cell, so the label may
                  use 4px of the gap on each side; at large text sizes long labels wrap onto two
                  lines instead of overlapping their neighbours (SDD §5.11). */}
              <span className="-mx-1 w-[calc(100%+var(--spacing)*2)] text-center leading-tight break-words hyphens-auto">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
