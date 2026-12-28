export type ThemePreference = 'system' | 'light' | 'dark';

export type CheckInStatus = 'full' | 'small' | 'rest';

export interface Habit {
  id: string;
  name: string;
  /** Monday is 0 and Sunday is 6, matching the existing Daymark data. */
  days: number[];
  createdAt: string;
  archived: boolean;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  createdAt: string;
}

export interface AppState {
  version: 1;
  habits: Habit[];
  goals: Goal[];
  /** habit id -> local YYYY-MM-DD -> check-in status */
  logs: Record<string, Record<string, CheckInStatus>>;
  theme: ThemePreference;
}
