import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  cancelAnimation,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RoomsStackParamList} from '../navigation/types';
import {useRoom, useRoomStore} from '../store/useRoomStore';
import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {User} from '../types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const JOIN_NAMES = ['Sara', 'Dev', 'Mira', 'Arjun', 'Tara', 'Nikhil'];

const DOCK_REACTIONS: {icon: IconName; label: string}[] = [
  {icon: 'sparkles-outline', label: 'Send sparkles'},
  {icon: 'cut-outline', label: 'Clip the moment'},
  {icon: 'chatbubble-ellipses-outline', label: 'Open room chat'},
  {icon: 'person-outline', label: 'See everyone in the room'},
  {icon: 'heart-outline', label: 'Send a heart'},
];

type SpeakingAvatarProps = {
  person: User;
  size: number;
};

function SpeakingAvatar({person, size}: SpeakingAvatarProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, {duration: 1400}), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: person.isSpeaking ? 0.12 + 0.14 * (1 - pulse.value) : 0,
    transform: [{scale: 1 + pulse.value * 0.1}],
  }));

  return (
    <View style={[styles.avatarWrap, {width: size + 16, height: size + 16}]}>
      <Animated.View
        style={[
          styles.speakingGlow,
          {
            width: size + 12,
            height: size + 12,
            borderRadius: (size + 12) / 2,
          },
          glowStyle,
        ]}
      />
      <View
        style={[
          styles.avatarRing,
          {
            width: size + 4,
            height: size + 4,
            borderRadius: (size + 4) / 2,
          },
          person.isSpeaking && styles.avatarRingSpeaking,
        ]}>
        <Avatar name={person.name} url={person.avatarUrl} size={size} />
      </View>
      {person.isSpeaking ? (
        <View style={styles.micBadge}>
          <Ionicons name="mic" size={9} color={colors.onAccent} />
        </View>
      ) : person.isMuted ? (
        <View style={styles.muteBadge}>
          <Ionicons name="mic-off" size={9} color={colors.textSecondary} />
        </View>
      ) : null}
    </View>
  );
}

function ListenerAvatar({person}: {person: User}) {
  return (
    <View style={styles.listener}>
      <View style={styles.listenerAvatarWrap}>
        <Avatar name={person.name} url={person.avatarUrl} size={48} />
        {person.isMuted ? (
          <View style={styles.listenerMute}>
            <Ionicons name="mic-off" size={9} color={colors.textSecondary} />
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} style={styles.listenerName}>
        {person.name.split(' ')[0]}
      </Text>
    </View>
  );
}

type ActivityToastProps = {
  name: string | null;
  onSayHi: () => void;
};

function ActivityToast({name, onSayHi}: ActivityToastProps) {
  const translateY = useSharedValue(24);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (name) {
      translateY.value = withSpring(0, {
        damping: 15,
        stiffness: 170,
        mass: 0.7,
      });
      opacity.value = withTiming(1, {duration: 200});
    } else {
      translateY.value = withTiming(16, {duration: 180});
      opacity.value = withTiming(0, {duration: 180});
    }
  }, [name, opacity, translateY]);

  const toastStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{translateY: translateY.value}],
  }));

  return (
    <Animated.View
      pointerEvents={name ? 'auto' : 'none'}
      style={[styles.toast, toastStyle]}>
      {name ? <Avatar name={name} size={24} /> : null}
      <Text numberOfLines={1} style={styles.toastText}>
        {name ? name + ' just joined Clubhouse' : ''}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Say hi"
        onPress={onSayHi}
        style={({pressed}) => [styles.sayHi, pressed && styles.pressed]}>
        <Text style={styles.sayHiText}>say hi</Text>
      </Pressable>
    </Animated.View>
  );
}

function DockReaction({icon, label}: {icon: IconName; label: string}) {
  const scale = useSharedValue(1);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={spacing.xs}
      onPressIn={() => {
        scale.value = withTiming(0.86, {duration: 80});
      }}
      onPressOut={() => {
        scale.value = withSpring(1, {damping: 14, stiffness: 220});
      }}
      style={styles.dockIconHit}>
      <Animated.View style={iconStyle}>
        <Ionicons name={icon} size={18} color={colors.textPrimary} />
      </Animated.View>
    </Pressable>
  );
}

