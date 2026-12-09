import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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

const EMOJIS = [
  '😀',
  '😂',
  '🥹',
  '😍',
  '😎',
  '🤔',
  '🫡',
  '🙌',
  '👏',
  '🔥',
  '💯',
  '✨',
  '🚀',
  '🌱',
  '☕',
  '🍕',
  '❤️',
  '🧡',
  '💛',
  '💚',
  '💙',
  '💜',
  '🖤',
  '🤍',
  '😭',
  '😤',
  '😴',
  '🤯',
  '🥳',
  '😇',
  '🤝',
  '👀',
  '🎉',
  '🎧',
  '📚',
  '💻',
  '🏆',
  '⚡',
  '🌈',
  '🌻',
];

type Tab = 'emoji' | 'gif' | 'sticker';

const TABS: {key: Tab; label: string}[] = [
  {key: 'emoji', label: 'Emojis'},
  {key: 'gif', label: 'GIFs'},
  {key: 'sticker', label: 'Stickers'},
];

type GiphyItem = {
  id: string;
  images: {
    fixed_width: {url: string};
    original: {url: string};
  };
};

type MediaSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPickEmoji: (emoji: string) => void;
  onPickMedia: (url: string) => void;
};

export function MediaSheet({
  visible,
  onClose,
  onPickEmoji,
  onPickMedia,
}: MediaSheetProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('emoji');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<GiphyItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showsSearch = tab !== 'emoji';

  useEffect(() => {
    if (!visible || tab === 'emoji') {
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      const term = query.trim();
      const path = tab === 'sticker' ? 'stickers' : 'gifs';
      const mode = term ? 'search' : 'trending';
      const url =
        `https://api.giphy.com/v1/${path}/${mode}?api_key=${GIPHY_KEY}` +
        `&limit=24&rating=pg-13${term ? `&q=${encodeURIComponent(term)}` : ''}`;
      try {
        const response = await fetch(url);
        const json = await response.json();
        if (active) {
          setItems(Array.isArray(json?.data) ? json.data : []);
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
  }, [query, tab, visible]);

  const renderItem = useCallback(
    ({item}: {item: GiphyItem}) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Send this ${tab}`}
        onPress={() => onPickMedia(item.images.original.url)}
        style={({pressed}) => [styles.cell, pressed && styles.pressed]}>
        <FastImage
          source={{uri: item.images.fixed_width.url, priority: 'normal'}}
          style={styles.media}
          resizeMode="contain"
        />
      </Pressable>
    ),
    [onPickMedia, tab],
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
            accessibilityLabel="Close media picker"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            entering={SlideInDown.duration(240)}
            style={[styles.sheet, {paddingBottom: insets.bottom + spacing.sm}]}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title}>Stickers & media</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close media picker"
                hitSlop={spacing.sm}
                onPress={onClose}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.tabs}>
              {TABS.map(item => {
                const selected = tab === item.key;
                return (
                  <Pressable
                    key={item.key}
                    accessibilityRole="tab"
                    accessibilityState={{selected}}
                    onPress={() => {
                      setTab(item.key);
                      setError(null);
                    }}
                    style={[styles.tab, selected && styles.tabSelected]}>
                    <Text
                      style={[
                        styles.tabText,
                        selected && styles.tabTextSelected,
                      ]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {showsSearch ? (
              <View style={styles.search}>
                <Ionicons
                  name="search"
                  size={17}
                  color={colors.textSecondary}
                />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={
                    tab === 'sticker' ? 'Search stickers' : 'Search Giphy'
                  }
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  style={styles.searchInput}
                  accessibilityLabel={
                    tab === 'sticker' ? 'Search stickers' : 'Search GIFs'
                  }
                />
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.accentPrimary}
                  />
                ) : null}
              </View>
            ) : null}

            {tab === 'emoji' ? (
              <ScrollView
                contentContainerStyle={styles.emojiGrid}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                {EMOJIS.map(emoji => (
                  <Pressable
                    key={emoji}
                    accessibilityRole="button"
                    accessibilityLabel={`Insert ${emoji}`}
                    onPress={() => onPickEmoji(emoji)}
                    style={({pressed}) => [
                      styles.emojiCell,
                      pressed && styles.emojiPressed,
                    ]}>
                    <Text style={styles.emoji}>{emoji}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : error ? (
              <Text style={styles.error}>{error}</Text>
            ) : (
              <FlashList
                key={tab}
                data={items}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                numColumns={3}
                estimatedItemSize={110}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.grid}
                ListEmptyComponent={
                  loading ? null : (
                    <Text style={styles.empty}>Nothing here for that one.</Text>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
  },
  tab: {
    height: 32,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.textPrimary,
  },
  tabText: {
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextSelected: {
    color: colors.onAccent,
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
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
  },
  emojiCell: {
    width: '16.66%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  emojiPressed: {
    backgroundColor: colors.surfaceHighlight,
  },
  emoji: {
    fontSize: 30,
  },
  grid: {
    paddingHorizontal: spacing.sm,
  },
  cell: {
    flex: 1,
    padding: spacing.xs,
  },
  media: {
    width: '100%',
    height: 104,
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
