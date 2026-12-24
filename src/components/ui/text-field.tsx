import React, { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  required?: boolean;
  surface?: 'raised' | 'sunken';
  error?: string | null;
  hint?: string;
  rightSlot?: React.ReactNode;
  leftSlot?: React.ReactNode;
}

export function TextField({
  label,
  required = false,
  surface = 'raised',
  error,
  hint,
  rightSlot,
  leftSlot,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);

  const defaultBorderColor =
    surface === 'sunken' ? colors.border.subtle : colors.border.default;
  const borderColor = error
    ? colors.status.danger
    : focused
      ? colors.border.focus
      : defaultBorderColor;
  const backgroundColor =
    surface === 'sunken' ? colors.surface.sunken : colors.surface.raised;

  return (
    <View style={[styles.wrapper, { gap: spacing.xs }]}>
      {label ? (
        <ThemedText variant="label" color="primary">
          {label}
          {required ? (
            <ThemedText variant="label" color="danger">
              {' *'}
            </ThemedText>
          ) : null}
        </ThemedText>
      ) : null}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor,
            borderColor,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
        ]}>
        {leftSlot}
        <TextInput
          placeholderTextColor={colors.text.muted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            typography.body,
            { color: colors.text.primary, paddingVertical: spacing.md },
            style,
          ]}
          {...rest}
        />
        {rightSlot}
      </View>
      {error ? (
        <ThemedText variant="small" color="danger">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText variant="small" color="muted">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
    minHeight: 48,
  },
  input: {
    flex: 1,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
