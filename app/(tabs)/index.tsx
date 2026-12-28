import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, EmptyState, PageHeader, Screen } from '../../src/components/ui';
import { formatLongDate, habitsForDate, toLocalDate, WEEKDAYS } from '../../src/domain/dates';
import type { CheckInStatus } from '../../src/domain/types';
import { useApp } from '../../src/state/AppContext';

const statusLabels: Record<CheckInStatus, string> = {
  full: 'Done',
  small: 'Small step',
  rest: 'Rest',
};

export default function TodayScreen() {
  const router = useRouter();
  const { state, ready, colors, storageError, setCheckIn, clearCheckIn } = useApp();
  const today = new Date();
  const date = toLocalDate(today);
  const scheduled = habitsForDate(state.habits, today);

  return (
    <Screen>
      <PageHeader
        eyebrow="Daymark"
        title={formatLongDate(today)}
        subtitle="A little progress, honestly recorded."
      />
      {!ready ? <Text style={{ color: colors.muted }}>Loading your local planner…</Text> : null}
      {storageError ? <Text style={{ color: colors.danger }}>{storageError}</Text> : null}
      {scheduled.length === 0 ? (
        <EmptyState
          title="Your day is open"
          body="Add a habit to see it here. You can choose the days that fit your life."
          action={<Button label="Add your first habit" variant="primary" onPress={() => router.push('/habits')} />}
        />
      ) : (
        scheduled.map((habit) => {
          const status = state.logs[habit.id]?.[date] as CheckInStatus | undefined;
          return (
            <Card key={habit.id}>
              <View style={styles.habitHeading}>
                <View style={styles.habitTitle}>
                  <Text style={[styles.habitName, { color: colors.text }]}>{habit.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>
                    {habit.days.map((day) => WEEKDAYS[day]).join(' · ')}
                  </Text>
                </View>
                {status ? (
                  <Text style={[styles.status, { color: colors.accent }]}>{statusLabels[status]}</Text>
                ) : null}
              </View>
              <View style={styles.actions}>
                <Button
                  compact
                  label="Done"
                  variant={status === 'full' ? 'primary' : 'secondary'}
                  onPress={() => setCheckIn(habit.id, date, 'full')}
                />
                <Button
                  compact
                  label="Small step"
                  variant={status === 'small' ? 'primary' : 'secondary'}
                  onPress={() => setCheckIn(habit.id, date, 'small')}
                />
                <Button
                  compact
                  label="Rest"
                  variant={status === 'rest' ? 'primary' : 'secondary'}
                  onPress={() => setCheckIn(habit.id, date, 'rest')}
                />
              </View>
              {status ? (
                <Button compact variant="ghost" label="Clear check-in" onPress={() => clearCheckIn(habit.id, date)} />
              ) : null}
            </Card>
          );
        })
      )}
      <Text style={[styles.footer, { color: colors.muted }]}>
        Guest mode · changes are saved on this device
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  habitHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  habitTitle: { flex: 1, gap: 4 },
  habitName: { fontSize: 19, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { fontSize: 13, textAlign: 'center', marginTop: 8 },
});
