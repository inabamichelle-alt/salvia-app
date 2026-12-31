import { describe, expect, it } from 'vitest';
import { buildPdf } from '../pdf';

const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);

describe('buildPdf', () => {
  it('writes a valid xref table whose offsets point at each object', () => {
    const pdf = text(buildPdf([{ text: 'Ordonnance (Dr. Laurent) — été', bold: true }], 'Test'));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    const startxref = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const offsets = [...pdf.matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
    offsets.forEach((o, i) => expect(pdf.slice(o).startsWith(`${i + 1} 0 obj`)).toBe(true));
    // Parentheses escaped, Latin-1 kept, the em dash replaced.
    expect(pdf).toContain('(Ordonnance \\(Dr. Laurent\\) ? \xe9t\xe9) Tj');
  });
});
