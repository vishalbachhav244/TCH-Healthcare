import { describe, expect, it } from 'vitest';
import { bedTurnaround } from './support';

const day = 86_400_000;
const task = (requestedAt: number, changedAt: number, status = 'Completed' as const) => ({
  service: 'Housekeeping' as const,
  status,
  requestedAt,
  changedAt,
});

describe('bedTurnaround', () => {
  const now = 100 * day;

  it('averages request to ready for beds finished recently', () => {
    expect(
      bedTurnaround([task(now - 3_600_000, now - 1_800_000), task(now - 2_400_000, now)], now),
    ).toEqual({
      minutes: 35,
      beds: 2,
    });
  });

  it('ignores old, open and other-service tasks', () => {
    expect(
      bedTurnaround(
        [
          task(now - 40 * day, now - 39 * day),
          task(now - 100, now, 'Cancelled' as never),
          { ...task(now - 100, now), service: 'Dietary' as never },
        ],
        now,
      ),
    ).toBeUndefined();
  });
});