export function LiveRoomScreen({
  route,
  navigation,
}: NativeStackScreenProps<RoomsStackParamList, 'LiveRoom'>) {
  const {roomId} = route.params;
  const insets = useSafeAreaInsets();
  const room = useRoom(roomId);

  const joinRoom = useRoomStore(state => state.joinRoom);
  const leaveRoom = useRoomStore(state => state.leaveRoom);
  const toggleMute = useRoomStore(state => state.toggleMute);
  const raiseHand = useRoomStore(state => state.raiseHand);
  const lowerHand = useRoomStore(state => state.lowerHand);
  const isMuted = useRoomStore(state => state.isMuted);
  const handRaised = useRoomStore(state => state.handRaised);

  const [joiner, setJoiner] = useState<string | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    joinRoom(roomId);
    return () => leaveRoom();
  }, [joinRoom, leaveRoom, roomId]);

  // Fake a rotating speaker so the stage feels alive; no audio involved.
  useEffect(() => {
    const interval = setInterval(() => {
      const state = useRoomStore.getState();
      const current = state.rooms.find(item => item.id === roomId);
      if (!current || current.speakers.length === 0) {
        return;
      }
      const activeIndex = current.speakers.findIndex(
        speaker => speaker.isSpeaking,
      );
      const offset =
        1 +
        Math.floor(Math.random() * Math.max(1, current.speakers.length - 1));
      const nextIndex = (activeIndex + offset) % current.speakers.length;
      state.setSpeakerSpeaking(roomId, current.speakers[nextIndex].id, true);
    }, 3200);

    return () => clearInterval(interval);
  }, [roomId]);

  const announceJoin = useCallback(() => {
    setJoiner(JOIN_NAMES[Math.floor(Math.random() * JOIN_NAMES.length)]);
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
    }
    dismissTimer.current = setTimeout(() => setJoiner(null), 4200);
  }, []);

  useEffect(() => {
    const first = setTimeout(announceJoin, 3200);
    const loop = setInterval(announceJoin, 10000);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
      if (dismissTimer.current) {
        clearTimeout(dismissTimer.current);
      }
    };
  }, [announceJoin]);

  const handleSayHi = useCallback(() => {
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
    }
    setJoiner(null);
  }, []);

  const handleLeave = useCallback(() => {
    leaveRoom();
    navigation.goBack();
  }, [leaveRoom, navigation]);

  const handleShare = useCallback(() => {
    if (!room) {
      return;
    }
    Share.share({
      message: 'Join me in ' + room.title + ' on Projectile Rooms.',
    });
  }, [room]);

  const openMenu = useCallback(() => {
    Alert.alert(room?.title ?? 'Room', undefined, [
      {text: 'Share room', onPress: handleShare},
      {
        text: handRaised ? 'Lower hand' : 'Raise hand',
        onPress: handRaised ? lowerHand : raiseHand,
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  }, [room, handleShare, handRaised, lowerHand, raiseHand]);

  if (!room) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.missing}>
          <Text style={styles.missingTitle}>This room has ended.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to rooms"
            onPress={() => navigation.goBack()}
            style={styles.missingButton}>
            <Text style={styles.missingButtonText}>Back to rooms</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const attendeeCount = room.speakers.length + room.listeners.length + 1;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.topBar, {paddingTop: insets.top + spacing.sm}]}>
        <View style={styles.topSide}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Minimize room"
            hitSlop={spacing.md}
            onPress={handleLeave}
            style={({pressed}) => pressed && styles.pressed}>
            <Ionicons
              name="chevron-down"
              size={26}
              color={colors.textPrimary}
            />
          </Pressable>
        </View>

        <View style={styles.publicTag}>
          <Ionicons
            name="globe-outline"
            size={12}
            color={colors.textSecondary}
          />
          <Text style={styles.publicText}>public</Text>
        </View>

        <View style={[styles.topSide, styles.topSideRight]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Leave room"
            onPress={handleLeave}
            style={({pressed}) => [
              styles.leavePill,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.leaveEmoji}>👋</Text>
            <Text style={styles.leaveText}>leave</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Room menu"
            hitSlop={spacing.md}
            onPress={openMenu}
            style={({pressed}) => pressed && styles.pressed}>
            <Ionicons
              name="ellipsis-horizontal"
              size={22}
              color={colors.textPrimary}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Text style={styles.roomTitle}>{room.title}</Text>
        <Text style={styles.replays}>replays and clips on</Text>
        <Text style={styles.topic}>{room.topic}</Text>

        {handRaised ? (
          <View style={styles.handPill}>
            <Ionicons name="hand-left" size={13} color={colors.gold} />
            <Text style={styles.handPillText}>hand raised</Text>
          </View>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>On stage</Text>
          <Text style={styles.sectionMeta}>{room.speakers.length + 1}</Text>
        </View>

        <View style={styles.speakerGrid}>
          <View style={styles.speakerTile}>
            <View style={styles.stageAvatarWrap}>
              <View style={[styles.avatarRing, styles.hostRing]}>
                <Avatar
                  name={room.host.name}
                  url={room.host.avatarUrl}
                  size={80}
                />
              </View>
            </View>
            <View style={styles.hostNameRow}>
              <Text numberOfLines={1} style={styles.hostName}>
                {room.host.name}
              </Text>
              <View style={styles.hostTag}>
                <Text style={styles.hostTagText}>HOST</Text>
              </View>
            </View>
            <Text style={styles.speakerRole}>host</Text>
          </View>

          {room.speakers.map(speaker => (
            <View key={speaker.id} style={styles.speakerTile}>
              <SpeakingAvatar person={speaker} size={80} />
              <Text numberOfLines={1} style={styles.speakerName}>
                {speaker.name}
              </Text>
              <Text style={styles.speakerRole}>
                {speaker.isSpeaking ? 'speaking' : 'speaker'}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Others in the room</Text>
          <Text style={styles.sectionMeta}>{attendeeCount} here</Text>
        </View>

        <View style={styles.listenerGrid}>
          {room.listeners.map(listener => (
            <ListenerAvatar key={listener.id} person={listener} />
          ))}
        </View>
      </ScrollView>

      <Animated.View
        entering={SlideInDown.springify().damping(18)}
        style={[styles.dockWrap, {paddingBottom: insets.bottom + spacing.sm}]}>
        <ActivityToast name={joiner} onSayHi={handleSayHi} />

        <View style={styles.dock}>
          <View style={styles.dockContent}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isMuted ? 'Unmute microphone' : 'Mute microphone'
              }
              onPress={toggleMute}
              style={({pressed}) => [
                styles.micPill,
                isMuted && styles.micPillMuted,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name={isMuted ? 'mic-off' : 'mic'}
                size={16}
                color={isMuted ? colors.textSecondary : colors.onAccent}
              />
              <Text style={[styles.micText, isMuted && styles.micTextMuted]}>
                {isMuted ? 'mic off' : 'mic on'}
              </Text>
            </Pressable>

            <View style={styles.dockIcons}>
              {DOCK_REACTIONS.map(item => (
                <DockReaction
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                />
              ))}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.sm,
  },
  topSide: {
    width: 108,
    flexDirection: 'row',
    alignItems: 'center',
  },
  topSideRight: {
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  publicTag: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  publicText: {
    fontSize: type.xs,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  leavePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  leaveEmoji: {
    fontSize: 13,
  },
  leaveText: {
    fontSize: type.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: 180,
  },
  roomTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  replays: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: colors.roomBlue,
  },
  topic: {
    marginTop: spacing.sm,
    fontSize: type.sm,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  handPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
  },
  handPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.gold,
  },
  hostRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderColor: colors.gold,
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  hostName: {
    maxWidth: 120,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  hostTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
  },
  hostTagText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.gold,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  speakerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.lg,
  },
  speakerTile: {
    width: '50%',
    alignItems: 'center',
  },
  stageAvatarWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakingGlow: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.roomGreen,
    backgroundColor: colors.roomGreenGlow,
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRingSpeaking: {
    borderColor: colors.roomGreen,
  },
  micBadge: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.roomGreen,
    borderWidth: 2,
    borderColor: colors.background,
  },
  muteBadge: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  speakerName: {
    maxWidth: 150,
    marginTop: spacing.sm,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  speakerRole: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  listenerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
  listener: {
    width: '25%',
    alignItems: 'center',
  },
  listenerAvatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenerMute: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  listenerName: {
    marginTop: 4,
    maxWidth: 66,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    marginBottom: 6,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  toastText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sayHi: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  sayHiText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.roomBlue,
  },
  dockWrap: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    bottom: 0,
  },
  dock: {
    height: 56,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    ...shadow.card,
  },
  dockContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  micPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: colors.textPrimary,
  },
  micPillMuted: {
    backgroundColor: colors.surfaceHighlight,
  },
  micText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.onAccent,
  },
  micTextMuted: {
    color: colors.textSecondary,
  },
  dockIcons: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  dockIconHit: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  missingTitle: {
    fontSize: type.lg,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  missingButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  missingButtonText: {
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
