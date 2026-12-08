import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {FlashList} from '@shopify/flash-list';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RoomsStackParamList} from '../navigation/types';
import {useRoomStore} from '../store/useRoomStore';
import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {Room, RoomCategory} from '../types';

type RoomFilter = 'all' | RoomCategory;
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const FILTERS: {key: RoomFilter; label: string}[] = [
  {key: 'all', label: 'For You'},
  {key: 'campus', label: 'Campus'},
  {key: 'startups', label: 'Startups'},
  {key: 'tech', label: 'Tech'},
];

const CATEGORY_META: Record<RoomCategory, {label: string; icon: IconName}> = {
  campus: {label: 'Campus Hub', icon: 'school-outline'},
  startups: {label: 'Entrepreneur Hub', icon: 'rocket-outline'},
  tech: {label: 'Tech Circle', icon: 'hardware-chip-outline'},
};

const keyExtractor = (room: Room) => room.id;

function PulsingLiveDot() {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, {duration: 900}), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.4 * (1 - pulse.value),
    transform: [{scale: 1 + pulse.value * 1.2}],
  }));

  return (
    <View style={styles.liveDotWrap}>
      <Animated.View style={[styles.liveHalo, haloStyle]} />
      <View style={styles.liveDot} />
    </View>
  );
}

type RoomCardProps = {
  room: Room;
  joining: boolean;
  onJoin: (room: Room) => void;
};

const RoomCard = memo(function RoomCard({
  room,
  joining,
  onJoin,
}: RoomCardProps) {
  const category = CATEGORY_META[room.category];

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          room.title + ', hosted by ' + room.host.name + ', live'
        }
        onPress={() => onJoin(room)}
        style={({pressed}) => [styles.cardBody, pressed && styles.cardPressed]}>
        <View style={styles.categoryRow}>
          <Ionicons
            name={category.icon}
            size={12}
            color={colors.accentPrimary}
          />
          <Text style={styles.categoryText}>{category.label}</Text>
        </View>

        <Text numberOfLines={2} style={styles.roomTitle}>
          {room.title}
        </Text>
        <Text numberOfLines={2} style={styles.topic}>
          {room.topic}
        </Text>

        <View style={styles.liveRow}>
          <PulsingLiveDot />
          <Text style={styles.liveLabel}>LIVE</Text>
          <Text style={styles.liveMeta}>· {room.listenersCount} listening</Text>
        </View>
      </Pressable>

      <View style={styles.cardAside}>
        <Avatar name={room.host.name} url={room.host.avatarUrl} size={52} />
        <Text numberOfLines={1} style={styles.hostName}>
          {room.host.name}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Join ' + room.title}
          accessibilityState={{disabled: joining}}
          disabled={joining}
          onPress={() => onJoin(room)}
          style={({pressed}) => [
            styles.joinButton,
            pressed && !joining && styles.joinButtonPressed,
          ]}>
          {joining ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Text style={styles.joinText}>Join</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
});

