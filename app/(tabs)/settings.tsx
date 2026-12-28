import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, PageHeader, Screen } from '../../src/components/ui';
import type { ThemePreference } from '../../src/domain/types';
import { useApp } from '../../src/state/AppContext';

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { state, colors, storageError, setTheme, resetData } = useApp();
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <Screen>
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="Make Daymark comfortable to use." />
      <Card>
        <Text style={[styles.label, { color: colors.text }]}>Appearance</Text>
        <View style={styles.actions}>
          {themes.map((theme) => (
            <Button
              key={theme.value}
              compact
              label={theme.label}
              variant={state.theme === theme.value ? 'primary' : 'secondary'}
              onPress={() => setTheme(theme.value)}
            />
          ))}
        </View>
      </Card>
      <Card>
        <Text style={[styles.label, { color: colors.text }]}>Your data</Text>
        <Text style={{ color: colors.muted, lineHeight: 22 }}>
          Guest mode is active. Habits, goals and check-ins are stored locally on this device.
        </Text>
        <Button label="Account & cloud sign-in" onPress={() => router.push('/account')} />
        <Text style={{ color: colors.muted, lineHeight: 22 }}>
          Accounts, cloud sync and subscriptions are not enabled in this foundation build.
        </Text>
        {storageError ? <Text style={{ color: colors.danger }}>{storageError}</Text> : null}
      </Card>
      <Card>
        <Text style={[styles.label, { color: colors.text }]}>Local data</Text>
        {!confirmingReset ? (
          <Button label="Reset local data" variant="danger" onPress={() => setConfirmingReset(true)} />
        ) : (
          <View style={styles.confirmation}>
            <Text style={{ color: colors.text, lineHeight: 22 }}>
              This removes the habits, goals and check-ins saved by this app on this device.
            </Text>
            <View style={styles.actions}>
              <Button label="Yes, reset" variant="danger" onPress={() => { resetData(); setConfirmingReset(false); }} />
              <Button label="Cancel" variant="ghost" onPress={() => setConfirmingReset(false)} />
            </View>
          </View>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 17, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  confirmation: { gap: 12 },
});
