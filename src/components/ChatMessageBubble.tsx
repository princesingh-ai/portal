import React, {memo, useCallback, useEffect, useMemo} from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FastImage from 'react-native-fast-image';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  FadeInUp,
  FadeOut,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {useAudioStore} from '../store/useAudioStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import type {Message, MessageStatus} from '../types';
import {formatClock} from '../utils/time';

const REPLY_THRESHOLD = 60;
const EMOJIS = ['❤️', '😂', '👍', '🔥'];
const WAVEFORM = [8, 14, 20, 11, 24, 16, 9, 18, 26, 13, 7, 19, 23, 12, 17, 22];

const formatDuration = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(
    total % 60,
  ).padStart(2, '0')}`;
};

export type ReplyPreview = {
  name: string;
  text: string;
};

type ChatMessageBubbleProps = {
  message: Message;
  mine: boolean;
  senderName: string | null;
  groupTop: boolean;
  groupBottom: boolean;
  replyTo: ReplyPreview | null;
  animateIn: boolean;
  pickerOpen: boolean;
  onReply: (message: Message) => void;
  onTogglePicker: (messageId: string) => void;
  onReact: (messageId: string, emoji: string) => void;
};

function Ticks({
  status,
  size,
  color,
}: {
  status: MessageStatus;
  size: number;
  color: string;
}) {
  const read = status === 'read';

  return (
    <Ionicons
      name={status === 'sent' ? 'checkmark' : 'checkmark-done'}
      size={read ? size + 2 : size}
      color={color}
    />
  );
}

function ReactionPicker({onPick}: {onPick: (emoji: string) => void}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(1, {damping: 12, stiffness: 240});
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value * 2),
    transform: [
      {scale: 0.7 + Math.min(progress.value, 1) * 0.3},
      {translateY: (1 - Math.min(progress.value, 1)) * 8},
    ],
  }));

  return (
    <Animated.View
      exiting={FadeOut.duration(100)}
      style={[styles.picker, style]}>
      {EMOJIS.map(emoji => (
        <Pressable
          key={emoji}
          accessibilityRole="button"
          accessibilityLabel={`React with ${emoji}`}
          hitSlop={6}
          onPress={() => onPick(emoji)}>
          <Text style={styles.pickerEmoji}>{emoji}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

function AudioContent({message, mine}: {message: Message; mine: boolean}) {
  const playing = useAudioStore(state => state.playingId === message.id);
  const position = useAudioStore(state =>
    state.playingId === message.id ? state.positionMs : 0,
  );
  const liveDuration = useAudioStore(state =>
    state.playingId === message.id ? state.durationMs : 0,
  );
  const play = useAudioStore(state => state.play);
  const stop = useAudioStore(state => state.stop);

  const duration = liveDuration || message.durationMs || 0;
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  const toggle = useCallback(() => {
    if (playing) {
      stop();
    } else if (message.mediaUrl) {
      play(message.id, message.mediaUrl);
    }
  }, [message.id, message.mediaUrl, play, playing, stop]);

  const activeBar = mine ? colors.onAccent : colors.accentPrimary;
  const idleBar = mine ? 'rgba(255,255,255,0.35)' : colors.border;

  return (
    <View style={styles.audioRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause voice note' : 'Play voice note'}
        hitSlop={spacing.sm}
        onPress={toggle}
        style={[
          styles.audioButton,
          mine ? styles.audioButtonMine : styles.audioButtonTheirs,
        ]}>
        <Ionicons
          name={playing ? 'pause' : 'play'}
          size={16}
          color={mine ? colors.accentPrimary : colors.onAccent}
        />
      </Pressable>

      <View style={styles.waveform}>
        {WAVEFORM.map((height, index) => (
          <View
            key={index}
            style={[
              styles.waveBar,
              {
                height,
                backgroundColor:
                  index / WAVEFORM.length <= progress ? activeBar : idleBar,
              },
            ]}
          />
        ))}
      </View>

      <Text style={[styles.audioTime, mine && styles.audioTimeMine]}>
        {formatDuration(playing ? position : duration)}
      </Text>
    </View>
  );
}

export const ChatMessageBubble = memo(function ChatMessageBubble({
  message,
  mine,
  senderName,
  groupTop,
  groupBottom,
  replyTo,
  animateIn,
  pickerOpen,
  onReply,
  onTogglePicker,
  onReact,
}: ChatMessageBubbleProps) {
  const translateX = useSharedValue(0);
  const armed = useSharedValue(false);

  const requestReply = useCallback(() => {
    Vibration.vibrate(10);
    onReply(message);
  }, [message, onReply]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-14, 14])
        .onUpdate(event => {
          const distance = event.translationX * (mine ? -1 : 1);
          if (distance <= 0) {
            translateX.value = 0;
            return;
          }
          translateX.value = Math.min(distance, 96);
          if (distance >= REPLY_THRESHOLD && !armed.value) {
            armed.value = true;
            runOnJS(requestReply)();
          }
        })
        .onFinalize(() => {
          armed.value = false;
          translateX.value = withSpring(0, {damping: 18, stiffness: 220});
        }),
    [armed, mine, requestReply, translateX],
  );

  const doubleTap = useMemo(
    () =>
      Gesture.Tap()
        .numberOfTaps(2)
        .maxDistance(16)
        .onEnd((_event, success) => {
          if (success) {
            runOnJS(onTogglePicker)(message.id);
          }
        }),
    [message.id, onTogglePicker],
  );

  const gesture = useMemo(() => Gesture.Race(doubleTap, pan), [doubleTap, pan]);

  const swipeStyle = useAnimatedStyle(() => ({
    transform: [{translateX: translateX.value * (mine ? -1 : 1)}],
  }));

  const hintStyle = useAnimatedStyle(() => {
    const progress = Math.min(translateX.value / REPLY_THRESHOLD, 1);
    return {
      opacity: progress,
      transform: [{scale: 0.6 + progress * 0.4}],
    };
  });

  const pick = useCallback(
    (emoji: string) => onReact(message.id, emoji),
    [message.id, onReact],
  );

  return (
    <Animated.View
      entering={animateIn ? FadeInUp.duration(200) : undefined}
      // Only the newest bubble gets a layout transition, so recycled FlashList
      // cells never animate while scrolling.
      layout={animateIn ? LinearTransition.springify().damping(18) : undefined}
      style={[
        styles.row,
        mine ? styles.rowMine : styles.rowTheirs,
        groupBottom ? styles.rowTight : styles.rowLoose,
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.replyHint,
          mine ? styles.replyHintMine : styles.replyHintTheirs,
          hintStyle,
        ]}>
        <Ionicons name="arrow-undo" size={22} color={colors.accentPrimary} />
      </Animated.View>

      {/* In-flow, before the bubble, so it always paints above it. */}
      {pickerOpen ? <ReactionPicker onPick={pick} /> : null}

      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[
            styles.bubble,
            mine ? styles.bubbleMine : styles.bubbleTheirs,
            groupTop && (mine ? styles.tuckTopMine : styles.tuckTopTheirs),
            !groupBottom && (mine ? styles.tailMine : styles.tailTheirs),
            swipeStyle,
          ]}>
          {senderName ? (
            <Text style={styles.senderName}>{senderName}</Text>
          ) : null}

          {replyTo ? (
            <View
              style={[
                styles.quote,
                mine ? styles.quoteMine : styles.quoteTheirs,
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.quoteName,
                  mine ? styles.quoteNameMine : styles.quoteNameTheirs,
                ]}>
                {replyTo.name}
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  styles.quoteText,
                  mine ? styles.quoteTextMine : styles.quoteTextTheirs,
                ]}>
                {replyTo.text}
              </Text>
            </View>
          ) : null}

          {message.type === 'gif' && message.mediaUrl ? (
            <View style={styles.mediaWrap}>
              <FastImage
                source={{uri: message.mediaUrl, priority: 'normal'}}
                style={styles.media}
                resizeMode="cover"
              />
              <View style={styles.mediaMeta}>
                <Text style={styles.mediaTime}>
                  {formatClock(message.timestamp)}
                </Text>
                {mine ? (
                  <Ticks
                    status={message.status}
                    size={12}
                    color={colors.onAccent}
                  />
                ) : null}
              </View>
            </View>
          ) : message.type === 'audio' && message.mediaUrl ? (
            <AudioContent message={message} mine={mine} />
          ) : message.mediaUrl ? (
            <View style={styles.mediaWrap}>
              <Image
                source={{uri: message.mediaUrl}}
                style={styles.media}
                resizeMode="cover"
              />
              <View style={styles.mediaMeta}>
                <Text style={styles.mediaTime}>
                  {formatClock(message.timestamp)}
                </Text>
                {mine ? (
                  <Ticks
                    status={message.status}
                    size={12}
                    color={colors.onAccent}
                  />
                ) : null}
              </View>
            </View>
          ) : null}

          {message.text ? (
            <Text
              style={[styles.text, mine ? styles.textMine : styles.textTheirs]}>
              {message.text}
            </Text>
          ) : null}

          {message.mediaUrl && message.type !== 'audio' ? null : (
            <View style={styles.meta}>
              <Text style={[styles.metaText, mine && styles.metaTextMine]}>
                {formatClock(message.timestamp)}
              </Text>
              {mine ? (
                <Ticks
                  status={message.status}
                  size={13}
                  color={
                    message.status === 'read'
                      ? colors.tickRead
                      : colors.accentLight
                  }
                />
              ) : null}
            </View>
          )}

          {message.reaction ? (
            <View style={styles.reaction}>
              <Text style={styles.reactionText}>{message.reaction}</Text>
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: {
    width: '100%',
    paddingHorizontal: layout.screenPadding,
  },
  rowMine: {
    alignItems: 'flex-end',
  },
  rowTheirs: {
    alignItems: 'flex-start',
  },
  rowTight: {
    marginBottom: 2,
  },
  rowLoose: {
    marginBottom: spacing.lg,
  },
  replyHint: {
    position: 'absolute',
    top: 10,
  },
  replyHintMine: {
    right: spacing.xs,
  },
  replyHintTheirs: {
    left: spacing.xs,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.bubble,
    ...shadow.bubble,
  },
  bubbleMine: {
    backgroundColor: colors.bubbleSender,
  },
  bubbleTheirs: {
    backgroundColor: colors.bubbleReceiver,
  },
  tuckTopMine: {
    borderTopRightRadius: radii.tail,
  },
  tuckTopTheirs: {
    borderTopLeftRadius: radii.tail,
  },
  tailMine: {
    borderBottomRightRadius: radii.tail,
  },
  tailTheirs: {
    borderBottomLeftRadius: radii.tail,
  },
  senderName: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    marginBottom: 2,
    color: colors.accentPrimary,
  },
  text: {
    fontSize: fontSizes.md,
    lineHeight: 21,
  },
  textMine: {
    color: colors.onAccent,
  },
  textTheirs: {
    color: colors.textPrimary,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 3,
    marginTop: 2,
  },
  metaText: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  metaTextMine: {
    color: colors.accentLight,
  },
  mediaWrap: {
    width: 200,
    marginBottom: 2,
  },
  media: {
    width: 200,
    height: 150,
    borderRadius: 12,
    backgroundColor: colors.surfaceHighlight,
  },
  mediaMeta: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  mediaTime: {
    fontSize: 10,
    color: colors.onAccent,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  audioButton: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioButtonMine: {
    backgroundColor: colors.onAccent,
  },
  audioButtonTheirs: {
    backgroundColor: colors.accentPrimary,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 28,
  },
  waveBar: {
    width: 2.5,
    borderRadius: 2,
  },
  audioTime: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    color: colors.textSecondary,
  },
  audioTimeMine: {
    color: colors.accentLight,
  },
  quote: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginBottom: 6,
  },
  quoteMine: {
    borderLeftColor: colors.accentLight,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  quoteTheirs: {
    borderLeftColor: colors.accentPrimary,
    backgroundColor: colors.background,
  },
  quoteName: {
    fontSize: 11,
    fontWeight: '700',
  },
  quoteNameMine: {
    color: colors.accentLight,
  },
  quoteNameTheirs: {
    color: colors.accentPrimary,
  },
  quoteText: {
    fontSize: fontSizes.sm,
  },
  quoteTextMine: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  quoteTextTheirs: {
    color: colors.textSecondary,
  },
  reaction: {
    position: 'absolute',
    right: 6,
    bottom: -10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.bubble,
  },
  reactionText: {
    fontSize: 13,
  },
  picker: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  pickerEmoji: {
    fontSize: 22,
  },
});
