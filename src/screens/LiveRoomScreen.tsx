import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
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
  SlideInDown,
  SlideOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RoomsStackParamList} from '../navigation/types';
import {useRoom, useRoomStore} from '../store/useRoomStore';
import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {User} from '../types';

type SpeakingAvatarProps = {
  person: User;
  size: number;
};

function SpeakingAvatar({person, size}: SpeakingAvatarProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, {duration: 1100}), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: person.isSpeaking ? 0.22 + 0.35 * (1 - pulse.value) : 0,
    transform: [{scale: 1 + pulse.value * 0.16}],
  }));

  return (
    <View style={[styles.avatarWrap, {width: size + 18, height: size + 18}]}>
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
            width: size + 8,
            height: size + 8,
            borderRadius: (size + 8) / 2,
          },
          person.isSpeaking && styles.avatarRingSpeaking,
        ]}>
        <Avatar name={person.name} url={person.avatarUrl} size={size} />
      </View>
      {person.isMuted ? (
        <View style={styles.muteBadge}>
          <Ionicons name="mic-off" size={10} color={colors.liveText} />
        </View>
      ) : null}
    </View>
  );
}

function ListenerAvatar({person}: {person: User}) {
  return (
    <View style={styles.listener}>
      <View style={styles.listenerAvatarWrap}>
        <Avatar name={person.name} url={person.avatarUrl} size={46} />
        {person.isMuted ? (
          <View style={styles.listenerMute}>
            <Ionicons name="mic-off" size={9} color={colors.liveText} />
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} style={styles.listenerName}>
        {person.name.split(' ')[0]}
      </Text>
    </View>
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

  const [sheetVisible, setSheetVisible] = useState(false);
  const sheetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(
    () => () => {
      if (sheetTimer.current) {
        clearTimeout(sheetTimer.current);
      }
    },
    [],
  );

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

  const handleRaiseHand = useCallback(() => {
    if (handRaised) {
      lowerHand();
      setSheetVisible(false);
      return;
    }

    raiseHand();
    setSheetVisible(true);
    if (sheetTimer.current) {
      clearTimeout(sheetTimer.current);
    }
    sheetTimer.current = setTimeout(() => setSheetVisible(false), 2600);
  }, [handRaised, lowerHand, raiseHand]);

  if (!room) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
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
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave room"
          hitSlop={spacing.md}
          onPress={handleLeave}
          style={({pressed}) => pressed && styles.pressed}>
          <Ionicons name="close" size={26} color={colors.liveText} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.headerKicker}>LIVE ROOM</Text>
          <Text numberOfLines={1} style={styles.headerTitle}>
            Hosted by {room.host.name}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share room"
          hitSlop={spacing.md}
          onPress={handleShare}
          style={({pressed}) => pressed && styles.pressed}>
          <Ionicons name="share-outline" size={23} color={colors.liveText} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Text style={styles.roomTitle}>{room.title}</Text>
        <Text style={styles.topic}>{room.topic}</Text>

        <View style={styles.hostWrap}>
          <View style={styles.hostRing}>
            <Avatar name={room.host.name} url={room.host.avatarUrl} size={84} />
          </View>
          <Text style={styles.hostName}>{room.host.name}</Text>
          <View style={styles.hostBadge}>
            <Ionicons name="star" size={10} color={colors.gold} />
            <Text style={styles.hostBadgeText}>HOST</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Speakers</Text>
          <Text style={styles.sectionMeta}>{room.speakers.length}</Text>
        </View>

        <View style={styles.speakerGrid}>
          {room.speakers.map(speaker => (
            <View key={speaker.id} style={styles.speakerTile}>
              <SpeakingAvatar person={speaker} size={66} />
              <Text numberOfLines={1} style={styles.speakerName}>
                {speaker.name}
              </Text>
              <Text style={styles.speakerRole}>
                {speaker.isSpeaking ? 'Speaking' : 'Speaker'}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Listeners</Text>
          <Text style={styles.sectionMeta}>{attendeeCount} in the room</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listeners}>
          {room.listeners.map(listener => (
            <ListenerAvatar key={listener.id} person={listener} />
          ))}
        </ScrollView>
      </ScrollView>

      {sheetVisible ? (
        <Animated.View
          entering={SlideInDown.springify().damping(18)}
          exiting={SlideOutDown.duration(180)}
          style={[styles.sheet, {bottom: insets.bottom + 116}]}>
          <View style={styles.sheetIcon}>
            <Text style={styles.sheetEmoji}>👋</Text>
          </View>
          <View style={styles.sheetCopy}>
            <Text style={styles.sheetTitle}>Hand raised!</Text>
            <Text style={styles.sheetText}>
              The host will bring you up soon.
            </Text>
          </View>
        </Animated.View>
      ) : null}

      <View
        style={[styles.dockWrap, {paddingBottom: insets.bottom + spacing.sm}]}>
        <View style={styles.dock}>
          <View style={[StyleSheet.absoluteFill, styles.dockTint]} />
          <View style={styles.dockActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={handRaised ? 'Lower hand' : 'Raise hand'}
              onPress={handleRaiseHand}
              style={styles.dockAction}>
              <View
                style={[
                  styles.dockCircle,
                  handRaised && styles.dockCircleRaised,
                ]}>
                <Ionicons
                  name="hand-left"
                  size={21}
                  color={handRaised ? colors.liveBackground : colors.liveText}
                />
              </View>
              <Text style={styles.dockLabel}>
                {handRaised ? 'Raised' : 'Raise hand'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isMuted ? 'Unmute microphone' : 'Mute microphone'
              }
              onPress={toggleMute}
              style={styles.dockAction}>
              <View
                style={[styles.dockCircle, isMuted && styles.dockCircleMuted]}>
                <Ionicons
                  name={isMuted ? 'mic-off' : 'mic'}
                  size={21}
                  color={isMuted ? colors.gold : colors.liveText}
                />
              </View>
              <Text style={styles.dockLabel}>
                {isMuted ? 'Unmute' : 'Mute'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Leave room"
              onPress={handleLeave}
              style={styles.dockAction}>
              <View style={[styles.dockCircle, styles.leaveCircle]}>
                <Ionicons
                  name="call"
                  size={21}
                  color={colors.onAccent}
                  style={styles.leaveIcon}
                />
              </View>
              <Text style={[styles.dockLabel, styles.leaveLabel]}>Leave</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.liveBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerKicker: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.liveGreen,
  },
  headerTitle: {
    marginTop: 3,
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.liveText,
  },
  pressed: {
    opacity: 0.6,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: 156,
  },
  roomTitle: {
    marginTop: spacing.sm,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.liveText,
  },
  topic: {
    marginTop: spacing.xs,
    fontSize: type.sm,
    lineHeight: 19,
    color: colors.liveMuted,
  },
  hostWrap: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  hostRing: {
    padding: 5,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: colors.gold,
    backgroundColor: colors.liveSurface,
    ...shadow.dock,
  },
  hostName: {
    marginTop: spacing.sm,
    fontSize: type.md,
    fontWeight: '800',
    color: colors.liveText,
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(217, 164, 65, 0.14)',
  },
  hostBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.gold,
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
    color: colors.liveText,
  },
  sectionMeta: {
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.liveMuted,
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
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakingGlow: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.liveGreen,
    backgroundColor: 'rgba(61, 220, 132, 0.16)',
  },
  avatarRing: {
    padding: 4,
    borderWidth: 2,
    borderColor: colors.liveBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRingSpeaking: {
    borderColor: colors.liveGreen,
  },
  muteBadge: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.liveSurfaceRaised,
    borderWidth: 1,
    borderColor: colors.liveBorder,
  },
  speakerName: {
    maxWidth: 140,
    marginTop: spacing.sm,
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.liveText,
  },
  speakerRole: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '600',
    color: colors.liveMuted,
  },
  listeners: {
    gap: spacing.lg,
    paddingBottom: spacing.sm,
  },
  listener: {
    width: 58,
    alignItems: 'center',
  },
  listenerAvatarWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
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
    backgroundColor: colors.liveSurfaceRaised,
    borderWidth: 1,
    borderColor: colors.liveBorder,
  },
  listenerName: {
    marginTop: 5,
    maxWidth: 58,
    fontSize: 10,
    fontWeight: '600',
    color: colors.liveMuted,
  },
  sheet: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(217, 164, 65, 0.35)',
    backgroundColor: colors.liveSurfaceRaised,
    ...shadow.dock,
  },
  sheetIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217, 164, 65, 0.16)',
  },
  sheetEmoji: {
    fontSize: 22,
  },
  sheetCopy: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: type.md,
    fontWeight: '800',
    color: colors.liveText,
  },
  sheetText: {
    marginTop: 2,
    fontSize: type.xs,
    color: colors.liveMuted,
  },
  dockWrap: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    bottom: 0,
  },
  dock: {
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'rgba(38, 35, 33, 0.94)',
    overflow: 'hidden',
    ...shadow.dock,
  },
  dockTint: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  dockActions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  dockAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dockCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.liveSurfaceRaised,
    borderWidth: 1,
    borderColor: colors.liveBorder,
  },
  dockCircleRaised: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  dockCircleMuted: {
    backgroundColor: 'rgba(217, 164, 65, 0.12)',
    borderColor: 'rgba(217, 164, 65, 0.4)',
  },
  dockLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.liveMuted,
  },
  leaveCircle: {
    backgroundColor: colors.liveRed,
    borderColor: colors.liveRed,
  },
  leaveIcon: {
    transform: [{rotate: '135deg'}],
  },
  leaveLabel: {
    color: colors.liveRed,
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
    color: colors.liveText,
  },
  missingButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.liveSurfaceRaised,
  },
  missingButtonText: {
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.liveText,
  },
});
