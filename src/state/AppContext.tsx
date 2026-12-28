import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { createEmptyState, createId, parseState } from '../domain/state';
import type {
  AppState,
  CheckInStatus,
  Habit,
  ThemePreference,
} from '../domain/types';
import { colorsFor, resolveTheme, type ThemeColors } from '../theme';

const STORAGE_KEY = 'daymark.native.state.v1';

interface AppContextValue {
  state: AppState;
  ready: boolean;
  storageError: string | null;
  colors: ThemeColors;
  resolvedTheme: 'light' | 'dark';
  addHabit: (name: string, days: number[]) => void;
  setHabitArchived: (id: string, archived: boolean) => void;
  setCheckIn: (habitId: string, date: string, status: CheckInStatus) => void;
  clearCheckIn: (habitId: string, date: string) => void;
  addGoal: (title: string, target: number, current: number) => void;
  changeGoal: (id: string, delta: number) => void;
  setTheme: (theme: ThemePreference) => void;
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const systemTheme = useColorScheme();
  const [state, setState] = useState<AppState>(createEmptyState);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        try {
          setState(parseState(raw));
        } catch {
          setStorageError('Your saved data could not be read. Your original save has not been overwritten.');
        }
      })
      .catch(() => {
        if (mounted) setStorageError('Local storage is unavailable. Export or resolve storage before closing the app.');
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || storageError) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
      setStorageError('Daymark could not save your latest change on this device.');
    });
  }, [state, ready, storageError]);

  const resolvedTheme = resolveTheme(state.theme, systemTheme);
  const colors = useMemo(() => colorsFor(resolvedTheme), [resolvedTheme]);

  const addHabit = useCallback((name: string, days: number[]) => {
    const habit: Habit = {
      id: createId('habit'),
      name: name.trim(),
      days: [...days].sort((a, b) => a - b),
      createdAt: new Date().toISOString(),
      archived: false,
    };
    setState((current) => ({ ...current, habits: [...current.habits, habit] }));
  }, []);

  const setHabitArchived = useCallback((id: string, archived: boolean) => {
    setState((current) => ({
      ...current,
      habits: current.habits.map((habit) => habit.id === id ? { ...habit, archived } : habit),
    }));
  }, []);

  const setCheckIn = useCallback((habitId: string, date: string, status: CheckInStatus) => {
    setState((current) => ({
      ...current,
      logs: {
        ...current.logs,
        [habitId]: {
          ...(current.logs[habitId] ?? {}),
          [date]: status,
        },
      },
    }));
  }, []);

  const clearCheckIn = useCallback((habitId: string, date: string) => {
    setState((current) => {
      const habitLogs = { ...(current.logs[habitId] ?? {}) };
      delete habitLogs[date];
      const logs = { ...current.logs };
      if (Object.keys(habitLogs).length === 0) delete logs[habitId];
      else logs[habitId] = habitLogs;
      return { ...current, logs };
    });
  }, []);

  const addGoal = useCallback((title: string, target: number, current: number) => {
    setState((currentState) => ({
      ...currentState,
      goals: [
        ...currentState.goals,
        {
          id: createId('goal'),
          title: title.trim(),
          target,
          current,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const changeGoal = useCallback((id: string, delta: number) => {
    setState((current) => ({
      ...current,
      goals: current.goals.map((goal) => goal.id === id
        ? { ...goal, current: Math.max(0, goal.current + delta) }
        : goal),
    }));
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((current) => ({ ...current, theme }));
  }, []);

  const resetData = useCallback(() => {
    setState(createEmptyState());
    setStorageError(null);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {
      setStorageError('The local reset could not be completed. Please try again.');
    });
  }, []);

  const value: AppContextValue = {
    state,
    ready,
    storageError,
    colors,
    resolvedTheme,
    addHabit,
    setHabitArchived,
    setCheckIn,
    clearCheckIn,
    addGoal,
    changeGoal,
    setTheme,
    resetData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
