import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {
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

function RoomAvatarGrid({room}: {room: Room}) {
  const people = [room.host, ...room.speakers, ...room.listeners];
  const shown = people.slice(0, 4);
  const extra = people.length - shown.length;
  const rows = [shown.slice(0, 2), shown.slice(2, 4)];

  return (
    <View style={styles.avatarGrid}>
      {rows.map((row, rowIndex) => (
        <View
          key={rowIndex}
          style={[styles.avatarRow, rowIndex > 0 && styles.avatarRowOverlap]}>
          {row.map((person, index) => (
            <View
              key={person.id}
              style={[
                styles.avatarCell,
                index > 0 && styles.avatarOverlap,
                {zIndex: index},
              ]}>
              <Avatar name={person.name} url={person.avatarUrl} size={38} />
              {rowIndex === 1 && index === row.length - 1 && extra > 0 ? (
                <View style={styles.extraPill}>
                  <Text style={styles.extraPillText}>+{extra}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

type RoomCardProps = {
  room: Room;
  onPress: (room: Room) => void;
};

const RoomCard = memo(function RoomCard({room, onPress}: RoomCardProps) {
  const category = CATEGORY_META[room.category];
  const attendees = room.speakers.length + room.listeners.length + 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        room.title + ', hosted by ' + room.host.name + ', live'
      }
      onPress={() => onPress(room)}
      style={({pressed}) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.cardBody}>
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
          <Text style={styles.liveMeta}>· {attendees} listening</Text>
        </View>
      </View>

      <View style={styles.cardAside}>
        <RoomAvatarGrid room={room} />
      </View>
    </Pressable>
  );
});

export function RoomsLobbyScreen({
  navigation,
}: NativeStackScreenProps<RoomsStackParamList, 'RoomsLobby'>) {
  const insets = useSafeAreaInsets();
  const rooms = useRoomStore(state => state.rooms);
  const joinRoom = useRoomStore(state => state.joinRoom);

  const [filter, setFilter] = useState<RoomFilter>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const filteredRooms = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return rooms.filter(room => {
      if (filter !== 'all' && room.category !== filter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      const people = [room.host, ...room.speakers, ...room.listeners];
      return (
        room.title.toLowerCase().includes(needle) ||
        room.topic.toLowerCase().includes(needle) ||
        people.some(person => person.name.toLowerCase().includes(needle))
      );
    });
  }, [filter, query, rooms]);

  const openRoom = useCallback(
    (room: Room) => {
      joinRoom(room.id);
      navigation.navigate('LiveRoom', {roomId: room.id});
    },
    [joinRoom, navigation],
  );

  const renderItem = useCallback(
    ({item}: {item: Room}) => <RoomCard room={item} onPress={openRoom} />,
    [openRoom],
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
      </View>

      <FlashList
        data={filteredRooms}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        estimatedItemSize={196}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + layout.dockHeight + spacing.xxl * 3,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="mic-off-outline"
              size={24}
              color={colors.textSecondary}
            />
            <Text style={styles.emptyText}>
              No live rooms match that search.
            </Text>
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.roomCanvas,
    ...shadow.card,
  },
  cardPressed: {
    opacity: 0.82,
  },
  cardBody: {
    flex: 3,
    minWidth: 0,
  },
  cardAside: {
    flex: 2,
    alignItems: 'flex-end',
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
  avatarGrid: {
    alignItems: 'flex-end',
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  avatarRowOverlap: {
    marginTop: -8,
  },
  avatarCell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: colors.roomCanvas,
    backgroundColor: colors.roomCanvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOverlap: {
    marginLeft: -10,
  },
  extraPill: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    minWidth: 22,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.textPrimary,
    borderWidth: 2,
    borderColor: colors.roomCanvas,
  },
  extraPillText: {
    fontSize: 9,
    fontWeight: '800',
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
