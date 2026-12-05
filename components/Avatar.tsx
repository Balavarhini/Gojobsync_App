import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../lib/theme';

function getInitials(name?: string | null): string {
  const clean = (name || '').trim();
  if (!clean) return 'JS';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  size = 44,
  tone = 'navy',
  imageUri,
}: {
  name?: string | null;
  size?: number;
  tone?: 'navy' | 'lightBlue';
  imageUri?: string | null;
}) {
  const { brand, fontFamily } = useTheme();
  const isLightBlue = tone === 'lightBlue';
  const bg = isLightBlue ? brand.lightBlue300 : brand.navy700;
  const fg = isLightBlue ? brand.navy900 : '#FFFFFF';

  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        }}
      />
    );
  }

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        },
      ]}
    >
      <Text
        style={{
          color: fg,
          fontFamily: fontFamily.bold,
          fontSize: Math.round(size * 0.36),
          letterSpacing: 0.4,
        }}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
