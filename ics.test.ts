import { describe, expect, it } from 'vitest';
import { buildIcs } from '../ics';

describe('buildIcs', () => {
  it('builds a valid single-event calendar with escaped text and a 24 h reminder', () => {
    const ics = buildIcs(
      {
        uid: 'apt_1',
        title: 'Appointment with Dr. Camille Laurent',
        start: '2026-12-11T15:40:00.000Z',
        end: '2026-12-11T16:00:00.000Z',
        location: 'Centre de Santé, 12 Rue des Récollets; Paris',
      },
      new Date('2026-12-10T10:00:00.000Z'),
    );
    const lines = ics.split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('DTSTART:20261211T154000Z');
    expect(lines).toContain('DTEND:20261211T160000Z');
    expect(lines).toContain('UID:apt_1@salvia.example');
    expect(lines).toContain('LOCATION:Centre de Santé\\, 12 Rue des Récollets\\; Paris');
    expect(lines).toContain('TRIGGER:-PT24H');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});
