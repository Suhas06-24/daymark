import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, EmptyState, Field, PageHeader, Screen } from '../../src/components/ui';
import { WEEKDAYS } from '../../src/domain/dates';
import { useApp } from '../../src/state/AppContext';

export default function HabitsScreen() {
  const { state, colors, addHabit, setHabitArchived } = useApp();
  const [name, setName] = useState('');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState<string | null>(null);

  function toggleDay(day: number) {
    setDays((current) => current.includes(day)
      ? current.filter((value) => value !== day)
      : [...current, day].sort((a, b) => a - b));
  }

  function submit() {
    if (!name.trim()) {
      setError('Give your habit a name.');
      return;
    }
    if (days.length === 0) {
      setError('Choose at least one day.');
      return;
    }
    addHabit(name, days);
    setName('');
    setError(null);
  }

  return (
    <Screen>
      <PageHeader eyebrow="Routines" title="Habits" subtitle="Make the plan fit your real week." />
      <Card>
        <Field label="Habit name" value={name} onChangeText={setName} placeholder="e.g. Walk for 20 minutes" />
        <Text style={[styles.label, { color: colors.text }]}>Repeat on</Text>
        <View style={styles.days}>
          {WEEKDAYS.map((label, day) => {
            const selected = days.includes(day);
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => toggleDay(day)}
                style={[
                  styles.day,
                  {
                    backgroundColor: selected ? colors.accent : colors.surfaceMuted,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ color: selected ? colors.accentText : colors.text, fontWeight: '600' }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <Button label="Add habit" variant="primary" onPress={submit} />
      </Card>

      {state.habits.length === 0 ? (
        <EmptyState title="No habits yet" body="Your first routine will appear here and on Today." />
      ) : (
        state.habits.map((habit) => (
          <Card key={habit.id}>
            <View style={styles.habitRow}>
              <View style={styles.habitInfo}>
                <Text style={[styles.habitName, { color: colors.text }]}>{habit.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>
                  {habit.days.map((day) => WEEKDAYS[day]).join(' · ')}
                  {habit.archived ? ' · Archived' : ''}
                </Text>
              </View>
              <Button
                compact
                variant="ghost"
                label={habit.archived ? 'Restore' : 'Archive'}
                onPress={() => setHabitArchived(habit.id, !habit.archived)}
              />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600' },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  day: { minWidth: 48, minHeight: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  habitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  habitInfo: { flex: 1, gap: 4 },
  habitName: { fontSize: 17, fontWeight: '700' },
});