export function RoomsLobbyScreen({
  navigation,
}: NativeStackScreenProps<RoomsStackParamList, 'RoomsLobby'>) {
  const insets = useSafeAreaInsets();
  const rooms = useRoomStore(state => state.rooms);
  const loading = useRoomStore(state => state.loading);
  const error = useRoomStore(state => state.error);
  const joiningRoomId = useRoomStore(state => state.joiningRoomId);
  const fetchRooms = useRoomStore(state => state.fetchRooms);
  const joinRoom = useRoomStore(state => state.joinRoom);

  const [filter, setFilter] = useState<RoomFilter>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const filteredRooms = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return rooms.filter(room => {
      if (filter !== 'all' && room.category !== filter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        room.title.toLowerCase().includes(needle) ||
        room.topic.toLowerCase().includes(needle) ||
        room.host.name.toLowerCase().includes(needle)
      );
    });
  }, [filter, query, rooms]);

  const openRoom = useCallback(
    async (room: Room) => {
      if (await joinRoom(room.id)) {
        navigation.navigate('LiveRoom', {roomId: room.id});
      }
    },
    [joinRoom, navigation],
  );

  const renderItem = useCallback(
    ({item}: {item: Room}) => (
      <RoomCard
        room={item}
        joining={joiningRoomId === item.id}
        onJoin={openRoom}
      />
    ),
    [joiningRoomId, openRoom],
  );

  const toggleSearch = () => {
    setSearchOpen(open => {
      if (open) {
        setQuery('');
      }
      return !open;
    });
  };

  const handleHostRoom = () => {
    Alert.alert('Host a room', 'Scheduling a room is coming soon.');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.md}]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.kicker}>LIVE AUDIO</Text>
            <Text style={styles.title}>Rooms</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchOpen ? 'Close search' : 'Search rooms'}
            onPress={toggleSearch}
            style={({pressed}) => [
              styles.searchButton,
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name={searchOpen ? 'close' : 'search'}
              size={22}
              color={colors.textPrimary}
            />
          </Pressable>
        </View>

        <Text style={styles.subtitle}>
          Pull up a chair. Listen in or raise your hand.
        </Text>

        {searchOpen ? (
          <View style={styles.searchField}>
            <Ionicons name="search" size={17} color={colors.textSecondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder="Search rooms, hosts or topics"
              placeholderTextColor={colors.textSecondary}
              style={styles.searchInput}
              returnKeyType="search"
            />
          </View>
        ) : null}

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

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Live now</Text>
          <Text style={styles.sectionCount}>
            {filteredRooms.length}{' '}
            {filteredRooms.length === 1 ? 'room' : 'rooms'}
          </Text>
        </View>

        {error ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading rooms"
            onPress={fetchRooms}
            style={styles.errorBar}>
            <Text numberOfLines={2} style={styles.errorText}>
              {error}
            </Text>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        ) : null}
      </View>

      <FlashList
        data={filteredRooms}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        extraData={joiningRoomId}
        estimatedItemSize={196}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + layout.dockHeight + spacing.xxl * 3,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : (
              <>
                <Ionicons
                  name="mic-off-outline"
                  size={24}
                  color={colors.textSecondary}
                />
                <Text style={styles.emptyText}>
                  {error
                    ? 'Could not load rooms.'
                    : 'No live rooms match that search.'}
                </Text>
              </>
            )}
          </View>
        }
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.fabWrap,
          {bottom: insets.bottom + layout.dockHeight + spacing.xl},
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Host a room"
          onPress={handleHostRoom}
          style={({pressed}) => [styles.fab, pressed && styles.fabPressed]}>
          <Ionicons name="add" size={18} color={colors.onAccent} />
          <Text style={styles.fabText}>Host a room</Text>
        </Pressable>
      </View>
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
    paddingBottom: spacing.xs,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: 2,
    fontSize: type.xxl,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  pressed: {
    opacity: 0.6,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: type.sm,
    color: colors.textSecondary,
  },
  searchField: {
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
    paddingVertical: 0,
    fontSize: type.sm,
    color: colors.textPrimary,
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
    fontSize: type.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.onAccent,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  sectionCount: {
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  errorText: {
    flex: 1,
    fontSize: type.xs,
    color: colors.danger,
  },
  retry: {
    fontSize: type.xs,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.roomCanvas,
    ...shadow.card,
  },
  cardBody: {
    flex: 3,
    minWidth: 0,
  },
  cardPressed: {
    opacity: 0.82,
  },
  cardAside: {
    flex: 2,
    alignItems: 'center',
    gap: 4,
  },
  hostName: {
    maxWidth: 96,
    fontSize: type.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.accentPrimary,
  },
  roomTitle: {
    marginTop: spacing.sm,
    fontSize: type.lg,
    lineHeight: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  topic: {
    marginTop: 4,
    fontSize: type.xs,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  liveDotWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveHalo: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.danger,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.danger,
  },
  liveLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: colors.danger,
  },
  liveMeta: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  joinButton: {
    minWidth: 68,
    height: 32,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  joinButtonPressed: {
    opacity: 0.82,
  },
  joinText: {
    fontSize: type.xs,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  empty: {
    paddingTop: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: type.sm,
    color: colors.textSecondary,
  },
  fabWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 48,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
    ...shadow.dock,
  },
  fabPressed: {
    opacity: 0.85,
  },
  fabText: {
    fontSize: type.sm,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
});
