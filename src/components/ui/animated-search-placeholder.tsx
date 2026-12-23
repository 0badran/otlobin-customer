import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import { ThemedText } from '@/components/ui/themed-text';

interface AnimatedSearchPlaceholderProps {
  items: readonly string[];
  intervalMs?: number;
}

export function AnimatedSearchPlaceholder({
  items,
  intervalMs = 5000,
}: AnimatedSearchPlaceholderProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [items.length, intervalMs]);

  const currentText = items[index] ?? '';

  return (
    <View style={styles.container}>
      <Animated.View
        key={index}
        entering={FadeInDown.duration(260)}
        exiting={FadeOutUp.duration(180)}>
        <ThemedText variant="caption" color="muted" numberOfLines={1}>
          {currentText}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
});
