/**
 * Collision-aware placement for floating layers (dropdowns, popovers, menus,
 * listboxes, tooltips). Pure, in viewport pixels, so it can be unit-tested.
 * Written by hand: no positioning library (CLAUDE.md, SDD §10.1).
 */

export type FloatingSide = 'top' | 'bottom' | 'right' | 'left';
export type FloatingAlign = 'start' | 'center' | 'end';

export interface FloatingRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface FloatingInput {
  anchor: FloatingRect;
  /** Natural size of the floating element (before any max-height). */
  floating: { width: number; height: number };
  viewport: { width: number; height: number };
  /** Preferred side; flips to the opposite one when that has more room. */
  side: FloatingSide;
  align: FloatingAlign;
  /** Gap between anchor and floating element. */
  offset: number;
  /** Minimum distance kept from the viewport edges. */
  margin: number;
}

export interface FloatingPosition {
  top: number;
  left: number;
  /** The side actually used after flipping. */
  side: FloatingSide;
  /** Set when the element is taller than the room on its side: it should scroll. */
  maxHeight?: number;
}

const opposite: Record<FloatingSide, FloatingSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, Math.max(min, max)));

/** Start of the floating element along the cross axis for an alignment. */
function aligned(start: number, length: number, size: number, align: FloatingAlign) {
  if (align === 'start') return start;
  if (align === 'end') return start + length - size;
  return start + length / 2 - size / 2;
}

export function computeFloatingPosition({
  anchor,
  floating,
  viewport,
  side,
  align,
  offset,
  margin,
}: FloatingInput): FloatingPosition {
  const bottom = anchor.top + anchor.height;
  const right = anchor.left + anchor.width;
  const room: Record<FloatingSide, number> = {
    top: anchor.top - offset - margin,
    bottom: viewport.height - bottom - offset - margin,
    left: anchor.left - offset - margin,
    right: viewport.width - right - offset - margin,
  };
  const vertical = side === 'top' || side === 'bottom';
  const need = vertical ? floating.height : floating.width;
  // Keep the preferred side when it fits, or when it still has the most room.
  const used = need <= room[side] || room[side] >= room[opposite[side]] ? side : opposite[side];

  if (vertical) {
    const available = Math.max(0, room[used]);
    const height = Math.min(floating.height, available);
    const top = used === 'bottom' ? bottom + offset : anchor.top - offset - height;
    const left = clamp(
      aligned(anchor.left, anchor.width, floating.width, align),
      margin,
      viewport.width - floating.width - margin,
    );
    return {
      top,
      left,
      side: used,
      maxHeight: floating.height > available ? available : undefined,
    };
  }

  const left = used === 'right' ? right + offset : anchor.left - offset - floating.width;
  const available = viewport.height - 2 * margin;
  const top = clamp(
    aligned(anchor.top, anchor.height, floating.height, align),
    margin,
    viewport.height - floating.height - margin,
  );
  return {
    top,
    left,
    side: used,
    maxHeight: floating.height > available ? available : undefined,
  };
}
