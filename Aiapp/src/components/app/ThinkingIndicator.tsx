import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

export default function ThinkingIndicator() {
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: -5,
          duration: 320,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bounce, {
          toValue: 0,
          duration: 320,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(180),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [bounce]);

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel="NEXA AI is thinking">
      <Animated.View style={[styles.dot, { transform: [{ translateY: bounce }] }]} />
      <Text style={styles.label}>Thinking</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#171717',
  },
  label: {
    color: '#555555',
    fontSize: 14,
    fontWeight: '500',
  },
});
