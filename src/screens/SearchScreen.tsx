import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RootStackParamList} from '../navigation/types';
import {useSocialStore} from '../store/useSocialStore';
import {toast} from '../store/useToastStore';
import {colors, layout, radii, spacing, type as fontSizes} from '../theme';
import type {SocialUser} from '../types';

const DEBOUNCE_MS = 300;

type SearchRowProps = {
  user: SocialUser;
  busy: boolean;
  onOpen: (userId: string) => void;
  onAdd: (userId: string) => void;
  onAccept: (requestId: string) => void;
  onMessage: (userId: string) => void;
};

function SearchRow({
  user,
  busy,
  onOpen,
  onAdd,
  onAccept,
  onMessage,
}: SearchRowProps) {
  const status = user.friendshipStatus;
  const name = user.name?.trim() || 'Projectile member';

  const action =
    status === 'friends'
      ? {
          label: 'Message',
          style: styles.messageButton,
          run: () => onMessage(user.id),
        }
      : status === 'pending'
      ? {label: 'Request Sent', style: styles.pendingButton, run: undefined}
      : status === 'incoming'
      ? {
          label: 'Accept',
          style: styles.addButton,
          run: user.requestId
            ? () => onAccept(user.requestId as string)
            : undefined,
        }
      : {
          label: 'Add Friend',
          style: styles.addButton,
          run: () => onAdd(user.id),
        };

  return (
    <Animated.View entering={FadeInDown.duration(220)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}'s profile`}
        onPress={() => onOpen(user.id)}
        style={({pressed}) => [styles.row, pressed && styles.rowPressed]}>
        <Avatar name={name} url={user.avatarUrl} size={46} />
        <View style={styles.rowBody}>
          <Text numberOfLines={1} style={styles.name}>
            {name}
          </Text>
          {user.username ? (
            <Text numberOfLines={1} style={styles.username}>
              @{user.username}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action.label} ${name}`}
          disabled={!action.run || busy}
          onPress={action.run}
          style={({pressed}) => [
            styles.actionButton,
            action.style,
            (pressed || busy) && styles.actionPressed,
          ]}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Text
              style={[
                styles.actionText,
                status === 'pending' && styles.pendingText,
              ]}>
              {action.label}
            </Text>
          )}
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const searchResults = useSocialStore(state => state.searchResults);
  const loadingSearch = useSocialStore(state => state.loadingSearch);
  const error = useSocialStore(state => state.error);
  const searchUsers = useSocialStore(state => state.searchUsers);
  const sendRequest = useSocialStore(state => state.sendRequest);
  const acceptRequest = useSocialStore(state => state.acceptRequest);
  const startDM = useSocialStore(state => state.startDM);

  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(query);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, searchUsers]);

  const openProfile = useCallback(
    (userId: string) => navigation.navigate('UserProfile', {userId}),
    [navigation],
  );

  const handleAdd = useCallback(
    async (userId: string) => {
      // The store flips the row to "Request Sent" before the request lands.
      const ok = await sendRequest(userId);
      if (!ok) {
        toast(useSocialStore.getState().error ?? 'Could not send request.');
      }
    },
    [sendRequest],
  );

  const handleAccept = useCallback(
    async (requestId: string) => {
      setBusyId(requestId);
      await acceptRequest(requestId);
      setBusyId(null);
    },
    [acceptRequest],
  );

  const handleMessage = useCallback(
    async (userId: string) => {
      setBusyId(userId);
      const threadId = await startDM(userId);
      setBusyId(null);
      if (threadId) {
        navigation.navigate('Tabs', {
          screen: 'Chats',
          params: {screen: 'ChatDetail', params: {threadId}},
        });
      }
    },
    [navigation, startDM],
  );

  const renderItem = useCallback(
    ({item}: {item: SocialUser}) => (
      <SearchRow
        user={item}
        busy={busyId === item.id || busyId === (item.requestId ?? undefined)}
        onOpen={openProfile}
        onAdd={handleAdd}
        onAccept={handleAccept}
        onMessage={handleMessage}
      />
    ),
    [busyId, handleAccept, handleAdd, handleMessage, openProfile],
  );

  const showPrompt = query.trim().length === 0;

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <Text style={styles.kicker}>FIND YOUR CIRCLE</Text>
        <Text style={styles.title}>Discover</Text>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name or @username"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={spacing.sm}
              onPress={() => setQuery('')}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {error ? (
        <View style={styles.errorBar}>
          <Text numberOfLines={2} style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={searchResults}
        renderItem={renderItem}
        keyExtractor={user => user.id}
        estimatedItemSize={70}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + layout.dockHeight + spacing.xxl,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loadingSearch ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : (
              <>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name={showPrompt ? 'compass-outline' : 'search-outline'}
                    size={26}
                    color={colors.accentPrimary}
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  {showPrompt ? 'Find your people' : 'No one by that name'}
                </Text>
                <Text style={styles.emptyText}>
                  {showPrompt
                    ? 'Search by name or @username to add friends and start a chat.'
                    : 'Try a different spelling, or search their @username.'}
                </Text>
              </>
            )}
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
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: 2,
    fontSize: fontSizes.xxl,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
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
  rowBody: {
    flex: 1,
  },
  name: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  username: {
    marginTop: 1,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  actionButton: {
    minWidth: 96,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    backgroundColor: colors.accentPrimary,
  },
  messageButton: {
    backgroundColor: colors.bubbleSender,
  },
  pendingButton: {
    backgroundColor: colors.surfaceHighlight,
  },
  actionPressed: {
    opacity: 0.7,
  },
  actionText: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  pendingText: {
    color: colors.textSecondary,
  },
  errorBar: {
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  errorText: {
    fontSize: fontSizes.xs,
    color: colors.danger,
  },
  empty: {
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    marginBottom: spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  emptyTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSizes.sm,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
