import type { AppState, CheckInStatus, Goal, Habit, ThemePreference } from './types';

const CHECK_IN_STATUSES: CheckInStatus[] = ['full', 'small', 'rest'];
const THEMES: ThemePreference[] = ['system', 'light', 'dark'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseHabit(value: unknown): Habit {
  if (!isRecord(value)) throw new Error('Invalid habit');
  if (typeof value.id !== 'string' || typeof value.name !== 'string') {
    throw new Error('Invalid habit identity');
  }
  if (!Array.isArray(value.days) || !value.days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)) {
    throw new Error('Invalid habit schedule');
  }
  if (typeof value.createdAt !== 'string' || typeof value.archived !== 'boolean') {
    throw new Error('Invalid habit metadata');
  }
  return {
    id: value.id,
    name: value.name,
    days: [...new Set(value.days)] as number[],
    createdAt: value.createdAt,
    archived: value.archived,
  };
}

function parseGoal(value: unknown): Goal {
  if (!isRecord(value)) throw new Error('Invalid goal');
  if (typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('Invalid goal identity');
  }
  if (!isFiniteNumber(value.target) || !isFiniteNumber(value.current)) {
    throw new Error('Invalid goal progress');
  }
  if (typeof value.createdAt !== 'string') throw new Error('Invalid goal metadata');
  return {
    id: value.id,
    title: value.title,
    target: value.target,
    current: value.current,
    createdAt: value.createdAt,
  };
}

export function createEmptyState(): AppState {
  return { version: 1, habits: [], goals: [], logs: {}, theme: 'system' };
}

/** Parse only known, versioned local data; never silently accept malformed saves. */
export function parseState(raw: string): AppState {
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value) || value.version !== 1) throw new Error('Unsupported Daymark state');
  if (!Array.isArray(value.habits) || !Array.isArray(value.goals) || !isRecord(value.logs)) {
    throw new Error('Invalid Daymark state');
  }
  if (!THEMES.includes(value.theme as ThemePreference)) throw new Error('Invalid theme');

  const logs: AppState['logs'] = {};
  for (const [habitId, entries] of Object.entries(value.logs)) {
    if (!isRecord(entries)) throw new Error('Invalid check-in log');
    logs[habitId] = {};
    for (const [date, status] of Object.entries(entries)) {
      if (!CHECK_IN_STATUSES.includes(status as CheckInStatus)) {
        throw new Error('Invalid check-in status');
      }
      logs[habitId][date] = status as CheckInStatus;
    }
  }

  return {
    version: 1,
    habits: value.habits.map(parseHabit),
    goals: value.goals.map(parseGoal),
    logs,
    theme: value.theme as ThemePreference,
  };
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
