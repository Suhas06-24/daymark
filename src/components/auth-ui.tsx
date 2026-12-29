import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ThemePreference } from '../domain/types';
import { useApp } from '../state/AppContext';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduced(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      if (mounted) setReduced(value);
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function BrandMark({ large = false }: { large?: boolean }) {
  const { colors } = useApp();
  return (
    <View style={styles.brand} accessibilityLabel="Daymark">
      <View style={[styles.mark, large && styles.markLarge, { backgroundColor: colors.surfaceMuted }]}>
        <View style={[styles.sun, large && styles.sunLarge, { backgroundColor: colors.accent }]} />
        <View style={[styles.horizon, large && styles.horizonLarge, { backgroundColor: colors.accent }]} />
      </View>
      <Text style={[styles.brandName, large && styles.brandNameLarge, { color: colors.text }]}>daymark</Text>
    </View>
  );
}

export function LoadingScreen({ message = 'Restoring your Daymark session…' }: { message?: string }) {
  const { colors } = useApp();
  return (
    <SafeAreaView style={[styles.loadingSafe, { backgroundColor: colors.background }]}>
      <View style={styles.loadingContent}>
        <BrandMark large />
        <ActivityIndicator color={colors.accent} size="small" />
        <Text style={[styles.loadingText, { color: colors.muted }]}>{message}</Text>
      </View>
    </SafeAreaView>
  );
}

interface AuthLayoutProps {
  children: ReactNode;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  brand?: boolean;
  footer?: ReactNode;
}

export function AuthLayout({
  children,
  title,
  eyebrow,
  subtitle,
  back = false,
  onBack,
  brand = true,
  footer,
}: AuthLayoutProps) {
  const { colors } = useApp();
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: reducedMotion ? 0 : 220,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [opacity, reducedMotion]);

  const translateY = reducedMotion ? 0 : opacity.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={24}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.authContent,
              { opacity, transform: reducedMotion ? undefined : [{ translateY }] },
            ]}
          >
            {back ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={({ pressed }) => [styles.backButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Text style={[styles.backText, { color: colors.accent }]}>← Back</Text>
              </Pressable>
            ) : null}
            {brand ? <BrandMark /> : null}
            <View style={styles.heading}>
              {eyebrow ? <Text style={[styles.eyebrow, { color: colors.accent }]}>{eyebrow}</Text> : null}
              {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
              {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
            </View>
            {children}
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface DaymarkButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}

export function DaymarkButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  compact = false,
}: DaymarkButtonProps) {
  const { colors } = useApp();
  const background = variant === 'primary'
    ? colors.accent
    : variant === 'danger'
      ? colors.danger
      : variant === 'secondary'
        ? colors.surfaceMuted
        : 'transparent';
  const foreground = variant === 'primary' || variant === 'danger'
    ? variant === 'danger' ? colors.surface : colors.accentText
    : variant === 'ghost' ? colors.accent : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compactButton,
        {
          backgroundColor: background,
          borderColor: variant === 'ghost' ? colors.border : background,
          opacity: disabled || loading ? 0.55 : pressed ? 0.78 : 1,
        },
      ]}
    >
      <View style={styles.buttonContent}>
        {loading ? <ActivityIndicator size="small" color={foreground} /> : null}
        <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

interface DaymarkFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  keyboardType?: TextInputProps['keyboardType'];
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  editable?: boolean;
  error?: string | null;
  hint?: string;
  endAccessory?: ReactNode;
}

