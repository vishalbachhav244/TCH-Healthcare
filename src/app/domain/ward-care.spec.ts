import { describe, expect, it } from 'vitest';
import { parseVitals, vitalFlags } from './ward-care';

describe('vital signs', () => {
  it('keeps blank fields out and reads the rest', () => {
    expect(parseVitals({ pulse: '82', temperature: '', spo2: '97' })).toEqual({
      pulse: 82,
      spo2: 97,
    });
  });

  it('rejects readings that cannot be real', () => {
    expect(parseVitals({ pulse: '900' })).toContain('pulse');
    expect(parseVitals({ temperature: 'warm' })).toContain('temperature');
  });

  it('wants both pressure readings and a sensible pair', () => {
    expect(parseVitals({ systolic: '120' })).toContain('both');
    expect(parseVitals({ systolic: '80', diastolic: '90' })).toContain('lower');
    expect(parseVitals({ systolic: '120', diastolic: '80' })).toEqual({
      systolic: 120,
      diastolic: 80,
    });
  });

  it('flags readings outside the usual range', () => {
    expect(vitalFlags({ pulse: 130, spo2: 88, temperature: 37 })).toEqual([
      'Pulse high',
      'Oxygen saturation low',
    ]);
    expect(vitalFlags(undefined)).toEqual([]);
  });
});
