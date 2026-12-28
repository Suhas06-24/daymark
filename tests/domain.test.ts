import { describe, expect, it } from 'vitest';
import { habitsForDate, isValidDateString, toLocalDate, weekdayIndex } from '../src/domain/dates';
import { createEmptyState, parseState } from '../src/domain/state';
import type { AppState, Habit } from '../src/domain/types';

const habit: Habit = {
  id: 'habit-test',
  name: 'Test habit',
  days: [0, 2, 4],
  createdAt: '2027-01-01T00:00:00.000Z',
  archived: false,
};

describe('local calendar dates', () => {
  it('uses local calendar fields rather than UTC dates', () => {
    const date = new Date(2027, 0, 4, 23, 30);
    expect(toLocalDate(date)).toBe('2027-01-04');
    expect(weekdayIndex(date)).toBe(0);
  });

  it('uses Monday=0 through Sunday=6', () => {
    expect(weekdayIndex(new Date(2027, 0, 4))).toBe(0);
    expect(weekdayIndex(new Date(2027, 0, 10))).toBe(6);
  });

  it('filters archived habits and schedules', () => {
    const monday = new Date(2027, 0, 4);
    expect(habitsForDate([habit], monday)).toHaveLength(1);
    expect(habitsForDate([{ ...habit, archived: true }], monday)).toHaveLength(0);
    expect(habitsForDate([habit], new Date(2027, 0, 5))).toHaveLength(0);
  });

  it('rejects impossible calendar dates', () => {
    expect(isValidDateString('2028-02-29')).toBe(true);
    expect(isValidDateString('2027-02-29')).toBe(false);
    expect(isValidDateString('2027-01-01T00:00:00Z')).toBe(false);
  });
});

describe('versioned local state', () => {
  it('round-trips a valid state', () => {
    const state: AppState = {
      ...createEmptyState(),
      habits: [habit],
      logs: { [habit.id]: { '2027-01-04': 'full' } },
      theme: 'dark',
    };
    expect(parseState(JSON.stringify(state))).toEqual(state);
  });

  it('rejects malformed or unsupported state instead of accepting it', () => {
    expect(() => parseState('{"version":2}')).toThrow();
    expect(() => parseState('{"version":1,"habits":[],"goals":[],"logs":{},"theme":"sepia"}')).toThrow();
    expect(() => parseState('not json')).toThrow();
  });
});
