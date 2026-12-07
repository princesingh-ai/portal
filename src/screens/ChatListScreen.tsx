import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar, AvatarStack} from '../components/Avatar';
import type {ChatStackParamList} from '../navigation/types';
import {useAuthStore} from '../store/useAuthStore';
import {useChatStore} from '../store/useChatStore';
import {colors, layout, radii, spacing, type as fontSizes} from '../theme';
import type {ChatFilter, ChatThread} from '../types';
import {threadPreview, threadTimestamp} from '../utils/chat';
import {formatChatTime} from '../utils/time';

const FILTERS: {key: ChatFilter; label: string}[] = [
  {key: 'all', label: 'All'},
  {key: 'unread', label: 'Unread'},
  {key: 'team', label: 'Teams'},
  {key: 'college', label: 'College'},
];

const keyExtractor = (thread: ChatThread) => thread.id;

type ChatRowProps = {
  thread: ChatThread;
  onPress: (threadId: string) => void;
};

const ChatRow = memo(function ChatRow({thread, onPress}: ChatRowProps) {
  const unread = thread.unreadCount > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${thread.name}${
        unread ? `, ${thread.unreadCount} unread` : ''
      }`}
      onPress={() => onPress(thread.id)}
      style={({pressed}) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.avatarSlot}>
        {thread.isGroup ? (
          <AvatarStack names={Object.values(thread.members)} size={34} />
        ) : (
          <Avatar name={thread.name} url={thread.avatarUrl} size={48} />
        )}
      </View>

      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text numberOfLines={1} style={styles.name}>
            {thread.name}
          </Text>
          <Text style={[styles.time, unread && styles.timeUnread]}>
            {formatChatTime(threadTimestamp(thread))}
          </Text>
        </View>

        <View style={styles.rowBottom}>
          <Text numberOfLines={1} style={styles.preview}>
            {threadPreview(thread)}
          </Text>
          {unread ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{thread.unreadCount}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});

export function ChatListScreen({
  navigation,
}: NativeStackScreenProps<ChatStackParamList, 'ChatList'>) {
  const insets = useSafeAreaInsets();
  const userId = useAuthStore(state => state.user?.id ?? null);
  const threads = useChatStore(state => state.threads);
  const setActiveThread = useChatStore(state => state.setActiveThread);
  const fetchThreads = useChatStore(state => state.fetchThreads);
  const loadingThreads = useChatStore(state => state.loadingThreads);
  const connectionStatus = useChatStore(state => state.connectionStatus);
  const error = useChatStore(state => state.error);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');

  useEffect(() => {
    if (userId) {
      fetchThreads(userId);
    }
  }, [fetchThreads, userId]);

  const openThread = useCallback(
    (threadId: string) => {
      setActiveThread(threadId);
      navigation.navigate('ChatDetail', {threadId});
    },
    [navigation, setActiveThread],
  );

  const visibleThreads = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return threads.filter(thread => {
      if (filter === 'unread' && thread.unreadCount === 0) {
        return false;
      }
      if (filter === 'team' && thread.category !== 'team') {
        return false;
      }
      if (filter === 'college' && thread.category !== 'college') {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        thread.name.toLowerCase().includes(needle) ||
        threadPreview(thread).toLowerCase().includes(needle)
      );
    });
  }, [threads, filter, query]);

  const renderItem = useCallback(
    ({item}: {item: ChatThread}) => (
      <ChatRow thread={item} onPress={openThread} />
    ),
    [openThread],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Chats</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open camera"
            style={({pressed}) => [
              styles.iconButton,
              pressed && styles.pressed,
            ]}
            hitSlop={spacing.sm}>
            <Ionicons
              name="camera-outline"
              size={22}
              color={colors.textPrimary}
            />
          </Pressable>
        </View>

        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search or start a new chat"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}>
          {FILTERS.map(item => {
            const selected = filter === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => setFilter(item.key)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.chipTextSelected,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {connectionStatus !== 'connected' ? (
        <View style={styles.offlineBar}>
          <View
            style={[
              styles.offlineDot,
              connectionStatus === 'connecting' && styles.offlineDotWaiting,
            ]}
          />
          <Text style={styles.offlineText}>
            {connectionStatus === 'connecting'
              ? 'Connecting to chat…'
              : 'Offline — reconnecting…'}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={visibleThreads}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        estimatedItemSize={72}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + layout.dockHeight + spacing.xxl,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loadingThreads ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : null}
            <Text style={styles.emptyText}>
              {loadingThreads
                ? 'Loading chats…'
                : error ?? 'No chats match that filter.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.textPrimary,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.6,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSizes.sm,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  filters: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  chip: {
    height: 32,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.onAccent,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.surfaceHighlight,
  },
  avatarSlot: {
    width: 64,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    flex: 1,
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  time: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  timeUnread: {
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  preview: {
    flex: 1,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  badgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.onAccent,
  },
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  offlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  offlineDotWaiting: {
    backgroundColor: colors.accentLight,
  },
  offlineText: {
    flex: 1,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  empty: {
    paddingTop: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
});
