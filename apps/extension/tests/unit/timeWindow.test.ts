import { describe, it, expect } from 'vitest';
import { bucketTimestamp } from 'nightowl-shared-classifier';

describe('bucketTimestamp', () => {
  it('buckets 07:00 UTC as MORNING', () => {
    const ts = new Date('2026-06-15T07:00:00Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('MORNING');
  });

  it('buckets 11:59 UTC as MORNING (boundary)', () => {
    const ts = new Date('2026-06-15T11:59:59Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('MORNING');
  });

  it('buckets 12:00 UTC as AFTERNOON', () => {
    const ts = new Date('2026-06-15T12:00:00Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('AFTERNOON');
  });

  it('buckets 17:59 UTC as AFTERNOON (boundary)', () => {
    const ts = new Date('2026-06-15T17:59:59Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('AFTERNOON');
  });

  it('buckets 18:00 UTC as EVENING', () => {
    const ts = new Date('2026-06-15T18:00:00Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('EVENING');
  });

  it('buckets 23:59 UTC as EVENING (boundary)', () => {
    const ts = new Date('2026-06-15T23:59:59Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('EVENING');
  });

  it('buckets 00:00 UTC as NIGHT', () => {
    const ts = new Date('2026-06-16T00:00:00Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('NIGHT');
  });

  it('buckets 05:59 UTC as NIGHT (boundary)', () => {
    const ts = new Date('2026-06-15T05:59:59Z').getTime();
    expect(bucketTimestamp(ts, 'UTC')).toBe('NIGHT');
  });

  it('respects timezone offset — 02:00 UTC is EVENING in Los Angeles (19:00 previous day)', () => {
    const ts = new Date('2026-06-15T02:00:00Z').getTime();
    expect(bucketTimestamp(ts, 'America/Los_Angeles')).toBe('EVENING');
  });
});