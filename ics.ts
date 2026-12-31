/**
 * "Add to calendar": a real .ics file (RFC 5545) built from mock data and
 * downloaded in the browser. No external service involved.
 */
import { now as demoNow } from '@/shared/data/clock';

export interface CalendarEvent {
  uid: string;
  title: string;
  start: Date | string;
  end: Date | string;
  location?: string;
  description?: string;
}

const toDate = (d: Date | string) => (typeof d === 'string' ? new Date(d) : d);

/** 20261214T093000Z */
const icsDate = (d: Date | string) =>
  toDate(d)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/** Escape text values: backslash, semicolon, comma and line breaks. */
const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

export function buildIcs(event: CalendarEvent, now: Date = demoNow()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Salvia//Patient app prototype//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}@salvia.example`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(event.start)}`,
    `DTEND:${icsDate(event.end)}`,
    `SUMMARY:${icsText(event.title)}`,
    event.location && `LOCATION:${icsText(event.location)}`,
    event.description && `DESCRIPTION:${icsText(event.description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT24H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(event.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return lines.join('\r\n') + '\r\n';
}

/** Start a download of the event as `filename`.ics. */
export function downloadIcs(event: CalendarEvent, filename: string) {
  const blob = new Blob([buildIcs(event)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
