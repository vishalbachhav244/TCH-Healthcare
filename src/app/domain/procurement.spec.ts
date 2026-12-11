import { describe, expect, it } from 'vitest';
import { countNeedsApproval } from './procurement';

describe('stock count approval', () => {
  it('lets small corrections through and holds larger ones for a second person', () => {
    expect(countNeedsApproval(10, 10)).toBe(false);
    expect(countNeedsApproval(10, 5)).toBe(false);
    expect(countNeedsApproval(10, 15)).toBe(false);
    expect(countNeedsApproval(10, 4)).toBe(true);
    expect(countNeedsApproval(10, 16)).toBe(true);
    expect(countNeedsApproval(7, 0)).toBe(true);
  });
});
