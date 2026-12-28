import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, EmptyState, Field, PageHeader, Screen } from '../../src/components/ui';
import { useApp } from '../../src/state/AppContext';

export default function GoalsScreen() {
  const { state, colors, addGoal, changeGoal } = useApp();
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('12');
  const [current, setCurrent] = useState('0');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const targetNumber = Number(target);
    const currentNumber = Number(current);
    if (!title.trim()) {
      setError('Give your goal a name.');
      return;
    }
    if (!Number.isFinite(targetNumber) || targetNumber <= 0 || !Number.isFinite(currentNumber) || currentNumber < 0) {
      setError('Use a positive target and a progress value of zero or more.');
      return;
    }
    addGoal(title, targetNumber, currentNumber);
    setTitle('');
    setTarget('12');
    setCurrent('0');
    setError(null);
  }

  return (
    <Screen>
      <PageHeader eyebrow="Direction" title="Goals" subtitle="Keep the bigger picture visible without making it heavy." />
      <Card>
        <Field label="Goal" value={title} onChangeText={setTitle} placeholder="e.g. Read 12 books" />
        <View style={styles.numberRow}>
          <View style={styles.numberField}>
            <Field label="Target" value={target} onChangeText={setTarget} keyboardType="numeric" />
          </View>
          <View style={styles.numberField}>
            <Field label="So far" value={current} onChangeText={setCurrent} keyboardType="numeric" />
          </View>
        </View>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <Button label="Add goal" variant="primary" onPress={submit} />
      </Card>

      {state.goals.length === 0 ? (
        <EmptyState title="No goals yet" body="Add a simple target and update your progress as you go." />
      ) : (
        state.goals.map((goal) => (
          <Card key={goal.id}>
            <View style={styles.goalHeading}>
              <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{goal.current} / {goal.target}</Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: colors.accent, width: `${Math.min(100, (goal.current / goal.target) * 100)}%` },
                ]}
              />
            </View>
            <View style={styles.actions}>
              <Button compact label="Decrease progress" onPress={() => changeGoal(goal.id, -1)} />
              <Button compact label="Increase progress" variant="primary" onPress={() => changeGoal(goal.id, 1)} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  numberRow: { flexDirection: 'row', gap: 12 },
  numberField: { flex: 1 },
  goalHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  goalTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 999 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
