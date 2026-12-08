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
import {BlurView} from '@react-native-community/blur';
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
    <View style={[styles.avatarWrap, {width: size + 24, height: size + 24}]}>
      <Animated.View
        style={[
          styles.speakingGlow,
          {
            width: size + 14,
            height: size + 14,
            borderRadius: (size + 14) / 2,
          },
          glowStyle,
        ]}
      />
      <View
        style={[
          styles.avatarRing,
          {
            width: size + 8,
            height: size + 8,
            borderRadius: (size + 8) / 2,
          },
          person.isSpeaking && styles.avatarRingSpeaking,
        ]}>
        <Avatar name={person.name} url={person.avatarUrl} size={size} />
      </View>
      {person.isSpeaking ? (
        <View style={styles.micBadge}>
          <Ionicons name="mic" size={10} color={colors.onAccent} />
        </View>
      ) : person.isMuted ? (
        <View style={styles.muteBadge}>
          <Ionicons name="mic-off" size={10} color={colors.textSecondary} />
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
      {name ? <Avatar name={name} size={32} /> : null}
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
        <Ionicons name={icon} size={21} color={colors.textPrimary} />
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

        <View style={styles.hostCard}>
          <View style={styles.hostRing}>
            <Avatar name={room.host.name} url={room.host.avatarUrl} size={64} />
          </View>
          <View style={styles.hostCopy}>
            <View style={styles.hostTag}>
              <Ionicons name="star" size={10} color={colors.gold} />
              <Text style={styles.hostTagText}>HOST</Text>
            </View>
            <Text style={styles.hostName}>{room.host.name}</Text>
            <Text style={styles.hostRole}>holding the room together</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Speakers</Text>
          <Text style={styles.sectionMeta}>{room.speakers.length}</Text>
        </View>

        <View style={styles.speakerGrid}>
          {room.speakers.map(speaker => (
            <View key={speaker.id} style={styles.speakerTile}>
              <SpeakingAvatar person={speaker} size={72} />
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
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType="light"
            blurAmount={28}
            reducedTransparencyFallbackColor={colors.surface}
          />
          <View style={[StyleSheet.absoluteFill, styles.dockTint]} />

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
    paddingTop: spacing.md,
    paddingBottom: 210,
  },
  roomTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  replays: {
    marginTop: spacing.xs,
    fontSize: type.sm,
    fontWeight: '700',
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
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  hostRing: {
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: colors.gold,
    backgroundColor: colors.surface,
  },
  hostCopy: {
    flex: 1,
  },
  hostTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
  },
  hostTagText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.gold,
  },
  hostName: {
    marginTop: spacing.sm,
    fontSize: type.lg,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hostRole: {
    marginTop: 2,
    fontSize: type.xs,
    color: colors.textSecondary,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: type.md,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  speakerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.xl,
  },
  speakerTile: {
    width: '50%',
    alignItems: 'center',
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
    padding: 4,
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
    right: 2,
    bottom: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.roomGreen,
    borderWidth: 2,
    borderColor: colors.background,
  },
  muteBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  speakerName: {
    maxWidth: 150,
    marginTop: spacing.sm,
    fontSize: type.sm,
    fontWeight: '700',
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
    rowGap: spacing.lg,
  },
  listener: {
    width: '25%',
    alignItems: 'center',
  },
  listenerAvatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenerMute: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  listenerName: {
    marginTop: 5,
    maxWidth: 66,
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 52,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.dock,
  },
  toastText: {
    flex: 1,
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sayHi: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  sayHiText: {
    fontSize: type.xs,
    fontWeight: '800',
    color: colors.roomBlue,
  },
  dockWrap: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    bottom: 0,
  },
  dock: {
    height: 64,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    overflow: 'hidden',
    ...shadow.dock,
  },
  dockTint: {
    backgroundColor: colors.glass,
  },
  dockContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  micPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.textPrimary,
  },
  micPillMuted: {
    backgroundColor: colors.surfaceHighlight,
  },
  micText: {
    fontSize: type.xs,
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
    justifyContent: 'space-around',
  },
  dockIconHit: {
    width: 36,
    height: 36,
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
