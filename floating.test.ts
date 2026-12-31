import { describe, expect, it } from 'vitest';
import { computeFloatingPosition, type FloatingInput } from '../floating';

const base: FloatingInput = {
  anchor: { top: 10, left: 100, width: 200, height: 36 },
  floating: { width: 288, height: 300 },
  viewport: { width: 1440, height: 900 },
  side: 'bottom',
  align: 'start',
  offset: 8,
  margin: 8,
};

describe('computeFloatingPosition', () => {
  it('opens below the anchor, aligned to its start', () => {
    expect(computeFloatingPosition(base)).toEqual({ top: 54, left: 100, side: 'bottom' });
  });

  it('aligns to the end of the anchor', () => {
    const pos = computeFloatingPosition({ ...base, align: 'end' });
    expect(pos.left).toBe(100 + 200 - 288);
  });

  it('flips up when there is no room below', () => {
    const pos = computeFloatingPosition({
      ...base,
      anchor: { ...base.anchor, top: 800 },
    });
    expect(pos.side).toBe('top');
    expect(pos.top).toBe(800 - 8 - 300);
    expect(pos.maxHeight).toBeUndefined();
  });

  it('stays below and scrolls when below still has the most room', () => {
    const pos = computeFloatingPosition({
      ...base,
      floating: { width: 288, height: 1000 },
    });
    expect(pos.side).toBe('bottom');
    expect(pos.maxHeight).toBe(900 - 46 - 8 - 8);
  });

  it('shifts to stay inside the viewport horizontally', () => {
    const right = computeFloatingPosition({
      ...base,
      anchor: { ...base.anchor, left: 1400, width: 30 },
    });
    expect(right.left).toBe(1440 - 288 - 8);
    const left = computeFloatingPosition({
      ...base,
      align: 'end',
      anchor: { ...base.anchor, left: 0, width: 30 },
    });
    expect(left.left).toBe(8);
  });

  it('places side tooltips on the right, or on the left when the right is full', () => {
    const input: FloatingInput = {
      ...base,
      side: 'right',
      align: 'center',
      anchor: { top: 400, left: 10, width: 40, height: 40 },
      floating: { width: 120, height: 28 },
    };
    expect(computeFloatingPosition(input)).toEqual({ top: 406, left: 58, side: 'right' });
    const flipped = computeFloatingPosition({
      ...input,
      anchor: { ...input.anchor, left: 1390 },
    });
    expect(flipped.side).toBe('left');
    expect(flipped.left).toBe(1390 - 8 - 120);
  });
});
