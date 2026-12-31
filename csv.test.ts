import { describe, expect, it } from 'vitest';
import { buildCsv } from '../csv';

describe('buildCsv', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(
      buildCsv(
        ['Patient', 'Amount'],
        [
          ['Martin, Léa', 30],
          ['Say "hi"', null],
        ],
      ),
    ).toBe('Patient,Amount\r\n"Martin, Léa",30\r\n"Say ""hi""",\r\n');
  });
});
