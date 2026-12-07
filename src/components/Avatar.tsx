import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';

import {colors} from '../theme';

const initialsOf = (name: string): string => {
  const words = name
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  return words
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('');
};

const tintOf = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 1_000_003;
  }
  return colors.avatarPalette[hash % colors.avatarPalette.length];
};

type AvatarProps = {
  name: string;
  size?: number;
  url?: string | null;
};

export function Avatar({name, size = 48, url}: AvatarProps) {
  const box = {width: size, height: size, borderRadius: size / 2};

  if (url) {
    return <Image source={{uri: url}} style={[styles.base, box]} />;
  }

  return (
    <View style={[styles.base, box, {backgroundColor: tintOf(name)}]}>
      <Text
        style={[styles.initials, {fontSize: Math.round(size * 0.34)}]}
        numberOfLines={1}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

type AvatarStackProps = {
  names: string[];
  size?: number;
};

/** Overlapping avatars for group chats and rooms. */
export function AvatarStack({names, size = 40}: AvatarStackProps) {
  const shown = names.slice(0, 2);

  return (
    <View style={styles.stack}>
      {shown.map((name, index) => (
        <View
          key={name}
          style={[
            styles.stackItem,
            {
              marginLeft: index === 0 ? 0 : -size * 0.3,
              zIndex: shown.length - index,
              borderRadius: size / 2,
            },
          ]}>
          <Avatar name={name} size={size} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    color: colors.textPrimary,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  stack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackItem: {
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.background,
  },
});
