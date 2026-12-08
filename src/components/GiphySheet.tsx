import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import FastImage from 'react-native-fast-image';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {SlideInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {colors, layout, radii, spacing, type} from '../theme';

const GIPHY_KEY = 'dc6zaTOxFJmzC';
const DEBOUNCE_MS = 300;

type Gif = {
  id: string;
  images: {
    fixed_width: {url: string};
    original: {url: string};
  };
};

type GiphySheetProps = {
  visible: boolean;
  onClose: () => void;
  onPick: (url: string) => void;
};

export function GiphySheet({visible, onClose, onPick}: GiphySheetProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      const term = query.trim();
      const path = term ? 'search' : 'trending';
      const url =
        `https://api.giphy.com/v1/gifs/${path}?api_key=${GIPHY_KEY}` +
        `&limit=24&rating=pg-13${term ? `&q=${encodeURIComponent(term)}` : ''}`;
      try {
        const response = await fetch(url);
        const json = await response.json();
        if (active) {
          setGifs(Array.isArray(json?.data) ? json.data : []);
          setLoading(false);
        }
      } catch {
        if (active) {
          setError('Giphy is taking a break. Try again.');
          setLoading(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, visible]);

  const renderItem = useCallback(
    ({item}: {item: Gif}) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send this GIF"
        onPress={() => onPick(item.images.original.url)}
        style={({pressed}) => [styles.cell, pressed && styles.pressed]}>
        <FastImage
          source={{uri: item.images.fixed_width.url, priority: 'normal'}}
          style={styles.gif}
          resizeMode="cover"
        />
      </Pressable>
    ),
    [onPick],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? (
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close GIF picker"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            entering={SlideInDown.duration(240)}
            style={[styles.sheet, {paddingBottom: insets.bottom + spacing.sm}]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>GIFs</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close GIF picker"
                hitSlop={spacing.sm}
                onPress={onClose}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.search}>
              <Ionicons name="search" size={17} color={colors.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search Giphy"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                style={styles.searchInput}
                accessibilityLabel="Search GIFs"
              />
              {loading ? (
                <ActivityIndicator size="small" color={colors.accentPrimary} />
              ) : null}
            </View>

            {error ? (
              <Text style={styles.error}>{error}</Text>
            ) : (
              <FlashList
                data={gifs}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                numColumns={2}
                estimatedItemSize={120}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.grid}
                ListEmptyComponent={
                  loading ? null : (
                    <Text style={styles.empty}>No GIFs for that one.</Text>
                  )
                }
              />
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...layout.fill,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(42, 33, 29, 0.35)',
  },
  sheet: {
    height: '72%',
    paddingTop: spacing.sm,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: type.sm,
    color: colors.textPrimary,
  },
  grid: {
    paddingHorizontal: spacing.sm,
  },
  cell: {
    flex: 1,
    padding: spacing.xs,
  },
  gif: {
    width: '100%',
    height: 118,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  pressed: {
    opacity: 0.75,
  },
  empty: {
    paddingTop: spacing.xl,
    textAlign: 'center',
    fontSize: type.sm,
    color: colors.textSecondary,
  },
  error: {
    paddingTop: spacing.xl,
    textAlign: 'center',
    fontSize: type.sm,
    color: colors.danger,
  },
});
