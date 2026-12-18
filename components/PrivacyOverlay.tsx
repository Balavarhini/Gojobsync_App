import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export function PrivacyOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View style={styles.container} pointerEvents="auto">
      <Image
        source={require('../assets/logo-mark.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.brand}>GoJobSync</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 99999,
    backgroundColor: '#071F45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 84,
    height: 84,
    marginBottom: 14,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.4,
  },
});

