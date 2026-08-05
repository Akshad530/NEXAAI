import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function SettingsSidebar() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Settings</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  text: {
    fontSize: 16,
    color: '#333333',
  },
});
