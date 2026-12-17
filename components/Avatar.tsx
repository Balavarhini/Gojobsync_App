import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { resolveMediaUrl } from '../lib/api';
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
  const resolvedUri = resolveMediaUrl(imageUri);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUri]);

  const isLightBlue = tone === 'lightBlue';
  const bg = isLightBlue ? brand.lightBlue300 : brand.navy700;
  const fg = isLightBlue ? brand.navy900 : '#FFFFFF';

  if (resolvedUri && !imgFailed) {
    return (
      <Image
        source={{ uri: resolvedUri }}
        cachePolicy="memory-disk"
        contentFit="cover"
        transition={150}
        onError={() => setImgFailed(true)}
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