export function DaymarkField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  autoCapitalize = 'none',
  autoComplete,
  textContentType,
  keyboardType,
  returnKeyType,
  onSubmitEditing,
  editable = true,
  error,
  hint,
  endAccessory,
}: DaymarkFieldProps) {
  const { colors } = useApp();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          textContentType={textContentType}
          keyboardType={keyboardType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          style={[
            styles.input,
            endAccessory ? styles.inputWithAccessory : null,
            {
              backgroundColor: colors.surface,
              borderColor: error ? colors.danger : colors.border,
              color: colors.text,
            },
          ]}
        />
        {endAccessory}
      </View>
      {error ? (
        <Text style={[styles.fieldMessage, { color: colors.danger }]} accessibilityLiveRegion="polite">{error}</Text>
      ) : hint ? (
        <Text style={[styles.fieldMessage, { color: colors.muted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

interface PasswordFieldProps extends Omit<DaymarkFieldProps, 'secureTextEntry' | 'endAccessory'> {}

export function PasswordField(props: PasswordFieldProps) {
  const { colors } = useApp();
  const [visible, setVisible] = useState(false);
  return (
    <DaymarkField
      {...props}
      secureTextEntry={!visible}
      endAccessory={(
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={() => setVisible((current) => !current)}
          style={({ pressed }) => [styles.visibilityButton, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text style={[styles.visibilityText, { color: colors.accent }]}>{visible ? 'Hide' : 'Show'}</Text>
        </Pressable>
      )}
    />
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  error,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
}) {
  const { colors } = useApp();
  return (
    <View style={styles.field}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={styles.checkboxRow}
      >
        <View style={[styles.checkbox, { borderColor: error ? colors.danger : colors.border, backgroundColor: colors.surface }]}>
          {checked ? <Text style={[styles.checkboxMark, { color: colors.accentText }]}>✓</Text> : null}
        </View>
        <Text style={[styles.checkboxLabel, { color: colors.muted }]}>{label}</Text>
      </Pressable>
      {error ? <Text style={[styles.fieldMessage, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

export function AppearancePicker({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (value: ThemePreference) => void;
}) {
  const { colors } = useApp();
  const options: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  return (
    <View style={styles.appearanceRow} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.appearanceOption,
              {
                backgroundColor: selected ? colors.accent : colors.surfaceMuted,
                borderColor: selected ? colors.accent : colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.appearanceText, { color: selected ? colors.accentText : colors.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  const { colors } = useApp();
  return <Text style={[styles.fieldLabel, { color: colors.text }]}>{children}</Text>;
}

export function StatusMessage({
  message,
  tone = 'info',
}: {
  message: string;
  tone?: 'info' | 'success' | 'error';
}) {
  const { colors } = useApp();
  const color = tone === 'error' ? colors.danger : tone === 'success' ? colors.accent : colors.muted;
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.statusMessage, { color }]}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  authContent: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 20 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 42, height: 42, borderRadius: 21, overflow: 'hidden' },
  markLarge: { width: 64, height: 64, borderRadius: 32 },
  sun: { position: 'absolute', width: 14, height: 14, borderRadius: 7, top: 8, left: 14 },
  sunLarge: { width: 22, height: 22, borderRadius: 11, top: 12, left: 21 },
  horizon: { position: 'absolute', width: 24, height: 2, bottom: 10, left: 9 },
  horizonLarge: { width: 36, height: 3, bottom: 15, left: 14 },
  brandName: { fontSize: 23, fontWeight: '700', letterSpacing: -0.6 },
  brandNameLarge: { fontSize: 34, letterSpacing: -1 },
  heading: { gap: 7 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.7, textTransform: 'uppercase' },
  title: { fontSize: 32, lineHeight: 39, fontWeight: '700', letterSpacing: -0.8 },
  subtitle: { fontSize: 16, lineHeight: 24 },
  backButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  backText: { fontSize: 15, fontWeight: '600' },
  footer: { gap: 12, paddingTop: 4 },
  button: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 18, justifyContent: 'center' },
  compactButton: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  buttonText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  field: { gap: 7 },
  fieldLabel: { fontSize: 14, fontWeight: '600' },
  inputRow: { position: 'relative', justifyContent: 'center' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, fontSize: 16 },
  inputWithAccessory: { paddingRight: 70 },
  fieldMessage: { fontSize: 13, lineHeight: 19 },
  visibilityButton: { position: 'absolute', right: 5, minWidth: 58, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  visibilityText: { fontSize: 13, fontWeight: '700' },
  checkboxRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 11 },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkboxMark: { fontSize: 16, fontWeight: '800' },
  checkboxLabel: { flex: 1, fontSize: 14, lineHeight: 21 },
  appearanceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  appearanceOption: { flex: 1, minWidth: 90, minHeight: 46, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  appearanceText: { fontSize: 14, fontWeight: '700' },
  statusMessage: { fontSize: 14, lineHeight: 21 },
  loadingSafe: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingContent: { alignItems: 'center', gap: 22 },
  loadingText: { fontSize: 15, textAlign: 'center' },
});
