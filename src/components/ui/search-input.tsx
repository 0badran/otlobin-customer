import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  onClear?: () => void;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder,
  onClear,
}: SearchInputProps) {
  const { colors, fontFamily, radius, spacing } = useTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface.raised,
          borderColor: colors.border.default,
          borderRadius: radius.full,
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
        },
      ]}>
      <Ionicons name="search-outline" size={19} color={colors.text.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.muted}
        returnKeyType="search"
        style={[
          styles.input,
          {
            fontFamily: fontFamily.regular,
            color: colors.text.primary,
          },
        ]}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={onClear ?? (() => onChangeText(''))}
          hitSlop={6}
          accessibilityRole="button">
          <Ionicons name="close-circle" size={18} color={colors.text.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
